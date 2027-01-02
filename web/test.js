// The website in a real browser: layout, saving, two tabs, offline, downloads, calendar, account, updates. Run after npm run build:web.
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),A=require('assert');
const ROOT=path.join(__dirname,'..'),SITE=ROOT+'/site',PORT=8190,CLOUD=8191,U='http://localhost:'+PORT+'/';
const TYPE={html:'text/html',js:'text/javascript',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',webp:'image/webp',woff2:'font/woff2',webmanifest:'application/manifest+json'};
const HEAD=JSON.parse(fs.readFileSync(ROOT+'/vercel.json')).headers[0].headers;let newer=false;
// Serves the site with the same security headers as the real one. The test account service is the only addition.
const serve=()=>{const s=http.createServer((q,r)=>{const p=decodeURIComponent(q.url.split('?')[0]),f=SITE+(p==='/'?'/index.html':p);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}
  for(const h of HEAD)r.setHeader(h.key,h.key.startsWith('Content-Sec')?h.value.replace('connect-src','connect-src http://localhost:'+CLOUD):h.value);
  r.setHeader('content-type',TYPE[f.split('.').pop()]||'application/octet-stream');r.end(newer&&p==='/sw.js'?fs.readFileSync(f,'utf8').replace(/app-/,'app-2'):fs.readFileSync(f))});const open=new Set();s.on('connection',c=>{open.add(c);c.on('close',()=>open.delete(c))});s.kill=()=>{for(const c of open)c.destroy();s.close()};return new Promise(k=>s.listen(PORT,()=>k(s)))};
