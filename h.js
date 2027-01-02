// Shared helpers for the 1.2 screen tests.
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),A=require('assert');
exports.A=A;exports.fs=fs;const pad=n=>String(n).padStart(2,'0');
exports.ago=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
// Reaches the 1.3 screens the way a rider does: Add first, then the kind; hidden fields under More details.
exports.wrap=p=>{
 const o={};for(const k of['click','fill','check','uncheck','setChecked','selectOption','setInputFiles','isChecked','inputValue'])o[k]=p[k].bind(p);
 const has=s=>p.locator(s).count();
 const show=async s=>{await p.evaluate(q=>{try{const v=document.querySelector(q)?.closest('main section[hidden]')?.id.slice(2);if(['account','bikes','history','look','stickers','gear','riding','phone','language','about'].includes(v))location.hash='#profile-'+v}catch{}},s);await p.waitForTimeout(20);if(/^#[fi]-|has\(#f-/.test(s)&&await has('#f-more:not([open])')&&await p.locator('#f-more').locator(s).count())await p.click('#f-more summary')};
 p.click=async(s,x)=>{const m=/^\.acts \[data-a=(fuel|service|repair|expense|journal)\]$/.exec(s);
  if((s==='#fab'||m)&&!await p.locator('dialog[open]').count()&&await has('#fab[hidden]')){await p.evaluate(()=>{location.hash='#home'});await p.waitForTimeout(40)}
  if(m&&await has('#fab')){await o.click('#fab');return o.click(`#add [data-a=${m[1]}]`,x)}
  if(s==='[data-a=profile]')s='#v-profile '+s;await show(s);return o.click(s,x)};
 for(const k of['fill','check','uncheck','setChecked','selectOption','setInputFiles'])p[k]=async(s,...a)=>{await show(s);return o[k](s,...a)};
 p.all4=async()=>{if(!await p.locator('dialog[open]').count()&&await p.locator('#more').isVisible().catch(()=>false)&&/^Show all/.test(await p.innerText('#more')))await o.click('#more')};
 p.del=async l=>{await l.locator('[data-a=edit]').click();await o.click('#ff [data-a=del]')};
};
exports.run=async(port,seed,fn,name)=>{let b,sv;const er=[];try{
 sv=http.createServer((q,s)=>{const f=__dirname+'/'+(process.env.DIST||'www')+(q.url==='/'?'/index.html':q.url);if(!fs.existsSync(f)){s.writeHead(404);return s.end()}s.setHeader('content-type',f.endsWith('html')?'text/html':f.endsWith('js')?'text/javascript':'application/octet-stream');s.end(fs.readFileSync(f))}).listen(port);
 b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true,reducedMotion:process.env.MOTION?'no-preference':'reduce',deviceScaleFactor:+process.env.DSF||1}),p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>er.push(e.message));p.er=er;p.dlg=[];exports.wrap(p);p.on('dialog',d=>{p.dlg.push(d.message());d.accept()});
 const U='http://localhost:'+port+'/';
 await p.addInitScript(v=>{if(location.protocol==='http:'&&!localStorage['shinro-v1']&&!localStorage['shinro-v2'])localStorage['shinro-v1']=JSON.stringify(v)},{items:JSON.parse(fs.readFileSync(__dirname+'/seed.json')),logs:{},settings:{main:{currency:'₱',kmDay:null}},...seed,lang:undefined});
 if(seed?.lang){await p.addInitScript(l=>{if(location.protocol==='http:'&&!localStorage['shinro-lang'])localStorage['shinro-lang']=l},seed.lang)}
 p.open=async()=>{await p.goto('about:blank');await p.goto(U);await p.waitForTimeout(400);await p.all4()};
 p.tab=async h=>{await p.click(`nav a[href="#${h}"]`);await p.waitForTimeout(40);await p.all4()};p.save=async()=>{await p.click('#fs');await p.waitForTimeout(150);A(!await p.isVisible('#dlg'),'form error: '+await p.innerText('#ferr').catch(()=>''));await p.all4()};
 p.err=async()=>{await p.click('#fs');await p.waitForTimeout(80);return p.innerText('#ferr')};
 p.db=()=>p.evaluate(()=>JSON.parse(localStorage['shinro-v2']));
 p.ok=n=>console.log('ok  ',n);p.fit=async()=>{for(const w of[320,390])for(const h of['home','log','costs','schedule','profile','profile-account','profile-look','profile-stickers','profile-gear','profile-riding','profile-phone','profile-language','profile-about','profile-bikes','profile-history']){await p.setViewportSize({width:w,height:800});if(h[7]){await p.evaluate(x=>{location.hash=x},'#'+h);await p.waitForTimeout(40)}else await p.tab(h);const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);A(o<=0,'overflow '+w+h+o)}await p.setViewportSize({width:390,height:844})};
 await p.open();await fn(p);A.deepStrictEqual(er,[]);console.log(name+' OK')}catch(e){console.log(name+' FAILED',String(e.stack).slice(0,900));process.exitCode=1}finally{await b?.close();sv?.close()}};
