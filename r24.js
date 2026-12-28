// 3.0: a wrong odometer can be corrected from the error itself, in the form, the weekly check and the photo check.
const{run,A,ago}=require('./h.js');
run(8160,{logs:{g:{type:'odo',date:ago(9),km:600,at:1},t:{type:'odo',date:ago(6),km:7940,trip:{kind:'a',val:780},paired:true,at:2},w:{type:'odo',date:ago(5),km:7940,at:3},q:{type:'service',date:ago(5),km:7940,items:['tires'],note:'Weekly check',files:[],at:4}}},async p=>{
 const logs=async()=>(await p.db()).logs,odo=()=>p.innerText('#odo');
 await p.click('header [data-a=odo]');await p.fill('#f-km','788.1');A.match(await p.err(),/already reads 7,940 km\. Which number is wrong\?.*decimal/);
 if(process.env.SHOT)await p.screenshot({path:process.env.SHOT});
 A.match(await p.innerText('#f-fix'),/7,940 km was wrong\s+Remove it and save 788.1 km/);await p.fill('#f-km','794');A(!await p.isVisible('#f-fix'));await p.err();await p.click('#f-fix button');await p.waitForTimeout(200);
 A(!await p.isVisible('#dlg'));A.equal(await odo(),'794');A.match(await p.innerText('#msg'),/Corrected\. The odometer is now 794 km/);let l=await logs();A(!l.w);A.equal(l.t.km,null);A.equal(l.t.trip.val,780);A.equal(l.q.km,null);A.equal(l.g.km,600);p.ok('the wrong reading goes, what else was saved with it stays');
 await p.click('#undo');await p.waitForTimeout(150);l=await logs();A.equal(l.w.km,7940);A.equal(l.t.km,7940);A.equal(l.q.km,7940);A.equal(Object.keys(l).length,4);p.ok('undo brings every reading back');
 await p.click('header [data-a=odo]');await p.click('#f-bad');await p.waitForTimeout(100);A.equal(await p.inputValue('#f-km'),'7940');await p.click('#fx');p.ok('the last reading can be opened from the odometer form');
 // A priced service with a wrong number is opened, never changed by itself.
 await p.evaluate(()=>{const s=JSON.parse(localStorage['shinro-v2']);s.logs.s={type:'service',date:s.logs.w.date,km:7900,items:['oil'],cost:500,note:'',files:[],at:9};localStorage['shinro-v2']=JSON.stringify(s)});await p.open();
 await p.click('header [data-a=odo]');await p.fill('#f-km','800');await p.err();A.match(await p.innerText('#f-fix'),/Fix the service of/);A(!/Remove it/.test(await p.innerText('#f-fix')));await p.click('#f-fix button');await p.waitForTimeout(100);A.equal(await p.inputValue('#f-km'),'7900');await p.fill('#f-km','780');await p.err();await p.click('#f-fix button');await p.waitForTimeout(200);l=await logs();A.equal(l.s.km,780);A.equal(l.t.km,null);p.ok('a real service is opened for correction');
 // Weekly check, then the same day.
 await p.click('header [data-a=odo]');await p.fill('#f-km','890');await p.err();await p.click('#f-fix button');await p.waitForTimeout(200);
 await p.click('#k-b');await p.fill('#w-km','801');await p.click('#w-ok');A.match(await p.innerText('#w-err'),/already reads 890/);await p.click('#w-fix button');await p.waitForTimeout(250);A.equal(await odo(),'801');
 await p.click('header [data-a=odo]');await p.fill('#f-km','798');A.match(await p.err(),/already reads 801/);await p.click('#f-fix button');await p.waitForTimeout(200);A.equal(await odo(),'798');A.equal(Object.values(await logs()).filter(x=>x.looks).length,1);p.ok('weekly check, and a second reading on the same day');
 await p.click('header [data-a=odo]');await p.fill('#f-km','812.4');A.match(await p.err(),/has a decimal/);await p.save();A.equal(await odo(),'812');p.ok('a decimal is asked about once');
},'ROUND 24');
