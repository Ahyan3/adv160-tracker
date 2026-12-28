// Finds a newer version among the app's GitHub releases. Android itself checks the signature and asks before it installs.
const REPO='Ahyan3/adv160-tracker';export const FEED='https://api.github.com/repos/'+REPO+'/releases/latest',FROM='https://github.com/'+REPO+'/releases/download/';
const parts=v=>String(v).split('.').map(Number);
export const newer=(a,b)=>{const x=parts(a),y=parts(b);for(let i=0;i<3;i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0}return false};
// The release as the app needs it, or null when anything about it is not as expected.
export function read(r){
  const v=/^v(\d+(?:\.\d+){1,2})$/.exec(r?.tag_name||'')?.[1];if(!v||r.draft||r.prerelease)return null;
  const a=(r.assets||[]).find(a=>/\.apk$/.test(a?.name||'')&&a.state!=='starter'),sha=/^sha256:([0-9a-f]{64})$/.exec(a?.digest||'')?.[1];
  if(!a||!sha||!a.browser_download_url?.startsWith(FROM)||!(a.size>0&&a.size<1e8))return null;
  return{v,url:a.browser_download_url,sha,size:a.size,notes:String(r.body||'').split('\n').map(l=>/^\s*[-*]\s+(.+)/.exec(l)?.[1]).filter(Boolean).slice(0,8).map(l=>l.replace(/[*`]/g,'').slice(0,200))};
}
const KEY='shinro-update',DAY=864e5;
// app: the native part {version, get, install}. Quiet unless there is something to do, or the rider asked.
export async function updates({app,ls,on}){
  const $=i=>document.getElementById(i),say=t=>{$('up-s').textContent=t};
  const mine=(await app.version()).name;let found=null,ready=false,busy=false;
  const keep=o=>{try{ls.setItem(KEY,JSON.stringify({...kept(),...o}))}catch{}},kept=()=>{try{return JSON.parse(ls.getItem(KEY))||{}}catch{return{}}};
  $('r-up').hidden=false;$('m-up').textContent='Version '+mine;
  const banner=()=>{const k=kept();$('u-new').hidden=!found||(k.later===found.v&&Date.now()-k.at<3*DAY);if(found){$('u-t').textContent='Version '+found.v+' is ready.';$('m-up').textContent='Version '+mine+'. Version '+found.v+' is ready'}};
  const draw=()=>{
    $('up-t').textContent=found?'Update to version '+found.v:'App updates';$('up-ok').textContent=found?(ready?'Install':'Update'):'Check again';$('up-n').replaceChildren(...(found?.notes||[]).map(t=>Object.assign(document.createElement('li'),{textContent:t})));$('up-b').hidden=true;
    $('up-p').textContent=found?'You have version '+mine+'. The download is '+Math.round(found.size/1e6)+' MB. Your log stays on the phone. Android asks you to confirm before it installs.':'You have version '+mine+'.';$('up-x').textContent=found?'Later':'Close';
  };
  async function look(ask){
    if(!ask&&Date.now()-(kept().looked||0)<DAY/2&&!kept().found)return;
    try{
      const c=new AbortController(),t=setTimeout(()=>c.abort(),15000),r=await fetch(FEED,{signal:c.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'}).finally(()=>clearTimeout(t));
      if(!r.ok&&r.status!==404)throw r.status;const n=r.ok?read(await r.json()):null;if(n?.sha!==found?.sha)ready=false;found=n&&newer(n.v,mine)?n:null;keep({looked:Date.now(),found:!!found});banner();
      if(ask)say(found?'':'This is the newest version.');
    }catch{if(ask)say('Could not check. Connect to the internet, then try again.')}
    if(ask)draw();
  }
  async function go(){
    if(busy)return;busy=true;$('up-ok').disabled=true;
    try{
      if(!found){say('Checking');await look(true);return}
      if(!ready){say('Downloading');$('up-b').hidden=false;$('up-b').value=0;await app.get({url:found.url,sha:found.sha,size:found.size},n=>{$('up-b').value=n/found.size;say('Downloading, '+Math.min(100,Math.round(n/found.size*100))+'%')});ready=true}
      $('up-b').hidden=true;$('up-ok').textContent='Install';say('Tap Install on the next screen.');const r=await app.install();
      if(r?.need)say('Turn on "Allow from this source" for ADV160 Tracker, come back here, then tap Install.');
    }catch(e){$('up-b').hidden=true;ready=false;say(/space/i.test(e?.message||'')?'Not enough storage. Free some space, then try again.':/match/i.test(e?.message||'')?'The download was damaged, so it was deleted. Try again.':'The download stopped. Check your connection, then try again.')}
    finally{busy=false;$('up-ok').disabled=false}
  }
  const show=()=>{say('');draw();if(!$('up').open)$('up').showModal()};
  $('u-go').onclick=show;$('up-ok').onclick=go;$('up-x').onclick=()=>{if(found){keep({later:found.v,at:Date.now()});banner()}$('up').close()};
  $('r-up').querySelector('a').onclick=e=>{e.preventDefault();show();if(!found){say('Checking');look(true)}};
  on(()=>look(false));look(false);
}
