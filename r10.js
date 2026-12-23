// The opening animation: plays once, ends by itself, can be skipped, replayed, and never blocks the app.
process.env.MOTION='1';const{run,A,ago,fs}=require('./h.js');
run(8138,{logs:{o:{type:'odo',date:ago(8),km:660,at:2}}},async p=>{
 const on=()=>p.isVisible('#intro'),dir=process.env.SHOTDIR;
 // Freeze the clock at set moments for a true picture of each step.
 await p.goto('about:blank');await p.goto('http://localhost:8138/');await p.waitForSelector('#intro.go',{state:'attached'});
 if(dir){await p.evaluate(()=>document.getAnimations().forEach(a=>a.pause()));let i=0;for(let t=0;t<=2150;t+=33){await p.evaluate(t=>document.getAnimations().forEach(a=>{if(a.effect.target.closest('#intro')&&a.animationName!=='bail')a.currentTime=Math.min(t,a.effect.getComputedTiming().endTime-.01)}),t);await p.screenshot({path:`${dir}/f${String(i++).padStart(3,'0')}.png`})}await p.evaluate(()=>document.getAnimations().forEach(a=>a.play()))}
 const t=Date.now();await p.waitForFunction(()=>document.getElementById('intro').hidden,null,{timeout:4000});A(Date.now()-t<3000);A(await p.evaluate(()=>document.getElementById('map').classList.contains('lit')));p.ok('plays, ends by itself, then the headlight comes on');
 await p.goto('about:blank');await p.goto('http://localhost:8138/');A(await on());await p.mouse.click(200,300);await p.waitForTimeout(60);A.equal(await on(),false);A.equal(await p.innerText('#odo'),'660');p.ok('one tap skips it');
 await p.click('nav a[href="#profile"]');await p.click('#logo');A(await on());await p.waitForFunction(()=>document.getElementById('intro').hidden,null,{timeout:4000});p.ok('replays from Profile');
 await p.evaluate(()=>localStorage.setItem('shinro-draft',JSON.stringify({cur:{kind:'expense',id:null},v:{date:'2026-12-01',cost:7}})));await p.goto('about:blank');await p.goto('http://localhost:8138/');await p.waitForTimeout(400);A.equal(await on(),false);A.equal(await p.inputValue('#f-cost'),'7');await p.click('#fx');p.ok('skipped when an unfinished entry is waiting');
 // the app script never runs: the cover still goes away
 await p.route('**/native.js',r=>r.abort());await p.goto('about:blank');await p.goto('http://localhost:8138/');A(await on());await p.waitForTimeout(7300);A.equal(await on(),false);A.equal(p.er.length,1);p.er.length=0;p.ok('never stays in the way, even if the app fails to start');
 await p.unroute('**/native.js');await p.emulateMedia({reducedMotion:'reduce'});await p.goto('about:blank');await p.goto('http://localhost:8138/');await p.waitForTimeout(200);A.equal(await on(),false);p.ok('off when the phone asks for less motion');
},'ROUND 10');
