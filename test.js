const{chromium}=require('playwright'),http=require('http'),fs=require('fs');
(async()=>{const sv=http.createServer((q,s)=>{const f=__dirname+'/www'+(q.url==='/'?'/index.html':q.url);if(!fs.existsSync(f)){s.writeHead(404);return s.end()}s.setHeader('content-type',f.endsWith('html')?'text/html':f.endsWith('js')?'text/javascript':'font/woff2');s.end(fs.readFileSync(f))}).listen(8123);
const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),p=await c.newPage(),er=[];p.on('pageerror',e=>er.push(e.message));require('./h.js').wrap(p);p.on('dialog',d=>d.accept());
await p.goto('http://localhost:8123/');await p.waitForTimeout(500);
const ago=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
await p.click('.acts [data-a=service]');await p.fill('#f-date',ago(40));await p.fill('#f-km','1000');await p.check('#i-oil');await p.click('#fs');
await p.click('header [data-a=odo]');await p.fill('#f-km','3000');await p.click('#fs');await p.waitForTimeout(200);
await p.reload();await p.waitForTimeout(500);console.log('after reload:',await p.innerText('#odo'),'|',await p.innerText('#nx'));
console.log(await p.evaluate(()=>{const f=(o)=>shinroPlan([o],'2026-12-22',new Date(2026,11,22,10)).map(x=>x.at.toString().slice(0,21)+' '+x.title);
return JSON.stringify([f({s:'ok',date:'2027-01-10',it:{name:'Oil'},text:'t'}),f({s:'over',date:'2026-12-01',it:{name:'Belt'},text:'t'}).slice(0,2),f({s:'none',it:{name:'x'}}).length],null,1)}));
await p.screenshot({path:'/tmp/a1.png'});await p.click('nav a[href="#schedule"]');
await p.setInputFiles('#file',{name:'b.json',mimeType:'application/json',buffer:Buffer.from('{"x":1}')});await p.waitForTimeout(200);console.log(await p.innerText('#msg'));
const st=JSON.parse(await p.evaluate(()=>localStorage['shinro-v2']));st.logs={z:{type:'odo',date:ago(1),km:4321}};
await p.setInputFiles('#file',{name:'b.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({app:'shinro',v:1,...st}))});await p.waitForTimeout(300);console.log(await p.innerText('#msg'),await p.textContent('#odo'));
await p.evaluate(()=>scrollTo(0,1e5));await p.waitForTimeout(100);await p.screenshot({path:'/tmp/a2.png'});
console.log('errors',er);await b.close();sv.close()})()
