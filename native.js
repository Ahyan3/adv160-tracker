// Phone side of the app: on-device storage, reminders, backup, back button.
import {updates} from './update.js';
import * as FLAT from './flat.js';
import {Capacitor,SystemBars,registerPlugin} from '@capacitor/core';
import {LocalNotifications as LN} from '@capacitor/local-notifications';
import {Filesystem,Directory} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';
import {App} from '@capacitor/app';
import seed from './seed.json';
import {advise,TIPS} from './advice.js';
import * as bike from './bike.js';
import {ride} from './ride.js';
import {streak,stickers} from './care.js';
import {icon} from './icons-ui.js';
import {LOGO} from './logo.js';
import * as trips from './trip.js';
import {fuel,solve} from './fuel.js';
import {GEAR,TABS,ITEMS,SEEN} from './accessories.js';
import {TOPICS,RCHECKED} from './riding.js';
import {PARTS,ART,art,thumb} from './parts.js';
import {booklet,nameOf} from './booklet.js';
import {plan,track,iso,hhmm,atTime,skipToday} from './remind.js';
import {result,checks} from './alerts.js';
import {openStore,migrate,K} from './store.js';
import {zip,data,open as openBackup} from './backup.js';
import {saveFile,loadFile,dropFile,filesOf,sweep,b64,un64,addFile,urlOf,uriOf} from './files.js';
import {account} from './account.js';
import {hash} from './sync.js';
import {mirror} from './mirror.js';
import * as B from './bikes.js';
import {fil,say as T,names,setLang} from './fil-ui.js';
import {forecast} from './forecast.js';
import {historyPdf} from './pdf.js';
import './check.js';
import * as web from './web/web.js';
// WEB is true only in the website build (see build.py).
if(WEB)web.single();
window.trips=trips;window.fuel=fuel;window.fuelSolve=solve;window.GEAR=GEAR;window.LEARN={TABS,ITEMS,SEEN,TOPICS,RCHECKED};window.FLAT=FLAT;window.BOOK={booklet,nameOf};
window.forecast=forecast;window.shinroAdvise=advise;window.ui={LOGO,icon,ride,...bike,streak,stickers,TIPS,PARTS,ART,art,thumb};
const Viewer=registerPlugin('Viewer'),DRAFT='shinro-draft';
const root=document.documentElement;try{const t=localStorage.getItem('shinro-theme');if(t==='light'||t==='dark')root.dataset.theme=t}catch{}
if(Capacitor.isNativePlatform())window.buzz=kind=>Viewer.buzz({kind}).catch(()=>{});
window.att={add:addFile,url:urlOf,
  open:async f=>{
    if(WEB){const w=window.open('','_blank');try{const u=await urlOf(f);if(w)w.location=u;else web.download([await loadFile(f.path)],f.name,f.mime)}catch{w?.close();throw{user:f.name+' is not on this phone.'}}return}
    let url;try{await loadFile(f.path);url=await uriOf(f.path)}catch{throw{user:f.name+' is not on this phone.'}}
    try{await Viewer.open({url,mime:f.mime})}catch{try{await Share.share({title:f.name,files:[url]})}catch(e){if(!/cancel/i.test(e?.message||''))throw{user:'No app on this phone can open it.'}}}
  },
  // The form is kept while the camera or picker is open, because the phone may close the app then.
  draft:d=>{try{if(d===undefined){const x=JSON.parse(localStorage.getItem(DRAFT));return x&&{...x,kept:true}}if(d)localStorage.setItem(DRAFT,JSON.stringify(d));else localStorage.removeItem(DRAFT)}catch{return null}}};

