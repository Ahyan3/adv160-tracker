// The optional account: sign up, log in, reset, log out, delete, and the wiring that runs sync.js.
import {createClient} from '@supabase/supabase-js';
import cloud from './cloud.json';
import {createSync,COVER,COLLS} from './sync.js';
import {icon} from './icons-ui.js';
import {BACK as SITE} from './web/web.js';
const OWNER='shinro-owner',BACK=WEB?SITE():'shinro://auth/',PAGE=200;
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const friendly=e=>{const c=e?.code||'',m=e?.message||'';
  if(e?.name==='AuthRetryableFetchError'||/fetch|network|load failed/i.test(m)||navigator.onLine===false)return'No connection. Check your internet, then try again.';
  return{invalid_credentials:'That email and password do not match.',email_not_confirmed:'Open the link in the email we sent you first, then log in.',user_already_exists:'That email already has an account. Log in instead.',email_exists:'That email already has an account. Log in instead.',weak_password:'Use a longer password, with letters and numbers.',same_password:'Use a password you have not used before.',over_email_send_rate_limit:'Too many emails were sent. Wait an hour, then try again.',over_request_rate_limit:'Too many tries. Wait a few minutes, then try again.',email_address_not_authorized:'The app cannot send email to that address, so its password cannot be reset. If a phone is still logged in, open Account there and tap Change password.',email_address_invalid:'Check the email address.',validation_failed:'Check the email address.',signup_disabled:'New accounts are turned off right now.'}[c]||'That did not work. Try again in a moment.'};
