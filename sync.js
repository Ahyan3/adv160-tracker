// Keeps the phone and the account the same. The phone's copy always works on its own; this only carries changes both ways.
// Pure, so it can be tested: storage, files and the network are passed in.
import {bad} from './backup.js';
export const META='shinro-sync',COLLS=['items','logs','journal','settings'],COVER='settings/cover';
const PATH=/^att\/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/,JPG=/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const flat=x=>Array.isArray(x)?'['+x.map(flat).join()+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().filter(k=>x[k]!==undefined).map(k=>JSON.stringify(k)+':'+flat(x[k])).join()+'}':JSON.stringify(x??null);
// The database may reorder keys, so records are compared by a hash of their sorted form.
export function hash(x){let a=0xdeadbeef,b=0x41c6ce57;for(const c of flat(x)){const n=c.codePointAt(0);a=Math.imul(a^n,2654435761);b=Math.imul(b^n,1597334677)}a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(36)}
const cut=k=>{const i=k.indexOf('/');return[k.slice(0,i),k.slice(i+1)]};
export const paths=d=>Array.isArray(d?.files)?d.files.map(f=>f?.path).filter(Boolean):[];
// Nothing from the network enters the app unless it has the shape the app itself would save.
export function sound(coll,id,d){
  if(!COLLS.includes(coll)||typeof id!=='string'||!/^[\w-]{1,80}$/.test(id)||id==='__proto__'||!d||typeof d!=='object'||Array.isArray(d))return false;
  if(coll+'/'+id===COVER)return d.url===null||(typeof d.url==='string'&&JPG.test(d.url));
  try{return!bad({items:{},logs:{},journal:{},settings:{},[coll]:{[id]:d}})&&paths(d).every(p=>PATH.test(p))}catch{return false}
}
// read(): every record now, as {'logs/id': data}. apply({'logs/id': data or null}): changes the phone in one save.
export function createSync({ls,read,apply,api,files,now=()=>Date.now()}){
  const load=()=>{try{const m=JSON.parse(ls.getItem(META));if(m?.user&&m.base&&m.pend){if(m.odd)m.cursor=0;return m}}catch{}return null};
  let M=load();const save=()=>{if(M)ls.setItem(META,JSON.stringify(M))};
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  // Finds what changed on this phone since it last matched the account.
  function note(){
    if(!M||M.first)return 0;const all=read(),t=Math.max(now(),(M.top||0)+1),seen=new Set(Object.keys(all));let ch=false;
    for(const k of new Set([...seen,...Object.keys(M.base)])){
      const h=seen.has(k)?hash(all[k]):null,b=own(M.base,k)?M.base[k]:null;
      if(h===b){if(M.pend[k]){delete M.pend[k];ch=true}}
      else if(!M.pend[k]||M.pend[k].h!==h){M.pend[k]={t,h};ch=true}
    }
    if(ch)save();return Object.keys(M.pend).length;
  }
  async function pull(){
    let got=0,odd=0;if(!M.cursor)delete M.odd;
    for(;;){
      const user=M.user,rows=await api.pull(M.cursor);if(!M||M.user!==user)throw Error('changed');
      note(); // an edit made while waiting counts as newer than what arrived
      const out={},all=read();
      for(const r of rows){
        const k=r.coll+'/'+r.id,p=M.pend[k],del=r.deleted;M.cursor=Math.max(M.cursor,r.rev);
        M.top=Math.max(M.top||0,r.changed); // a phone whose clock is behind must still win with a later edit
        if(!del&&!sound(r.coll,r.id,r.data)){odd++;M.odd=true;continue} // read again at the next start, in case an update understands it
        if(p&&p.t>r.changed)continue;
        const h=del?null:hash(r.data);if((own(all,k)?hash(all[k]):null)!==h){out[k]=del?null:r.data;got++}
        if(h===null)delete M.base[k];else M.base[k]=h;delete M.pend[k];
      }
      if(Object.keys(out).length)try{apply(out)}catch(e){M=load();throw e} // not saved here, so it is fetched again
      save();if(rows.length<api.page)break;
    }
    if(M.first){delete M.first;save();note()}
    return{got,odd};
  }
  async function push(){
    let sent=0;const lost=[];
    for(;;){
      if(!M)throw Error('changed');const user=M.user;note();const all=read(),keys=Object.keys(M.pend).slice(0,50);if(!keys.length)break;
      const rows=[];
      for(const k of keys){
        const[coll,id]=cut(k),d=own(all,k)?all[k]:null,h=d?hash(d):null;
        // Files go first, so no other phone meets a record whose photo is not there yet.
        if(d)for(const p of paths(d))if(!M.up[p]){const f=await files.get(p);if(M?.user!==user)throw Error('changed');if(f){await api.upload(p,f);if(M?.user!==user)throw Error('changed');M.up[p]=1;save()}else lost.push(p)}
        rows.push({k,h,row:{coll,id,data:d||{},deleted:!d,changed:M.pend[k]?.t??now()}});
      }
      if(M?.user!==user)throw Error('changed');await api.push(rows.map(r=>r.row));if(!M||M.user!==user)throw Error('changed');
      for(const{k,h}of rows){if(h===null)delete M.base[k];else M.base[k]=h;if(M.pend[k]?.h===h)delete M.pend[k]}
      sent+=rows.length;save();
    }
    return{sent,lost};
  }
  // Brings in photos this phone does not have, and drops online copies that nothing uses any more.
  async function carry(){
    if(!M)throw Error('changed');const all=read(),want=new Set(Object.values(all).flatMap(paths));let miss=0;
    for(const p of want){if(!PATH.test(p))continue;if(await files.has(p)){continue}
      const f=await api.download(p);if(f){await files.put(p,f);M.up[p]=1;save()}else miss++}
    if(!Object.keys(M.pend).length){const old=Object.keys(M.up).filter(p=>!want.has(p));if(old.length){await api.erase(old);for(const p of old)delete M.up[p];save()}}
    return miss;
  }
  let busy=null,again=false;
  return{
    get user(){return M?.user??null},get waiting(){return note()},get at(){return M?.at??null},get first(){return!!M?.first},
    // The first link keeps what is on both sides. For a record that exists in both, the account's copy is used.
    link(user){if(M?.user!==user){M={user,cursor:0,base:{},pend:{},up:{},first:true,at:null};save()}},
    // The log on this phone was lost and rebuilt, so what is missing here was not deleted. Both sides are joined again.
    relink(){if(M){M={user:M.user,cursor:0,base:{},pend:{},up:M.up||{},first:true,at:null};save()}},
    unlink(){M=null;ls.removeItem(META)},
    run(){ // one at a time; a call during a run asks for one more
      if(busy){again=true;return busy}
      if(!M)return Promise.resolve(null);
      return busy=(async()=>{try{let r;do{again=false;const a=await pull(),b=await push(),miss=await carry();r={...a,...b,miss};M.at=now();save()}while(again);return r}finally{busy=null}})();
    },
  };
}