const subs=new Set();
const blank=()=>({items:structuredClone(seed),logs:{},settings:{main:{currency:'₱',kmDay:null}}});
const store=openStore(localStorage,blank);let acct=null;
// Browser storage can lose its last seconds, or everything. The copy in a file is then put back.
const copy=mirror({read:async n=>(await Filesystem.readFile({path:n,directory:Directory.Data,encoding:'utf8'})).data,write:(n,data)=>Filesystem.writeFile({path:n,directory:Directory.Data,data,encoding:'utf8'})});
async function heal(){
  if(store.locked)return false;const n0=store.saved,had=store.stamp,c=await copy.newest();if(!c)return true;
  if(store.lost){ // anything entered in the meantime is kept too
    const s=migrate(c.state),S=store.state,bare=!store.note;
    store.commit({...s,logs:{...s.logs,...S.logs},journal:{...s.journal,...S.journal}});store.said(bare?'':'Your log could not be read, so the app opened its second copy. Check your newest entries.');
    tell();$('n-store').textContent=store.note;$('n-store').hidden=!store.note;say('Your log was brought back from its second copy.');
  }else if(had>0&&c.stamp>had&&store.saved===n0){store.commit(migrate(c.state));tell()}
  return true;
}
// The bike that is open on this phone. '' is the first one.
const OPEN='shinro-bike';let P=localStorage.getItem(OPEN)||'';
const known=()=>{if(P&&!store.state.settings[P+'profile']){P='';localStorage.removeItem(OPEN);window.shinroSwitched?.()}};known();
const tell=()=>{known();for(const f of subs)f();acct?.changed()};
const clean=o=>JSON.parse(JSON.stringify(o));
const metadata={fromCache:false,hasPendingWrites:false};
const split=p=>p.split('/');
const put=(c,i,d)=>{store.put(c,i,clean(d));tell()},at=(c,i)=>store.state[c]?.[i],rid=(c,i)=>B.real(store.state,P,c,i);
const listen=g=>{subs.add(g);g();return()=>subs.delete(g)};
const doc=p=>{const[c,i]=split(p);return{
  set:async d=>put(c,rid(c,i),d),
  update:async d=>{const r=rid(c,i);if(!at(c,r))throw{code:'invalid_argument'};put(c,r,{...at(c,r),...d})},
  delete:async()=>{store.remove(c,rid(c,i));tell()},
  onSnapshot:f=>listen(()=>f({id:i,exists:!!at(c,rid(c,i)),data:()=>at(c,rid(c,i)),metadata}))}};
const collection=c=>{const q={orderBy:()=>q,limit:()=>q,
  add:async d=>{const id=crypto.randomUUID();put(c,(c==='items'&&d.rider?'':P)+id,d);return{id}},
  onSnapshot:f=>listen(()=>f({docs:B.view(store.state,P,c).map(([id,d])=>({id,data:()=>d})),metadata}))};return q};
window.claude={use:async k=>k==='db'?{doc,collection}:null};
// Switching changes only which records are shown. The screen is drawn once, after all of them have changed.
const use=id=>{P=id;if(id)localStorage.setItem(OPEN,id);else localStorage.removeItem(OPEN);window.shinroHold=true;try{window.shinroSwitched?.();tell()}finally{window.shinroHold=false}window.shinroDraw?.()};
window.bikes={get open(){return P},list:()=>B.bikes(store.state),use,
  raw:id=>({items:B.view(store.state,id,'items').map(([id,d])=>({...d,id})),logs:B.view(store.state,id,'logs').map(([id,d])=>({...d,id})),prof:at('settings',id+'profile')||{},set:at('settings',id+'main')||{}}),
  add:d=>{const id=B.newPre();store.commit(B.addBike(store.state,id,d,migrate(blank()).items,Date.now()));use(id)}};
// The home screen widget gets a few finished words, and works out by itself when a date has passed.
let shownW='';window.shinroWidget=w=>{const t=JSON.stringify(w);if(t===shownW||!Capacitor.isNativePlatform())return;shownW=t;Viewer.widget(fil?{...w,odo:T(w.odo),read:T(w.read),title:T(w.title),at:T(w.at),l_next:T('Next service'),l_soon:T('Due soon'),l_over:T('Overdue'),l_open:T('Open the app to start')}:w).catch(()=>{})};
window.historyPdf=async(d,name)=>{
  if(WEB){web.download([historyPdf(d)],name,'application/pdf');return true}
  const directory=Directory.Cache,path=name;
  try{try{for(const f of(await Filesystem.readdir({path:'',directory})).files)if(/service-history-.*\.pdf$/.test(f.name))await Filesystem.deleteFile({path:f.name,directory})}catch{}
    await Filesystem.writeFile({path,directory,data:b64(historyPdf(d))})}catch{throw{user:'The PDF could not be made. Free some phone storage, then try again.'}}
  try{await Share.share({title:d.name+' service history',files:[(await Filesystem.getUri({path,directory})).uri]});return true}
  catch(e){if(/cancel/i.test(e?.message||''))return false;throw{user:'The PDF could not be shared.'}}
};

