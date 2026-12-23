// Versioned on-device storage. Works on any localStorage-like object, so it can be tested.
// Keys: v1 = data as 1.0 and 1.1 left it, never changed after the upgrade. v2 = live data.
// last = copy taken at each good start. damaged = unreadable data, kept for rescue.
export const V=2,K={v1:'shinro-v1',v2:'shinro-v2',last:'shinro-last',damaged:'shinro-damaged',stamp:'shinro-stamp'};
import {pre} from './bikes.js';
const obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o),COLS=['items','logs','settings'];
const US='2025 US manual, not confirmed for the Philippines';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

export const shaped=s=>obj(s)&&COLS.every(c=>obj(s[c])&&Object.values(s[c]).every(obj))&&['journal','files'].every(c=>s[c]===undefined||(obj(s[c])&&Object.values(s[c]).every(obj)));

// Keeps each schedule item's name inside the service, so history survives later schedule changes.
export function withNames(log,items,P=''){
  if(!Array.isArray(log?.items))return log;
  const names={};for(const i of log.items){const n=log.names?.[i]??items[P+i]?.name;if(n)names[i]=n}
  return Object.keys(names).length?{...log,names}:log;
}
// Only adds fields. Intervals, readings, costs, dates and custom items stay exactly as they were.
export function migrate(s){
  if(!shaped(s))throw Error('shape');
  if((s.v??1)>V)throw Error('newer');
  const items={},logs={};
  for(const[i,x]of Object.entries(s.items))items[i]=x.src==='manual'&&x.srcNote===undefined?{...x,srcNote:US}:x;
  for(const[i,x]of Object.entries(s.logs))logs[i]=withNames(x,s.items,pre(i));
  return{v:V,items,logs,settings:s.settings,journal:s.journal??{},files:s.files??{}};
}
// Every old record and field must still be there with the same value.
export function verify(old,now){
  return now.v===V&&COLS.every(c=>{const a=Object.keys(old[c]);return a.length===Object.keys(now[c]).length&&a.every(i=>now[c][i]&&Object.keys(old[c][i]).every(f=>f==='names'?Object.keys(old[c][i].names||{}).every(n=>now[c][i].names?.[n]===old[c][i].names[n]||!old[c][i].items?.includes(n)):same(old[c][i][f],now[c][i][f])))});
}
export function openStore(ls,blank){
  const get=k=>{try{return ls.getItem(k)}catch{return null}};
  const parse=r=>{try{const s=JSON.parse(r);return shaped(s)?s:null}catch{return null}};
  const start=()=>migrate(blank());
  let key=K.v2,S,note='',locked=false,lost=false,saved=0;const subs=[];
  const keep=raw=>{try{ls.setItem(K.damaged,raw)}catch{locked=true}};
  const write=(k,s)=>{
    const t=JSON.stringify(s);
    try{ls.setItem(k,t)}catch(e){if(get(K.last)===null)throw e;ls.removeItem(K.last);ls.setItem(k,t)}
  };
  const upgrade=raw=>{ // from the 1.0 or 1.1 data
    const old=parse(raw);if(!old)return false;
    try{const now=JSON.parse(JSON.stringify(migrate(old)));if(!verify(old,now))throw Error('verify');write(K.v2,now);
      if(!same(JSON.parse(get(K.v2)),now))throw Error('readback');key=K.v2;S=now}
    catch{try{ls.removeItem(K.v2)}catch{}key=K.v1;S=old;note='Your log could not be moved to the new format, so the app is using it as it was. Nothing was lost. Free some phone storage, then reopen the app.'}
    return true;
  };
  const r2=get(K.v2),r1=get(K.v1);
  if(r2!==null){
    const s=parse(r2);
    if(s&&(s.v??1)>V){S=s;locked=true;note='Your log was saved by a newer version of this app. You can look, but not change it. Install the newer version.'}
    else if(s)S=s.v===V?s:migrate(s);
    else{
      lost=true;keep(r2);const l=parse(get(K.last));
      if(l&&(l.v??1)<=V){S=migrate(l);note='Your latest log could not be read. The app opened the copy from the last time it started, so check your newest entries.'}
      else if(r1!==null&&upgrade(r1))note=note||'Your latest log could not be read. The app opened the copy from before the 1.2 update, so newer entries are missing.';
      else{S=start();note='Your log could not be read, so the list is empty. Restore a backup under Profile, Reminders and backup. The unreadable data is still kept on this phone.'}
    }
  }else if(r1!==null){
    if(!upgrade(r1)){lost=true;keep(r1);S=start();note='Your log could not be read, so the list is empty. Restore a backup under Profile, Reminders and backup. The unreadable data is still kept on this phone.'}
  }else{S=start();lost=true}
  if(!note&&key===K.v2)try{ls.setItem(K.last,JSON.stringify(S))}catch{}
  return{
    get state(){return S},get note(){return note},get key(){return key},
    // lost: the log here is a stand-in for one that was missing or unreadable, so nothing missing from it was deleted by the rider.
    get lost(){return lost},get locked(){return locked},get saved(){return saved},get stamp(){return+get(K.stamp)||0},onSave:f=>subs.push(f),said(t){note=t},
    // Saves first, then switches, so a failed save leaves the old data in place.
    commit(next){if(locked)throw Error('locked');write(key,next);S=next;saved++;const t=Math.max(Date.now(),(+get(K.stamp)||0)+1);try{ls.setItem(K.stamp,String(t))}catch{}for(const f of subs)f(t)},
    put(c,i,d){this.commit({...S,[c]:{...S[c],[i]:c==='logs'?withNames(d,S.items,pre(i)):d}})},
    remove(c,i){const n={...S[c]};delete n[i];this.commit({...S,[c]:n})},
  };
}