export function account({store,ls,tell,say,wipe,keep,cover,setCover,files}){
  const C=location.protocol==='http:'&&window.shinroCloud||cloud;
  const db=createClient(C.url,C.key,{auth:{flowType:'pkce',detectSessionInUrl:false,storageKey:'shinro-auth',storage:ls}}),box=()=>db.storage.from('files');
  const ok=r=>{if(r.error)throw r.error;return r.data},gone=e=>+(e?.statusCode||e?.status)===404||/not.?found/i.test(e?.message||'');
  let me=null,mode='in',mail='',state='',hush=false,timer=0;
  const sync=createSync({ls,files,
    read(){const o={};for(const c of COLLS)for(const[i,d]of Object.entries(store.state[c]||{}))o[c+'/'+i]=d;delete o[COVER];const u=cover();if(u)o[COVER]={url:u};return o},
    apply(o){const n={...store.state};for(const c of COLLS)n[c]={...n[c]};let pic;
      for(const[k,d]of Object.entries(o)){if(k===COVER){pic=d?.url||null;continue}const i=k.indexOf('/'),c=k.slice(0,i),id=k.slice(i+1);if(d)n[c][id]=d;else delete n[c][id]}
      store.commit(n);if(pic!==undefined)setCover(pic);hush=true;try{tell()}finally{hush=false}},
    api:{page:PAGE,
      pull:async cur=>ok(await db.from('docs').select('coll,id,data,deleted,changed,rev').gt('rev',cur).order('rev').limit(PAGE).retry(false)),
      push:async rows=>{ok(await db.from('docs').upsert(rows,{onConflict:'user_id,coll,id'}))},
      upload:async(p,f)=>{const{error:e}=await box().upload(me.id+'/'+p,f,{contentType:f.type});if(e&&!(+(e.statusCode||e.status)===409||/exists/i.test(e.message)))throw e},
      download:async p=>{const r=await box().download(me.id+'/'+p);if(r.error){if(gone(r.error)||+(r.error.originalError?.status)===400)return null;throw r.error}return r.data},
      erase:async l=>{ok(await box().remove(l.map(p=>me.id+'/'+p)))}}});
  if(store.lost)sync.relink();
  async function run(loud){
    if(!me||sync.user!==me.id)return;clearTimeout(timer);state='Saving online';line();
    try{const r=await sync.run();state='';if(loud||r?.odd||r?.lost?.length)say(r?.odd?'Synced, but '+r.odd+' damaged records online were left out.':r?.lost?.length?'Synced, but '+r.lost.length+' photos are missing from this phone, so they are not online.':'Everything is saved online.')}
    catch(e){state=/changed/.test(e?.message)?'':friendly(e).startsWith('No conn')?'Waiting for internet':'Could not save online. It will try again.';if(loud&&state)say(friendly(e))}
    line();
  }
  const soon=(ms=2500)=>{if(me){clearTimeout(timer);timer=setTimeout(run,ms)}};
  const status=()=>{const n=sync.waiting;return state||(n?n+(n===1?' change is':' changes are')+' waiting to be saved online.':sync.at?'Everything is saved online. Last checked '+new Date(sync.at).toLocaleString('en',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})+'.':'Not saved online yet.')};
  function line(){window.onShinroAccount?.();$('m-account').textContent=me?me.email:ls.getItem(OWNER)?'You are logged out. New entries are only on this phone.':'Save your log online and use it on another phone';if($('ac-s'))$('ac-s').textContent=me?status():''}
  const field=(id,l,type,auto,v='')=>`<label>${l}<input id="${id}" type="${type}" autocomplete="${auto}" value="${esc(v)}"${type==='email'?' inputmode="email" autocapitalize="none" spellcheck="false"':''}></label>`,eye='<label class="c"><input type="checkbox" id="ac-eye">Show password</label>';
  function paint(m=mode,note=''){if(me)mail=me.email;
    mode=me&&m!=='new'?'me':m==='me'?'in':m;const T={in:'Log in',up:'Create your account',forgot:'Reset your password',sent:'Check your email',new:'Choose a new password',me:'Your account'}[mode];
    $('ac-t').textContent=T;
    const go=t=>`<p id="ac-e" role="alert">${esc(note)}</p><button class="go" type="submit" id="ac-go">${t}</button>`,link=(m,t)=>`<button class="t" type="button" data-m="${m}">${t}</button>`;
    $('ac').innerHTML={
      in:()=>field('ac-m','Email','email','email',mail)+field('ac-p','Password','password','current-password')+eye+go('Log in')+link('forgot','Forgot password')+link('up','Create an account')+(WEB?'<p class="sub">On a shared computer, log out when you finish and clear this site in the browser settings. Your log stays in the browser until you do.</p>':''),
      up:()=>'<p class="sub">Your log, photos and settings are saved online, so a lost or new phone does not lose them. The app still works without internet.</p>'+field('ac-m','Email','email','email',mail)+field('ac-p','Password, 8 or more characters','password','new-password')+eye+'<p class="sub"><b>Write your password down or save it in your phone.</b> It cannot be recovered by email yet, so without it nobody can open your online copy.</p><label class="c"><input type="checkbox" id="ac-k">I have saved my password</label>'+go('Create account')+link('in','I already have an account')+'<details class="mix"><summary>Who can see it</summary><p class="sub">Saved online: your email, your log, and the photos and numbers you add, such as the plate. Other riders cannot open it. The person who runs this app can reach the server it is kept on, which is run by Supabase. Do not save anything you would not want them to see.</p><p class="sub">You can delete the account and everything online at any time, under Profile, Account.</p></details>',
      forgot:()=>field('ac-m','Email','email','email',mail)+'<p class="sub">This works only for addresses the app can send email to. If a phone is still logged in, open Account there and tap Change password.</p>'+go('Send the reset email')+link('in','Back to log in'),
      sent:()=>`<p>We sent an email to <b>${esc(mail)}</b>. Open its link on this phone. If the app does not open by itself, come back here and log in.</p><p id="ac-e" role="alert">${esc(note)}</p>${link('in','Log in')}`,
      new:()=>field('ac-p','New password, 8 or more characters','password','new-password')+eye+go('Save password'),
      me:()=>`<div class="card"><b class="n" style="font-size:20px;overflow-wrap:anywhere">${esc(me.email)}</b><p id="ac-s" class="sub" role="status"></p><p id="ac-e" role="alert">${esc(note)}</p></div><div class="acts"><button type="button" data-m="now">Sync now</button><button class="q" type="button" data-m="new">Change password</button><button class="q" type="button" data-m="out">Log out</button></div><p class="sub">Only this account can open what it saves online. Deleting the account removes everything online. The log on this phone stays.</p><button class="t del" type="button" data-m="kill">Delete account</button>`}[mode]();
    line();
  }
  async function enter(u){ // a phone that holds another account's log is never mixed into this one
    const had=ls.getItem(OWNER);
    if(had&&had!==u.id&&sync.user!==u.id){
      if(!confirm('This phone still has the log of another account.\n\nReplace it with the log of '+u.email+'? You can take this back with Undo restore or reset, after logging out.')){await db.auth.signOut({scope:'local'});me=null;return paint('in','You are logged out. Nothing was changed.')}
      wipe();sync.unlink();
    }else if(sync.user!==u.id)keep(); // a copy of this phone's log from before the account joined in
    ls.setItem(OWNER,u.id);me=u;sync.link(u.id);paint('me');await run(true);
  }
  const join=async u=>{try{await enter(u)}catch(e){await db.auth.signOut({scope:'local'}).catch(()=>{});me=null;throw{user:'This phone has no room for a safety copy of your log. Free some storage, then log in again. Nothing was changed.'}}};
  const busy=async(b,f)=>{if(b.disabled)return;b.disabled=true;$('ac-e').textContent='';try{await f()}catch(e){if($('ac-e'))$('ac-e').textContent=e?.user||friendly(e);window.buzz?.('no')}finally{b.disabled=false}};
  const pass=()=>{const p=$('ac-p').value;if(p.length<8)throw{user:'Use at least 8 characters.'};return p},email=()=>{mail=$('ac-m').value.trim();if(!/^\S+@\S+\.\S+$/.test(mail))throw{user:'Enter your email address.'};return mail};
  $('ac').onsubmit=e=>{e.preventDefault();busy($('ac-go'),async()=>{
    if(mode==='in'){const m=email(),p=$('ac-p').value;if(!p)throw{user:'Enter your password.'};await join(ok(await db.auth.signInWithPassword({email:m,password:p})).user)}
    else if(mode==='up'){const m=email(),p=pass();if(!$('ac-k').checked)throw{user:'Tick that you have saved your password.'};const d=ok(await db.auth.signUp({email:m,password:p,options:{emailRedirectTo:BACK+'confirm'}}));
      if(d.session)await join(d.user);else if(d.user&&!d.user.identities?.length)throw{user:'That email already has an account. Log in instead.'};else paint('sent')}
    else if(mode==='forgot'){const m=email();ok(await db.auth.resetPasswordForEmail(m,{redirectTo:BACK+'reset'}));paint('sent')}
    else if(mode==='new'){ok(await db.auth.updateUser({password:pass()}));const o=await db.auth.signOut({scope:'others'}).catch(e=>({error:e}));paint('me');say(o?.error?'Password changed.':'Password changed. Other phones have to log in again.')}
  })};
  $('ac').onchange=e=>{if(e.target.id==='ac-eye')$('ac-p').type=e.target.checked?'text':'password'};
  $('ac').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=b.dataset.m;
    if(m==='now')return run(true);
    if(m==='out')return busy(b,async()=>{await run();const n=sync.waiting;if(!confirm(n?n+(n===1?' change is':' changes are')+' not saved online yet. Log out anyway? They stay on this phone.':'Log out? Your log stays on this phone, and new entries will not be saved online.'))return;await db.auth.signOut({scope:'local'});me=null;state='';paint('in');say('You are logged out.')});
    if(m==='kill')return busy(b,async()=>{
      if(!confirm('Delete your account and everything saved online?\n\nThis cannot be undone. The log on this phone stays.'))return;
      for(;;){const l=ok(await box().list(me.id+'/att',{limit:100}));if(!l.length)break;const x=ok(await box().remove(l.map(f=>me.id+'/att/'+f.name)));if(!x.length)throw Error('stuck')}
      ok(await db.rpc('delete_account'));await db.auth.signOut({scope:'local'}).catch(()=>{});me=null;state='';sync.unlink();ls.removeItem(OWNER);paint('up');say('Your account is deleted.')});
    paint(m);$('ac-m')?.focus()};
  db.auth.onAuthStateChange((ev,s)=>{if(ev==='SIGNED_OUT'&&me)setTimeout(()=>{if(!me)return;me=null;state='';paint('in','You were logged out. Log in again to keep saving online.');say('You were logged out of your account. New entries stay on this phone until you log in again.')},0)});
  addEventListener('online',()=>soon(500));
  paint();
  // Opened without internet, the login cannot be renewed yet, but the rider is still logged in.
  const back=u=>{if(u&&!me&&sync.user===u.id){me=u;paint();soon(800)}};
  try{back(JSON.parse(ls.getItem('shinro-auth'))?.user)}catch{}
  db.auth.getSession().then(({data})=>back(data?.session?.user)).catch(()=>{});
  return{get on(){return!!me},get owner(){return ls.getItem(OWNER)},
    // Going back to a copy that belongs to another account, or to none, cuts the tie with this one.
    hold(id){sync.unlink();if(id)ls.setItem(OWNER,id);else ls.removeItem(OWNER)},
    changed(){void sync.waiting;if(!hush){soon();line()}},resume:()=>soon(500),
    // The link in an email opens the app here.
    async link(url){const m=/^shinro:\/\/auth\/(confirm|reset)\/?[?#](.*)$/.exec(url||'');if(!m)return false;const code=new URLSearchParams(m[2]).get('code');if(code&&ls.getItem('shinro-link')===code)return true;if(code)ls.setItem('shinro-link',code);location.hash='#profile-account';
      if(!code){paint('in','That link has expired or was already used. Try logging in, or ask for a new one.');return true}
      const r=await db.auth.exchangeCodeForSession(code);if(r.error){paint('in',/verifier/i.test(r.error.message)?'Your email is confirmed. Log in to continue.':'That link has expired or was already used. Try logging in, or ask for a new one.');return true}
      await join(r.data.user);if(m[1]==='reset'&&me)paint('new');return true}};
}
