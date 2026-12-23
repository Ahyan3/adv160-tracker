// Final checks: a big log, no overflow, keyboard labels, no network use.
const{run,A,ago}=require('./h.js');const logs={};for(let i=0;i<1500;i++)logs['f'+i]={type:i%5?'fuel':'service',date:ago(1500-i),km:660+i*20,litres:i%5?.45:undefined,cost:27+i%9,full:true,items:i%5?undefined:['tires'],note:'',at:i};
run(8136,{logs},async p=>{
 const net=[];p.on('request',r=>/^https?:/.test(r.url())&&!r.url().includes('localhost')&&net.push(r.url()));
 let t=Date.now();await p.open();t=Date.now()-t-400;A(t<4000,'slow start '+t);p.ok('1,500 entries open in '+t+' ms');
 t=Date.now();await p.click('header [data-a=odo]');await p.fill('#f-km','31000');await p.click('#fs');await p.waitForFunction(()=>document.getElementById('odo').textContent==='31,000');A(Date.now()-t<4000);p.ok('saving takes '+(Date.now()-t)+' ms');
 for(const k of['fuel','service','repair','expense']){await p.click(`.acts [data-a=${k}]`);const no=await p.evaluate(()=>[...document.querySelectorAll('#ff input,#ff select')].filter(e=>!e.labels?.length).length);A.equal(no,0);A(await p.evaluate(()=>{const d=document.getElementById('dlg');return d.scrollWidth<=d.clientWidth}));await p.click('#fx')}
 await p.setViewportSize({width:320,height:640});await p.tab('log');await p.click('.acts [data-a=journal]');A(await p.evaluate(()=>{const d=document.getElementById('dlg');return d.scrollWidth<=d.clientWidth}));await p.click('#fx');p.ok('forms labelled, none wider than a small screen');
 await p.context().setOffline(true);await p.tab('home');await p.click('.acts [data-a=expense]');await p.fill('#f-cost','5');await p.save();A.deepEqual(net,[]);p.ok('works offline, no outside requests');await p.context().setOffline(false);await p.fit();
},'ROUND 8');
