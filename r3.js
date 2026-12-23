const{run,A,ago}=require('./h.js');
run(8131,{logs:{o:{type:'odo',date:ago(1),km:660,at:1}}},async p=>{
 await p.tab('schedule');A.match(await p.innerText('#n-st'),/Alerts are off/);p.ok('status shows alerts are off');
 await p.addInitScript(()=>Object.defineProperty(Notification,'permission',{get:()=>'granted'}));await p.open();await p.tab('schedule');const t=await p.innerText('#n-st');A.match(t,/Alerts are on\. Next: .* around 9 AM, Engine oil is due soon/);p.ok(t);await p.screenshot({path:'/tmp/r3.png',fullPage:true});
 await p.fit();
},'ROUND 3');
