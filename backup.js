// Backup file: a plain ZIP (stored, not compressed) with data.json, cover.jpg and the attachments. Pure, so it can be tested.
import {migrate,V} from './store.js';
import {pre,base} from './bikes.js';
// Format 3 is written only when there is more than one bike, so an older app never mixes their logs.
export const FORMAT=3;
const T=new Uint32Array(256).map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n});
export const crc=u=>{let c=~0;for(let i=0;i<u.length;i++)c=T[(c^u[i])&255]^(c>>>8);return~c>>>0};
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const MIME=['image/jpeg','image/png','image/webp','application/pdf'],KINDS=['odo','fuel','service','repair','expense'],ST=['normal','monitoring','attention','critical'];
const head=(sig,parts)=>{const n=parts.reduce((s,[z])=>s+z,4),u=new Uint8Array(n),d=new DataView(u.buffer);d.setUint32(0,sig,true);let o=4;for(const[z,v]of parts){z===2?d.setUint16(o,v,true):d.setUint32(o,v,true);o+=z}return u};
// entries: [{name, bytes: async()=>Uint8Array}], write: async(Uint8Array)
export async function zip(entries,write){
  let off=0;const cd=[],put=async u=>{await write(u);off+=u.length};
  for(const e of entries){
    const u=await e.bytes(),nm=enc.encode(e.name),c=crc(u),at=off;
    const com=[[2,20],[2,0x800],[2,0],[2,0],[2,0x21],[4,c],[4,u.length],[4,u.length],[2,nm.length],[2,0]];
    await put(head(0x04034b50,com));await put(nm);await put(u);
    cd.push(head(0x02014b50,[[2,20],...com,[2,0],[2,0],[2,0],[4,0],[4,at]]),nm);
  }
  const start=off;for(const u of cd)await put(u);
  await write(head(0x06054b50,[[2,0],[2,0],[2,entries.length],[2,entries.length],[4,off-start],[4,start],[2,0]]));
}
const bytes=async(f,a,b)=>new Uint8Array(await f.slice(a,b).arrayBuffer());
export async function unzip(f){
  const n=f.size,tail=await bytes(f,Math.max(0,n-65557),n);let i=tail.length-22;
  const v=u=>new DataView(u.buffer,u.byteOffset,u.length);
  while(i>=0&&v(tail).getUint32(i,true)!==0x06054b50)i--;
  if(i<0)throw Error('end');
  const t=v(tail),count=t.getUint16(i+10,true),len=t.getUint32(i+12,true),at=t.getUint32(i+16,true),out=new Map();
  if(at+len>n)throw Error('cut');
  const cd=await bytes(f,at,at+len),d=v(cd);let o=0;
  for(let k=0;k<count;k++){
    if(d.getUint32(o,true)!==0x02014b50)throw Error('dir');
    const m=d.getUint16(o+10,true),c=d.getUint32(o+16,true),size=d.getUint32(o+20,true),nl=d.getUint16(o+28,true),x=d.getUint16(o+30,true)+d.getUint16(o+32,true),lo=d.getUint32(o+42,true),name=dec.decode(cd.subarray(o+46,o+46+nl));
    if(m!==0||out.has(name))throw Error('method');
    out.set(name,{size,read:async()=>{
      const h=v(await bytes(f,lo,lo+30));if(h.getUint32(0,true)!==0x04034b50)throw Error('local');
      const s=lo+30+h.getUint16(26,true)+h.getUint16(28,true),u=await bytes(f,s,s+size);
      if(u.length!==size||crc(u)!==c)throw Error('crc '+name);return u}});
    o+=46+nl+x;
  }
  return out;
}
const obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o),num=x=>x==null||(typeof x==='number'&&isFinite(x)&&x>=0),str=x=>x==null||typeof x==='string',day=x=>x==null||x===''||/^\d{4}-\d\d-\d\d$/.test(x),strs=x=>x==null||(Array.isArray(x)&&x.every(y=>typeof y==='string'));
const atts=x=>x==null||(Array.isArray(x)&&x.every(f=>obj(f)&&typeof f.name==='string'&&MIME.includes(f.mime)&&num(f.size)&&typeof f.path==='string'));
// Every record is checked, so a damaged or edited file can never put unusable data into the app.
export function bad(s){
  for(const i of Object.values(s.items))if(typeof i.name!=='string'||!['km','months','first','firstMonths','order'].every(k=>num(i[k]))||!['src','srcNote','note'].every(k=>str(i[k]))||!day(i.srcDate)||!day(i.dueDate)||!(i.rider==null||typeof i.rider==='boolean'))return'a schedule item';
  for(const l of Object.values(s.logs))if(!KINDS.includes(l.type)||!day(l.date)||!['km','litres','cost','fee','avg','volts','bars','at'].every(k=>num(l[k]))||!['note','parts','provider','mech','work','cat'].every(k=>str(l[k]))||!strs(l.items)||!strs(l.book)||!strs(l.lights)||!(l.looks==null||(obj(l.looks)&&Object.values(l.looks).every(x=>x==='ok'||x==='bad')))||!(l.names==null||(obj(l.names)&&Object.values(l.names).every(str)))||!(l.trip==null||(obj(l.trip)&&['a','b'].includes(l.trip.kind)&&typeof l.trip.val==='number'))||!atts(l.files))return'a log entry';
  for(const j of Object.values(s.journal||{}))if(!day(j.date)||!day(j.resolved)||!num(j.km)||!num(j.at)||!ST.includes(j.status)||!['symptom','obs','severity','cause','resolution'].every(k=>str(j[k]))||!atts(j.files))return'a journal entry';
  for(const[id,x]of Object.entries(s.settings)){const k=base(id);
  const p=k==='profile'&&x;if(p&&(!['bname','model','owner','plate','dealer','frame','engine','coupon'].every(k=>str(p[k]))||!day(p.bought)||!(p.fresh==null||typeof p.fresh==='boolean')||!(p.other==null||typeof p.other==='boolean')||!num(p.at)||!num(p.year)))return'the profile';
  const m=k==='main'&&x;if(m&&(!str(m.currency)||!num(m.kmDay)))return'the settings';
  const b=k==='bike'&&x;if(b&&(!(b.color==null||/^#[0-9a-f]{6}$/.test(b.color))||!(b.view==null||b.view==='pic')||!atts(b.files)||!(b.pins==null||(obj(b.pins)&&Object.values(b.pins).every(x=>Array.isArray(x)&&x.length===2&&x.every(n=>typeof n==='number'&&n>=0&&n<=100))))))return'the bike picture';
  if(k==='cover'&&!atts(x.files))return'the cover photo'}
  return'';
}
const err=(code,m)=>Object.assign(Error(m||code),{code});
export const data=(state,cover,made)=>({app:'shinro',format:['items','logs','journal','settings'].some(c=>Object.keys(state[c]||{}).some(pre))?FORMAT:2,made,cover:!!cover,...state});
// Reads and fully checks a backup. Returns {state, cover: Uint8Array|dataURL|null, files: Map(path → Uint8Array reader), made}.
export async function open(f){
  const magic=await bytes(f,0,4);let d,z=null;
  try{
    if(magic[0]===0x50&&magic[1]===0x4b){z=await unzip(f);d=JSON.parse(dec.decode(await z.get('data.json').read()))}
    else d=JSON.parse(await f.text());
  }catch{throw err(magic[0]===0x50?'damaged':'notours')}
  if(d?.app!=='shinro')throw err('notours');
  if((d.v??1)>V||(d.format??1)>FORMAT)throw err('newer');
  let state;try{state=migrate({v:d.v,items:d.items,logs:d.logs,settings:d.settings,journal:d.journal,files:d.files})}catch{throw err('damaged')}
  const b=bad(state);if(b)throw err('damaged',b);
  let cover=null;const files=new Map();
  try{
    if(z){
      if(d.cover)cover=await z.get('cover.jpg').read();
      for(const r of[...Object.values(state.logs),...Object.values(state.journal),...Object.values(state.settings)])for(const a of r.files||[])if(!files.has(a.path)){const e=z.get('files/'+a.path);await e.read();files.set(a.path,e.read)}
    }else{
      if(/^data:image\/jpeg;base64,/.test(d.cover))cover=d.cover;
      if([...Object.values(state.logs),...Object.values(state.journal),...Object.values(state.settings)].some(r=>r.files?.length))throw 0;
    }
  }catch{throw err('damaged','an attachment')}
  return{state,cover,files,made:typeof d.made==='string'?d.made:null};
}
