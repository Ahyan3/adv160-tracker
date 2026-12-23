// Panel photo: the fallback when no panel is found, fuel bars, and the refuel advice.
const{run,A,ago}=require('./h.js');
run(8154,{logs:{o:{type:'odo',date:ago(1),km:660,at:2}},settings:{main:{currency:'₱',kmDay:null},profile:{bname:'Shinro',bought:ago(20),fresh:true}}},async p=>{
 await p.setInputFiles('#p-pick','cover.sample.jpg');await p.waitForFunction(()=>/Could not find the panel/.test(document.getElementById('c-say').textContent),null,{timeout:60000});
 A(await p.locator('#c-hand').evaluate(d=>d.open));A(await p.isVisible('#c-read'));A.equal(await p.inputValue('#c-km'),'');p.ok('no panel: nothing is filled in, reading by hand opens');
 await p.fill('#c-bars','9');await p.click('#c-ok');A.match(await p.innerText('#c-err'),/0 to 8/);await p.fill('#c-bars','1');await p.click('#c-ok');await p.waitForTimeout(300);
 const l=Object.values((await p.db()).logs).find(x=>x.lights);A.equal(l.bars,1);A.equal(l.km,null);await p.tab('home');A.match(await p.innerText('#a-do'),/Refuel soon[^]*1 of 8 bars/);await p.tab('log');A.match(await p.innerText('#logs'),/fuel 1 of 8 bars/);p.ok('fuel bars are saved, shown and lead to refuel advice');
},'ROUND 20');