const $=i=>document.getElementById(i),say=t=>{$('msg').textContent=t};
const TEST=9999,LONG=9998,clock=d=>d.toLocaleTimeString('en',{hour:'numeric',minute:'2-digit'}),SINCE='shinro-since',TIME='shinro-remind-at',SKIP='shinro-remind-skip';
// The alert time belongs to this phone, so it stays out of the log and the online copy.
const time=()=>hhmm(localStorage.getItem(TIME)),spoken=()=>clock(atTime('2026-01-01',0,time())).replace(':00','');
let next=null,want=null,running=false,timer=0,allowed=false,exact=false;
const note=n=>({id:n.id,title:T(n.title),body:T(n.body),isExactNotification:exact,schedule:{at:n.at,allowWhileIdle:true}});
async function sync(){
  if(running||!allowed)return;running=true;
  try{while(want){const w=want;want=null;
    // New ones first (the same day replaces itself), then the leftovers go. Closed halfway, there are still alerts.
    const on=new Set(w.map(n=>n.id));if(w.length)await LN.schedule({notifications:w.map(note)});
    await Viewer.queue({list:w.map(n=>({id:n.id,title:T(n.title),body:T(n.body),at:+n.at}))}).catch(()=>{});
    const p=(await LN.getPending()).notifications.filter(n=>n.id!==TEST&&n.id!==LONG&&!on.has(n.id));if(p.length)await LN.cancel({notifications:p.map(({id})=>({id}))});
  }}catch(e){say('Reminders could not be set. Close and reopen the app to try again.')}
  running=false;
}
let drawn=null;
// Names the rider chose are shown as they are in Filipino too.
const mine=()=>{const s=store.state,o=[];for(const[k,v]of Object.entries(s.settings))if(k.endsWith('profile')&&v)o.push(v.bname,v.model,v.owner,v.dealer);for(const i of Object.values(s.items))o.push(i?.name);for(const l of Object.values(s.logs))if(l?.names)o.push(...Object.values(l.names));for(const j of Object.values(s.journal||{}))o.push(j?.symptom);names([...o,'Shinro'])};
window.onShinroDraw=(ds,lastRead)=>{
  if(fil)mine();
  drawn=[ds,lastRead];
  let since={};try{since=JSON.parse(localStorage.getItem(SINCE))||{}}catch{}
  since=track(since,ds);try{localStorage.setItem(SINCE,JSON.stringify(since))}catch{}
  want=plan(ds,lastRead,new Date(),since,time(),localStorage.getItem(SKIP));next=want[0]||null;status();clearTimeout(timer);timer=setTimeout(sync,400);
};
const status=()=>{const e=$('n-st');if(WEB){if(e)e.textContent=next?'Next reminder: '+next.at.toLocaleDateString('en',{weekday:'short',day:'numeric',month:'short'})+', '+next.title+'.':'No item has a due date yet.';return}if(e)e.textContent=!allowed?'Alerts are off on this phone.':next?'Alerts are on. Next: '+next.at.toLocaleDateString('en',{weekday:'short',day:'numeric',month:'short'})+' around '+spoken()+', '+next.title+'.':'Alerts are on. Nothing is scheduled yet, because no item has a due date.'};
// Alerts already on screen are out of date once the app is open.
// What the phone reports about alerts, with a button for each thing the rider can fix.
async function health(){
  let r;try{r=await Viewer.alerts()}catch{return}
  exact=!!r.exact;const e=$('n-ck');if(!e)return;const t=result(r,Date.now(),x=>clock(new Date(x)));
  e.innerHTML=(t?'<p class="'+(t.wait?'':t.ok?'ok':'no')+'"><b></b></p>':'')+checks(r).map(([ok,w,b,a])=>'<div class="'+(ok?'ok':'no')+'">'+icon(ok?'yes':'no')+'<span>'+w+'</span>'+(ok||!b?'':'<button class="q" type="button" data-fix="'+a+'">'+b+'</button>')+'</div>').join('')
    +(r.honor?'<div>'+icon('go')+'<span>App launch on Honor: all three switches must be on. The app cannot see this setting.</span><button class="q" type="button" data-fix="launch">Open</button></div>':'');
  if(t)e.querySelector('b').textContent=t.text;if(t&&!t.ok&&!t.wait)$('hon').open=true;
}
// A test alert stays: opening the app to look for it must not remove it.
const clear=async()=>{Viewer.seen().catch(()=>{});try{const l=(await LN.getDeliveredNotifications()).notifications,old=l.filter(n=>n.id!==TEST&&n.id!==LONG);
  if(old.length===l.length)await LN.removeAllDeliveredNotifications();else if(old.length)await LN.removeDeliveredNotifications({notifications:old})}catch{}};
