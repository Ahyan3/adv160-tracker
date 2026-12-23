// More than one bike in one store. The first bike keeps its records exactly as they were.
// Every record of another bike has that bike's prefix in its id, so saving, backup and sync need no second format. Pure.
const RE=/^(b[0-9a-f]{8}--)([\s\S]+)$/;
export const pre=id=>RE.exec(id)?.[1]||'',base=id=>RE.exec(id)?.[2]||id;
export const newPre=()=>'b'+crypto.randomUUID().slice(0,8)+'--';
// Belongs to the rider, whichever bike is open: the accessories list, and papers marked so.
const shared=(c,i,d)=>c==='settings'?i==='gear':c==='items'&&!pre(i)&&d?.rider===true;
export const bikes=s=>[{id:'',...s.settings.profile},...Object.entries(s.settings).filter(([i])=>pre(i)&&base(i)==='profile').map(([i,d])=>({...d,id:pre(i)})).sort((a,b)=>(a.at??0)-(b.at??0))];
// The id a record really has, for the bike that is open.
export const real=(s,P,c,i)=>!P||shared(c,i,s[c]?.[i])||(c==='settings'&&i==='gear')?i:P+i;
// One bike's records, with plain ids.
export const view=(s,P,c)=>Object.entries(s[c]||{}).filter(([i,d])=>pre(i)===P||shared(c,i,d)).map(([i,d])=>[base(i),d]);
// Another ADV160 starts with the same schedule. For any other model nothing is assumed, except the yearly papers.
export function addBike(s,P,{name,model,other},seed,at){
  const items={...s.items},cur=s.settings.main?.currency??'₱';
  for(const[i,d]of Object.entries(seed))if(!other||d.renew)items[P+i]=structuredClone(d);
  return{...s,items,settings:{...s.settings,[P+'profile']:{bname:name,at,...(other?{other:true,model}:{})},[P+'main']:{currency:cur,kmDay:null}}};
}
export function dropBike(s,P){
  if(!P)throw Error('first');const n={...s};
  for(const c of['items','logs','journal','settings'])n[c]=Object.fromEntries(Object.entries(s[c]||{}).filter(([i])=>pre(i)!==P));
  return n;
}