const ok=n=>console.log('ok  ',n),day=n=>{const d=new Date(Date.now()+n*864e5),p=x=>String(x).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())};
(async()=>{let b,sv,M;const bad=[];try{
  sv=await serve();M=await(await import('../mock.mjs')).mock(CLOUD);M.auto=true;b=await chromium.launch();
  const ctx=async(w=1440,h=900,o={})=>{const c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'reduce',acceptDownloads:true,...o});c.setDefaultTimeout(8000);
    await c.addInitScript(u=>{window.shinroCloud={url:u,key:'k'}},'http://localhost:'+CLOUD);
    c.on('page',p=>{p.on('pageerror',e=>bad.push(e.message));p.on('console',m=>{if(/Content Security Policy|Refused to/.test(m.text()))bad.push(m.text())});p.on('dialog',d=>d.accept())});return c};
  const go=(p,h)=>p.evaluate(h=>{location.hash=h},'#'+h).then(()=>p.waitForTimeout(60)),msg=(p,re)=>p.waitForFunction(r=>new RegExp(r).test(document.querySelector('#msg').textContent),re.source),db=p=>p.evaluate(()=>JSON.parse(localStorage['shinro-v2']));
  const odo=async(p,km)=>{await p.click('#fab');await p.click('#add [data-a=odo]');await p.fill('#f-km',String(km));await p.click('#fs');await p.waitForTimeout(150);A(!await p.isVisible('#dlg'),await p.innerText('#ferr'))};

  for(const[w,h]of[[320,700],[390,844],[768,1024],[1000,700],[1440,900],[1920,1080]]){const c=await ctx(w,h),p=await c.newPage();await p.goto(U);await p.waitForFunction(()=>/\w/.test(document.querySelector('#odo').textContent));
    for(const v of['home','schedule','costs','log','profile','profile-account','profile-look','profile-gear','profile-riding','profile-phone','profile-booklet','profile-bikes','profile-about']){await go(p,v);const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);A(o<=0,`overflow ${o} at ${w} on ${v}`)}
    const n=await p.locator('nav').boundingBox();A(w>=1000?n.x===0&&n.width<300&&n.height>=h-1:n.y>h-120,'menu at '+w);await c.close()}
  ok('fits from 320 to 1920 px, with the menu at the side on wide screens');

  const c=await ctx(),p=await c.newPage();await p.goto(U);await p.waitForTimeout(400);A(await p.isVisible('#n-on'));await odo(p,1200);
  await p.click('#fab');await p.click('#add [data-a=service]');await p.fill('#f-km','1200');await p.check('#i-oil');await p.click('#f-more summary').catch(()=>{});await p.setInputFiles('#dlg .shot input:not([capture])',ROOT+'/cover.sample.jpg');await p.waitForTimeout(600);await p.click('#fs');await p.waitForTimeout(300);
  await p.reload();await p.waitForTimeout(400);A.equal(await p.textContent('#odo'),'1,200');ok('an entry with a photo is saved and still there after a reload');

  const q=await c.newPage();await q.goto(U);await q.waitForURL('**/tab.html',{timeout:5000});A(await p.isVisible('#odo'));await q.click('#a');await q.waitForTimeout(700);await p.waitForURL('**/tab.html');A.equal(await q.textContent('#odo'),'1,200');A.equal(await q.evaluate(()=>location.search),'');await p.close();ok('a second tab waits, and can take over');

  await go(q,'log');await q.click('#logs .fv');await q.waitForFunction(()=>document.querySelector('#v-in img')?.naturalWidth>0);await q.click('#v-x');
  await go(q,'home');await q.click('#fab');await q.click('#add [data-a=expense]');await q.fill('#f-cost','90');await q.setInputFiles('#dlg .shot input:not([capture])',{name:'receipt.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n%%EOF')});await q.waitForTimeout(300);await q.click('#fs');await q.waitForTimeout(200);await go(q,'log');
  const pop=c.waitForEvent('page');await q.locator('#logs .cd',{hasText:'₱90'}).locator('.fv').click();await q.click('#v-in [data-o]');await(await pop).close().catch(()=>{});await q.click('#v-x');ok('a photo shows, and a PDF opens in a new tab');
  const save=async sel=>{const d=q.waitForEvent('download');await q.click(sel);const f=await d;return{name:f.suggestedFilename(),buffer:fs.readFileSync(await f.path())}};
  await go(q,'profile-history');const pdf=await save('#hi-ok');A(/service-history.*\.pdf$/.test(pdf.name)&&pdf.buffer.subarray(0,5).toString()==='%PDF-');
  await go(q,'profile-phone');const zip=await save('#b-save');A(/^adv160-tracker-backup-.*\.zip$/.test(zip.name));await msg(q,/Backup made with/);
  const c2=await ctx(),r=await c2.newPage();await r.goto(U);await r.waitForTimeout(400);await go(r,'profile-phone');await r.setInputFiles('#file',{...zip,mimeType:'application/zip'});await msg(r,/Backup restored/);{const s=await db(r),f=Object.values(s.logs).flatMap(l=>l.files||[]);A.equal(Object.keys(s.logs).length,3);A.equal(f.length,2)}await c2.close();ok('the PDF and the backup download, and the backup restores in another browser');

  await q.fill('#n-time','07:30');const ics=(await save('#b-cal')).buffer.toString();A.match(ics,/^BEGIN:VCALENDAR\r\n/);A.match(ics,/UID:oil@adv160-tracker/);A.match(ics,/DTSTART:\d{8}T073000\r\n/);A.equal(ics.split('BEGIN:VEVENT').length,ics.split('END:VEVENT').length);for(const l of ics.split('\r\n'))A(Buffer.byteLength(l)<=75,l);
  A(!await q.isVisible('#b-test'));A(!/this phone/i.test(await q.innerText('body')));ok('due dates go to the calendar, and phone-only settings are not shown');

  await go(q,'home');await q.click('#fab');await q.setInputFiles('#p-pick',ROOT+'/cover.sample.jpg');await q.waitForSelector('#chk[open]');await q.waitForSelector('#c-busy',{state:'hidden',timeout:40000});await q.click('#c-x');ok('the panel reader runs under the site\'s security rules');
  await q.waitForFunction(()=>navigator.serviceWorker.controller||navigator.serviceWorker.ready);await q.reload();await q.waitForFunction(()=>!!navigator.serviceWorker.controller);sv.kill();
  await q.reload();await q.waitForTimeout(600);await go(q,'home');await odo(q,1300);await q.reload();await q.waitForTimeout(500);A.equal(await q.textContent('#odo'),'1,300');sv=await serve();ok('opens and saves with the server gone');

  newer=true;await q.evaluate(()=>navigator.serviceWorker.getRegistration().then(r=>r.update()));await q.waitForSelector('#u-new:not([hidden])');const nav=q.waitForEvent('load');await q.click('#u-go');await nav;await q.waitForTimeout(600);A(!await q.isVisible('#u-new'));A.equal(await q.textContent('#odo'),'1,300');ok('a new version is offered, and keeps the log');

  const acc=async(p,mail,pass,up)=>{await go(p,'profile-account');if(up)await p.click('[data-m=up]');await p.fill('#ac-m',mail);await p.fill('#ac-p',pass);if(up)await p.check('#ac-k');await p.click('#ac-go');await p.waitForFunction(()=>/saved online\. Last/.test(document.querySelector('#ac-s')?.textContent||''),null,{timeout:15000})};
  await acc(q,'web@example.com','goldrider1',true);await go(q,'home');A(!await q.isVisible('#n-on'));
  const c3=await ctx(390,844),s=await c3.newPage();await s.goto(U);await s.waitForTimeout(400);await acc(s,'web@example.com','goldrider1');A.equal(await s.textContent('#odo'),'1,300');ok('an account shows the same log in another browser');
  await s.click('[data-m=out]');await s.waitForSelector('#ac-m');M.auto=false;await s.click('[data-m=forgot]');await s.fill('#ac-m','web@example.com');await s.click('#ac-go');await s.waitForFunction(()=>/Check your email/.test(document.querySelector('#ac-t').textContent));
  const url=M.mail.at(-1).url;A(url.startsWith(U+'?auth=reset&code='),url);await s.goto(url);await s.waitForFunction(()=>/Choose a new password/.test(document.querySelector('#ac-t').textContent));A.equal(await s.evaluate(()=>location.search),'');await c3.close();ok('the reset link in an email opens the website');
  A.deepStrictEqual(bad,[]);console.log('WEBSITE OK')
}catch(e){console.log('WEBSITE FAILED',String(e.stack).slice(0,1200),bad.slice(0,4));process.exitCode=1}finally{await b?.close();sv?.kill();M?.srv.close();M?.srv.closeAllConnections?.()}})();
