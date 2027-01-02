// What the website does differently from the phone app. Only the website build (WEB=1) uses this file.
import {atTime,iso} from '../remind.js';
const $=i=>document.getElementById(i);
// Hands a file to the browser's own download.
export function download(parts,name,type){
  const a=document.createElement('a'),u=URL.createObjectURL(new Blob(parts,{type}));
  a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);
}
// Two open tabs would save over each other, so only one works at a time. The newer one shows tab.html, which offers to take over.
export function single(){
  if(!navigator.locks)return;
  const q=new URLSearchParams(location.search),take=q.has('here')||q.has('auth');
  if(q.has('here'))history.replaceState(null,'',location.pathname+location.hash);
  // A page that is being reloaded needs a moment to let go.
  navigator.locks.request('shinro-tab',take?{steal:true}:{signal:AbortSignal.timeout(1500)},()=>new Promise(()=>{})).catch(()=>location.replace('tab.html'));
}
// Email links come back as ?auth=confirm or ?auth=reset. They get the form that the app's own links have.
export const BACK=()=>location.origin+location.pathname+'?auth=';
export function emailLink(){
  const q=new URLSearchParams(location.search),k=q.get('auth');if(!k)return null;
  history.replaceState(null,'',location.pathname+location.hash);return'shinro://auth/'+k+'?'+(q.get('code')?'code='+encodeURIComponent(q.get('code')):'error=1');
}
const T=s=>String(s).replace(/[\\;,]/g,'\\$&').replace(/\r?\n/g,'\\n');
// Calendar lines hold at most 75 bytes; longer ones continue after a space.
const fold=l=>{const o=[];let c='',n=0;for(const ch of l){const b=new TextEncoder().encode(ch).length;if(n+b>73){o.push(c);c=' ';n=1}c+=ch;n+=b}o.push(c);return o.join('\r\n')};
// One event for each due date, with a reminder a week before, a day before and at the time. The same item keeps its uid, so adding again updates it.
export function calendar(ds,time,now=new Date(),say=s=>s){
  const t=iso(now),L=ds.filter(d=>d.s!=='none'&&d.date&&d.date>=t),stamp=now.toISOString().replace(/[-:]|\.\d+/g,'');
  const at=d=>{const x=atTime(d.date,0,time);return iso(x).replace(/-/g,'')+'T'+String(x.getHours()).padStart(2,'0')+String(x.getMinutes()).padStart(2,'0')+'00'};
  const alarm=(w,x)=>['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+T(x),'TRIGGER:'+w,'END:VALARM'];
  return{n:L.length,text:['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ADV160 Tracker//EN',...L.flatMap(d=>{const name=say(d.it.name+' due today');
    return['BEGIN:VEVENT','UID:'+String(d.it.id).replace(/[^\w-]/g,'-')+'@adv160-tracker','DTSTAMP:'+stamp,'DTSTART:'+at(d),'DURATION:PT15M','SUMMARY:'+T(name),'DESCRIPTION:'+T(say(d.text)+(d.guess?' '+say('The date is estimated from your usual riding.'):'')),'TRANSP:TRANSPARENT',...alarm('-P7D',name),...alarm('-P1D',name),...alarm('PT0S',name),'END:VEVENT']}),'END:VCALENDAR',''].map(fold).join('\r\n')};
}
// The offline copy. A new version waits until the rider taps Reload, so nothing changes in the middle of an entry.
function offline(){
  if(!('serviceWorker'in navigator))return;const had=!!navigator.serviceWorker.controller;let asked=false;
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{
    const ready=()=>{if(!r.waiting||!had)return;$('u-t').textContent='A new version is ready.';$('u-new').hidden=false;$('u-go').onclick=()=>{asked=true;r.waiting?.postMessage('go')}};
    ready();r.addEventListener('updatefound',()=>{const w=r.installing;w?.addEventListener('statechange',()=>{if(w.state==='installed')ready()})});
    let last=Date.now();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-last>36e5){last=Date.now();r.update().catch(()=>{})}});
  }).catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(asked)location.reload()});
}
const LATER='shinro-web-later';
// on(): is an account logged in. dates(): makes the calendar.
export function start({ls,say,on,dates,onSave}){
  const hint=()=>{$('n-on').hidden=on()||!!ls.getItem(LATER)};
  $('b-on').onclick=()=>{location.hash='#profile-account'};$('b-no').onclick=()=>{try{ls.setItem(LATER,'1')}catch{}hint()};
  window.onShinroAccount=hint;hint();
  $('b-cal').onclick=()=>{const c=dates();if(!c.n)return say('No item has a coming due date yet. Log a service first.');
    download([c.text],'adv160-tracker.ics','text/calendar');say('Calendar file made with '+c.n+(c.n===1?' date':' dates')+'. Open it to add them to your calendar.')};
  // Asks the browser not to clear the log when space runs low. Once there is something to keep.
  let kept=false;onSave(()=>{if(!kept){kept=true;navigator.storage?.persist?.().catch(()=>{})}});
  let ask=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;$('r-in').hidden=false});
  $('r-in').querySelector('a').onclick=e=>{e.preventDefault();ask?.prompt();ask=null;$('r-in').hidden=true};
  offline();
}
