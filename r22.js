// 2.7: problems that would only show up later.
const{run,A,ago,fs}=require('./h.js');
process.env.MOTION='1';
const J=JSON.stringify,odo=(d,km)=>({type:'odo',date:ago(d),km,at:1});
run(8156,{logs:{a:odo(9,300),b:odo(2,660)},settings:{main:{currency:'₱',kmDay:null},profile:{bname:'Shinro'}}},async p=>{
 const msg=()=>p.innerText('#msg'),logs=async()=>Object.keys((await p.db()).logs).length;
 const names=()=>p.evaluate(()=>new Promise(k=>{const r=indexedDB.open('Disc');r.onsuccess=()=>{const q=r.result.transaction('FileStorage').objectStore('FileStorage').getAllKeys();q.onsuccess=()=>{r.result.close();k(q.result)}}}));
 await p.click('#fab');await p.click('#add [data-a=expense]');await p.fill('#f-cost','90');await p.setInputFiles('#f-add',__dirname+'/bike.webp');await p.waitForSelector('#f-files .fl');await p.save();await p.waitForTimeout(300);
 A.equal(await logs(),3);A.equal((await names()).filter(n=>/log-copy/.test(n)).length,2);p.ok('every save also goes to a second copy');
 // the live log becomes unreadable
 await p.evaluate(()=>{localStorage['shinro-v2']='{"items":{"oi';localStorage.removeItem('shinro-last')});await p.open();await p.waitForTimeout(300);
 A.equal(await logs(),3);A.match(await p.innerText('#n-store'),/second copy/);A.equal((await names()).filter(n=>/att\/.+/.test(n)).length,1);p.ok('an unreadable log comes back whole, with its photos');
 await p.open();A.equal(await p.isVisible('#n-store'),false);
 // the browser storage is lost completely
 await p.addInitScript(()=>{if(location.protocol==='http:'&&sessionStorage.bare&&!localStorage['shinro-v2'])localStorage.removeItem('shinro-v1')});
 await p.evaluate(()=>{sessionStorage.bare=1;localStorage.clear()});await p.open();await p.waitForTimeout(300);
 A.equal(await logs(),3);A.equal((await p.db()).settings.profile.bname,'Shinro');await p.open();await p.waitForTimeout(200);A.equal((await names()).filter(n=>/att\/.+/.test(n)).length,1);p.ok('lost app storage comes back from the second copy, photos too');
 // only the last seconds are lost
 const old=await p.evaluate(()=>[localStorage['shinro-v2'],localStorage['shinro-stamp']]);await p.click('#fab');await p.click('#add [data-a=odo]');await p.fill('#f-km','700');await p.save();await p.waitForTimeout(300);
 await p.evaluate(([v,s])=>{localStorage['shinro-v2']=v;localStorage['shinro-stamp']=s},old);await p.open();await p.waitForTimeout(300);A.equal(await logs(),4);p.ok('an entry the phone did not finish storing is recovered');
 // one digit too many
 await p.click('#fab');await p.click('#add [data-a=odo]');await p.fill('#f-km','7100');A.match(await p.err(),/6,400 km more than on .* save again/);await p.fill('#f-km','71000000');A.match(await p.err(),/six digits/);await p.fill('#f-km','7100');await p.save();A.equal(await logs(),5);await p.click('#undo');await p.waitForTimeout(100);A.equal(await logs(),4);p.ok('a very large step in the odometer is asked about once');
 // the moving bike rests behind an open sheet
 const mv=()=>p.evaluate(()=>window.bike3.state().moving);await p.tab('home');await p.evaluate(()=>document.getElementById('stage').scrollIntoView({block:'center'}));
 if(process.env.MOTION){await p.evaluate(()=>{document.getElementById('intro').click()});await p.waitForFunction(()=>window.bike3.state().moving);await p.click('#fab');await p.waitForFunction(()=>!window.bike3.state().moving);await p.click('#add [data-x]');await p.waitForFunction(()=>window.bike3.state().moving);p.ok('the bike rests behind an open sheet and starts again')}
 // years of use
 const n=6000,t=await p.evaluate(async n=>{const s=JSON.parse(localStorage['shinro-v2']);for(let i=0;i<n;i++){const d=new Date(Date.now()-864e5*(10+i/2));s.logs['x'+i]={type:i%3?'fuel':'service',date:d.toISOString().slice(0,10),km:null,litres:5,cost:300,items:i%3?undefined:['tires'],note:'A note about this one, as long as usual',provider:'Honda dealer',parts:'',files:[],at:i}}const t=JSON.stringify(s);localStorage['shinro-v2']=t;return t.length},n);
 await p.open();const ms=await p.evaluate(async()=>{const d=(await window.claude.use('db')).doc('logs/x1'),t=performance.now();await d.update({note:'again'});return performance.now()-t});console.log('     '+n+' extra entries, '+Math.round(t/1024)+' KB, one save takes '+Math.round(ms)+' ms');A(ms<2500);
 await p.waitForTimeout(500);await p.open();A.equal(await logs(),n+4);A.equal((await p.db()).logs.x1.note,'again');p.ok('years of entries still save and open');
},'ROUND 22');