window.shinroPlan=plan;
const perm=async ask=>{if(WEB){status();return false}try{allowed=(await(ask?LN.requestPermissions():LN.checkPermissions())).display==='granted'}catch{allowed=false}$('n-on').hidden=allowed;status();return allowed};

addEventListener('DOMContentLoaded',()=>{
  health().then(()=>perm(false)).then(sync);clear();
  $('n-ck').onclick=async e=>{const a=e.target.closest('[data-fix]')?.dataset.fix;if(!a)return;
    if(a==='app')return $('b-app').click();
    try{await Viewer[a]()}catch{say(a==='launch'?'This phone did not let the app open that page. In Settings, search for App launch.':'Search your phone settings for Battery optimization, then allow this app.');if(a==='launch')$('hon').open=true}};
  $('n-store').textContent=store.note;$('n-store').hidden=!store.note;
  $('b-on').onclick=async()=>{if(await perm(true)){sync();say('Phone reminders are on. They arrive around '+spoken()+'.')}else say('Notifications are blocked. Turn them on in Android Settings, Apps, ADV160 Tracker, Notifications.')};
  $('m-lang').textContent=fil?'Filipino':'English';for(const b of $('lang').children){b.setAttribute('aria-pressed',(b.dataset.l==='fil')===fil);b.onclick=()=>{if((b.dataset.l==='fil')!==fil)try{setLang(b.dataset.l)}catch{say('The language could not be saved. Free some phone storage, then try again.')}}}
  $('n-time').value=time();$('n-time').onchange=()=>{
    const v=$('n-time').value;if(!v){$('n-time').value=time();return}
    try{const skip=skipToday(time(),localStorage.getItem(SKIP));skip?localStorage.setItem(SKIP,skip):localStorage.removeItem(SKIP);localStorage.setItem(TIME,v)}catch{return say('The time could not be saved. Free some phone storage, then try again.')}
    if(drawn)window.onShinroDraw(...drawn);say(WEB?'Time saved. Add the dates to your calendar again to use it there.':'Alerts will come around '+spoken()+(allowed?'.':', once alerts are turned on.'));
  };
  $('b-app').onclick=()=>Viewer.settings().catch(()=>say('Open Android Settings, Apps, ADV160 Tracker.'));
  $('b-long').onclick=async()=>{
    if(!await perm(true))return say('Notifications are blocked. Turn them on in Android Settings, Apps, ADV160 Tracker, Notifications.');
    const at=new Date(Date.now()+15*60e3),t={id:LONG,title:'ADV160 Tracker, 15-minute test',body:'It was set for '+clock(at)+'. If that is about now, reminders work with the app closed.'};
    try{await LN.cancel({notifications:[{id:LONG}]});await LN.schedule({notifications:[note({...t,at})]});
      await Viewer.watch({...t,at:+at}).catch(()=>{});health();say('Set for '+clock(at)+'. Close the app and lock the phone now. If nothing has come by '+clock(new Date(+at+5*60e3))+', open this page again: it tells you what happened.')}catch{say('The test reminder could not be set.')}
  };
  $('b-test').onclick=async()=>{
    if(!await perm(true))return say('Notifications are blocked. Turn them on in Android Settings, Apps, ADV160 Tracker, Notifications.');
    try{await LN.schedule({notifications:[note({id:TEST,title:'ADV160 Tracker test',body:'Reminders work on this phone.',at:new Date(Date.now()+5000)})]});say('Test reminder set. It should arrive within a minute or so.')}catch{say('The test reminder could not be set.')}
  };
  const LS=localStorage,COVER='shinro-cover',NEXT='shinro-cover-next',BEFORE='shinro-before',MADE='shinro-backup-at';
  const js=k=>{try{return JSON.parse(LS.getItem(k))}catch{return null}};
  const count=s=>[[B.bikes(s).length>1?B.bikes(s).length:0,'bikes'],[Object.keys(s.logs).length,'log entries','log entry'],[Object.keys(s.journal||{}).length,'journal entries','journal entry'],[Object.values(s.items).length,'schedule items','schedule item'],[filesOf(s).length,'attachments','attachment']].filter(x=>x[0]).map(x=>x[0]+' '+(x[0]===1?x[2]:x[1])).join(', ')||'nothing';
  const when=t=>new Date(t).toLocaleString('en',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'});
  const lastMade=()=>{const t=LS.getItem(MADE);$('b-at').textContent=t?'Last backup: '+when(t)+'.':'No backup made yet.';$('b-undo').hidden=!js(BEFORE)};
  let working=false;const alone=f=>async(...a)=>{if(working)return;working=true;try{await f(...a)}finally{working=false;lastMade()}};
  $('b-save').onclick=alone(async()=>{
    const s0=store.state,cover=LS.getItem(COVER),made=new Date(),directory=Directory.Cache,path='adv160-tracker-backup-'+iso(made)+'.zip';
    // A photo can be missing after moving to a new phone. The backup is still made, without it.
    say('Checking the photos');const gone=[];for(const f of new Map(filesOf(s0).map(f=>[f.path,f])).values())try{await Filesystem.stat({path:f.path,directory:Directory.Data})}catch{gone.push(f)}
    if(gone.length&&!confirm((gone.length===1?'1 photo or file is':gone.length+' photos or files are')+' no longer on this phone: '+gone.slice(0,3).map(f=>f.name).join(', ')+(gone.length>3?' and more':'')+'.\n\nMake the backup without '+(gone.length===1?'it':'them')+'? Everything else is included.'))return say('No backup was made.');
    const no=new Set(gone.map(f=>f.path)),fit=c=>Object.fromEntries(Object.entries(c||{}).map(([i,x])=>[i,x.files?.some(f=>no.has(f.path))?{...x,files:x.files.filter(f=>!no.has(f.path)),...(x.own?{own:false}:{})}:x])),s=no.size?{...s0,logs:fit(s0.logs),journal:fit(s0.journal),settings:fit(s0.settings)}:s0;
    say('Making the backup');const whole=[];
    try{
      try{for(const f of(await Filesystem.readdir({path:'',directory})).files)if(/^adv160-tracker-backup-/.test(f.name))await Filesystem.deleteFile({path:f.name,directory})}catch{}
      const seen=new Set(),E=[{name:'data.json',bytes:async()=>new TextEncoder().encode(JSON.stringify(data(s,cover,made.toISOString())))}];
      if(cover)E.push({name:'cover.jpg',bytes:async()=>un64(cover.split(',')[1])});
      for(const f of filesOf(s))if(!seen.has(f.path)){seen.add(f.path);E.push({name:'files/'+f.path,bytes:async()=>{try{return await loadFile(f.path)}catch{const r=[...Object.values(s.logs),...Object.values(s.journal)].find(r=>r.files?.includes(f));throw{lost:{name:f.name,date:r?.date}}}}})}
      // Written in pieces, so a large backup never sits in memory twice.
      let buf=[],n=0,first=true;const flush=async()=>{if(!n)return;const u=new Uint8Array(n);let o=0;for(const x of buf){u.set(x,o);o+=x.length}buf=[];n=0;if(WEB){whole.push(u);return}const q={path,directory,data:b64(u)};await(first?Filesystem.writeFile(q):Filesystem.appendFile(q));first=false};
      await zip(E,async u=>{for(let o=0;o<u.length;o+=524288){const x=u.subarray(o,o+524288);buf.push(x);n+=x.length;if(n>=524288)await flush()}});await flush();
    }catch(e){return say(e?.lost?'The backup stopped, because "'+e.lost.name+'" is no longer on this phone. '+(e.lost.date?'Open the entry from '+e.lost.date+', remove that file':'Remove or replace your bike photo in Profile')+', then try again.':'The backup could not be made. Free some phone storage, then try again.')}
    try{
      if(WEB)web.download(whole,path,'application/zip');
      else{const{uri}=await Filesystem.getUri({path,directory});
      await Share.share({title:'ADV160 Tracker backup',files:[uri]})}
      LS.setItem(MADE,made.toISOString());say('Backup made with '+count(s)+'. Keep it somewhere outside this phone.'+(window.shinroFresh?.()||''));
    }catch(e){say(/cancel/i.test(e?.message||'')?'Backup not shared, so it was not saved anywhere.':'The backup could not be shared.')}
  });
  // Swaps in a checked state. The old state stays as an undo copy, and the switch itself is one save.
  const swap=(next,cover)=>{
    const id=crypto.randomUUID(),old=JSON.stringify({at:new Date().toISOString(),state:store.state,cover:LS.getItem(COVER),owner:acct?.owner??null,made:LS.getItem(MADE)}),was=LS.getItem(BEFORE);
    try{
      LS.removeItem(BEFORE);LS.removeItem(K.last);
      LS.setItem(BEFORE,old);LS.setItem(NEXT,JSON.stringify({id,cover}));
      store.commit({...next,restored:id});
    }catch(e){LS.removeItem(NEXT);LS.removeItem(BEFORE);try{if(was)LS.setItem(BEFORE,was)}catch{}throw e}
    settle();tell();lastMade();
  };
  // Finishes the cover part of a restore, also after the app was closed in the middle of one.
  const settle=()=>{const n=js(NEXT);LS.removeItem(NEXT);if(n&&n.id===store.state.restored)try{if(n.cover)LS.setItem(COVER,n.cover);else LS.removeItem(COVER)}catch{say('The cover photo did not fit on this phone.')}};
  settle();lastMade();
  // Unused photos are cleared only when the log is known to be whole.
  heal().then(whole=>{store.onSave(t=>copy.keep(t,store.state));if(whole)copy.keep(Math.max(store.stamp,1),store.state);if(whole&&!store.lost&&!store.note)return sweep([store.state,js(K.last),js(BEFORE)?.state,{logs:{d:js(DRAFT)?.v}}])}).catch(()=>{store.onSave(t=>copy.keep(t,store.state))});
  // The cover lives apart from the log, so a large photo can never block saving an entry.
  // The first bike's cover is as it always was. Another bike has its own, kept with its other photos.
  const NONE='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><path fill="#8b979f" d="M0 0h320v200H0z"/><path fill="none" stroke="#f4f6f7" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" d="M110 118a18 18 0 1 0 .1 0M210 118a18 18 0 1 0 .1 0M128 136h50l20-46h-32l-20 20-26-6M198 90l-7-32h20"/></svg>');
  let shownC=null,urlC=null;const paint=u=>{$('cover').src=$('hero').src=u};
  const show=()=>{
    const f=P&&(at('settings',P+'cover')?.files?.[0]||at('settings',P+'bike')?.files?.[0]),c=P?null:LS.getItem(COVER),k=P+(f?.path||'')+(c?hash(c):'')+(P&&at('settings',P+'profile')?.other);
    $('p-reset').hidden=P?!at('settings',P+'cover')?.files?.length:!c;if(k===shownC)return;shownC=k;
    if(urlC){const u=urlC;urlC=null;setTimeout(()=>URL.revokeObjectURL(u),1e3)}
    paint(P?at('settings',P+'profile')?.other?NONE:'bike.webp':c||'cover.jpg');
    if(f)urlOf(f).then(u=>{if(shownC!==k)return URL.revokeObjectURL(u);paint(urlC=u)},()=>{});
  };
  // The build made for the owner has their photo in it and marks it. It is kept on the phone, because later versions come without it.
  if(document.querySelector('meta[name=own-cover]')&&!LS.getItem('shinro-cover-kept'))fetch('cover.jpg').then(r=>r.blob()).then(b=>new Promise((f,j)=>{const r=new FileReader;r.onload=()=>f(r.result);r.onerror=j;r.readAsDataURL(b)})).then(u=>{if(!LS.getItem(COVER))LS.setItem(COVER,u);LS.setItem('shinro-cover-kept','1');show()}).catch(()=>{});
  show();subs.add(show);
  $('p-reset').onclick=()=>{if(P){store.remove('settings',P+'cover');return tell()}localStorage.removeItem(COVER);show();acct?.changed()};
  // Removing a bike keeps a safety copy of everything, the same one a reset keeps.
  window.bikes.drop=id=>{const next=B.dropBike(store.state,id);if(P===id)use('');swap(next,LS.getItem(COVER))};
  $('p-cover').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    if(P){const id=P;try{const a=await addFile(f);put('settings',id+'cover',{files:[a]});say('Cover photo changed.')}catch(x){say(x?.user||'That photo could not be used. Try another one.')}return}
    try{const b=await createImageBitmap(f,{imageOrientation:'from-image'}),k=Math.min(1,1280/Math.max(b.width,b.height)),c=document.createElement('canvas');
      c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);let u,q=.82;do{u=c.toDataURL('image/jpeg',q);q-=.15}while(u.length>8e5&&q>.2);localStorage.setItem(COVER,u);show();acct?.changed();say('Cover photo changed.')}
    catch{say('That photo could not be used. Try another one.')}
  };
  // The account keeps the same records online. The phone's copy stays the one the app works from.
  const TYPE={jpg:'image/jpeg',png:'image/png',webp:'image/webp',pdf:'application/pdf'},ext=p=>p.split('.').pop();
  acct=account({store,ls:LS,tell,say,wipe:()=>{swap({...migrate(blank())},null);show()},keep:()=>swap({...store.state},LS.getItem(COVER)),cover:()=>LS.getItem(COVER),setCover:u=>{if(u)LS.setItem(COVER,u);else LS.removeItem(COVER);show()},
    files:{get:async p=>{try{return new Blob([await loadFile(p)],{type:TYPE[ext(p)]})}catch{return null}},has:async p=>{try{await Filesystem.stat({path:p,directory:Directory.Data});return true}catch{return false}},put:async(p,b)=>{await Filesystem.writeFile({path:p,directory:Directory.Data,data:b64(new Uint8Array(await b.arrayBuffer())),recursive:true})}}});
  window.shinroLink=u=>acct.link(u);if(window.shinroUrl)acct.link(window.shinroUrl);
  if(WEB){const u=web.emailLink();if(u)acct.link(u);web.start({ls:LS,say,on:()=>acct.on,dates:()=>web.calendar(drawn?.[0]||[],time(),new Date(),T),onSave:f=>store.onSave(f)})}
  {const U=window.testUpdater||(Capacitor.isNativePlatform()&&registerPlugin('Updater'));
    if(U)updates({ls:LS,on:f=>{if(Capacitor.isNativePlatform())App.addListener('resume',f)},app:{version:()=>U.version(),install:()=>U.install(),get:async(o,f)=>{const h=await U.addListener('progress',e=>f(e.n));try{await U.get(o)}finally{h.remove()}}}}).catch(()=>{})}
  $('b-load').onclick=()=>$('file').click();
  $('file').onchange=alone(async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    say('Checking the backup');let b;
    try{b=await openBackup(f)}catch(x){return say((x.code==='newer'?'That backup was made by a newer version of this app. Update the app first.':x.code==='damaged'?'That backup is damaged'+(x.message&&x.message!=='damaged'?' ('+x.message+' cannot be read)':'')+'.':'That file is not an ADV160 Tracker backup.')+' Nothing was changed.')}
    if(!confirm('Replace everything in the app?\n\nBackup'+(b.made?' from '+when(b.made):'')+': '+count(b.state)+'.\nIn the app now: '+count(store.state)+'.\n\n'+(acct?.on?'You are logged in, so what is saved online and on your other phones is replaced too.\n\n':'')+'You can undo this until the next restore.'))return say('Nothing was changed.');
    const made=[];
    try{
      const to={};for(const x of filesOf(b.state))if(!to[x.path]){to[x.path]=await saveFile(await b.files.get(x.path)(),x.mime);made.push(to[x.path])}
      const fix=c=>Object.fromEntries(Object.entries(c).map(([i,x])=>[i,x.files?{...x,files:x.files.map(y=>({...y,path:to[y.path]}))}:x]));
      swap({...b.state,logs:fix(b.state.logs),journal:fix(b.state.journal),settings:fix(b.state.settings)},b.cover instanceof Uint8Array?'data:image/jpeg;base64,'+b64(b.cover):b.cover);
      show();say('Backup restored: '+count(store.state)+'.');
    }catch{for(const p of made)await dropFile(p);say('The backup could not be restored. Nothing was changed. Free some phone storage, then try again.')}
  });
  // Reset: the app starts like new. A logged-in account is emptied with it; a logged-out one is left alone.
  $('b-reset').onclick=()=>{const s=store.state,n=count({...s,items:{}});
    if(n==='nothing'&&!Object.keys(s.settings.profile||{}).length&&!LS.getItem(COVER)&&hash(migrate(blank()).items)===hash(s.items))return say('There is nothing to reset.');
    $('rs-n').textContent='This clears '+(n==='nothing'?'':n+', ')+(B.bikes(s).length>1?'all bikes, ':'')+'your bike details, booklet marks, photos, stickers and settings. The schedule goes back to the original one.';
    $('rs-a').textContent=acct?.on?'You are logged in, so it also clears what is saved online and on your other phones.':acct?.owner?'You are logged out, so what is saved in your account stays online.':'';
    $('rs-c').checked=false;$('rs-ok').disabled=true;$('rst').showModal()};
  $('rs-c').onchange=e=>{$('rs-ok').disabled=!e.target.checked};
  $('rs-ok').onclick=alone(async()=>{
    try{swap(migrate(blank()),null)}catch{$('rst').close();return say('Nothing was cleared, because there is no room for the safety copy. Free some phone storage, then try again.')}
    if(acct&&!acct.on)acct.hold(null);
    for(const k of[DRAFT,MADE,SINCE,TIME,SKIP,'shinro-ride',...Object.keys(LS).filter(k=>k.startsWith('shinro-stickers'))])LS.removeItem(k);$('n-time').value=time();
    show();tell();$('rst').close();location.hash='#home';setTimeout(()=>say('Everything is cleared. To take it back, use Undo restore or reset under Reminders and backup.'),60);
  });
  $('b-undo').onclick=alone(async()=>{
    const b=js(BEFORE),other=b&&(b.owner??null)!==(acct?.owner??null);if(other&&acct?.on)return say('That copy is from before you logged in to this account. Log out first, then undo.');
    if(!b||!confirm('Go back to the data from before the last restore or reset ('+when(b.at)+')?\n\nIt has '+count(b.state)+'.'))return;
    try{swap(b.state,b.cover);if(other)acct.hold(b.owner??null);if(b.made)LS.setItem(MADE,b.made);show();say('Your earlier data is back.')}catch{say('That could not be undone. Nothing was changed.')}
  });
});
if(Capacitor.isNativePlatform()){
  // Dark status icons over the sky on Home; light ones over the opening and in dark mode elsewhere. The bar at the bottom is dark, and a sheet that covers it is not.
  const night=matchMedia('(prefers-color-scheme:dark)');let tab='intro';const dim=()=>root.dataset.theme?root.dataset.theme==='dark':night.matches;
  const bars=()=>{for(const[bar,dark]of[['StatusBar',tab==='intro'||tab!=='home'&&dim()],['NavigationBar',dim()||!document.querySelector('dialog[open]')]])SystemBars.setStyle({style:dark?'DARK':'LIGHT',bar}).catch(()=>{})};
  window.onShinroTab=v=>{tab=v;bars()};night.addEventListener('change',bars);bars();
  {const o=new MutationObserver(bars);for(const d of document.querySelectorAll('dialog'))o.observe(d,{attributes:true,attributeFilter:['open']})}
  App.addListener('backButton',()=>{const d=[...document.querySelectorAll('dialog[open]')].at(-1);if(d)window.shinroLeave?window.shinroLeave(d):d.close();else if(/^#profile-/.test(location.hash))location.hash='#profile';else if(location.hash&&location.hash!=='#home')location.hash='#home';else App.exitApp()});
  // Long-press shortcuts on the app icon: shinro://add/fuel and so on.
  const go=u=>{if(/^shinro:\/\/auth\//.test(u||'')){if(acct)acct.link(u);else window.shinroUrl=u;return}const k=/^shinro:\/\/add\/(odo|fuel|service)$/.exec(u||'')?.[1];if(k)window.shinroOpen?window.shinroOpen(k):window.shinroWant=k};
  App.getLaunchUrl().then(x=>go(x?.url)).catch(()=>{});App.addListener('appUrlOpen',x=>go(x.url));
  App.addListener('resume',()=>acct?.resume());App.addListener('resume',()=>{clear();health().then(()=>perm(false)).then(()=>dispatchEvent(new Event('focus')))});
}
