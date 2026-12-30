// 3.3: search in the Log, and the reminder time.
const{run,A,ago,fs}=require('./h.js');
const sh=async(p,n)=>{if(process.env.SHOT){await p.waitForTimeout(200);await p.screenshot({path:process.env.SHOT+n+'.png'})}};
run(8164,{logs:{a:{type:'odo',date:ago(2),km:1788,at:1},b:{type:'service',date:ago(40),km:800,items:['oil'],parts:'NGK spark plug',provider:'Honda Batangas Piñas',mech:'Jun',cost:1250,fee:300,note:'',at:2},c:{type:'repair',date:ago(30),km:900,work:'Tire patched',items:[],parts:'',provider:'Vulcanizing shop',cost:150,note:'Rear, <b>nail</b>',at:3},d:{type:'fuel',date:ago(20),km:1100,litres:5,cost:300,full:true,note:'',at:4}},journal:{j:{date:ago(10),symptom:'Squeak from the front',status:'monitoring',obs:'Only when cold',at:5}},settings:{main:{currency:'₱',kmDay:null},profile:{bname:'Shinro',bought:ago(60),fresh:true}}},async p=>{
 const T=s=>p.innerText(s),n=()=>p.locator('#logs .en').count(),find=async(q,k)=>{await p.fill('#q',q);await p.waitForTimeout(220);A.equal(await n(),k,q+': '+await T('#logs'))};
 await p.tab('log');A.equal(await n(),5);A.equal(await T('#q-n'),'');await sh(p,'log');
 await find('spark',1);A.equal(await T('#q-n'),'1 entry found');await sh(p,'find');await find('BATANGAS pinas',1);await find('vulcan patched',1);await find('squeak',1);await find('1,788',1);await find('1788',1);await find('1250',1);await find('front cold',1);await find('service fee',1);await find('full tank',1);await find('tire oil',0);
 p.ok('search finds parts, shops, notes, km and cost, with or without accents and commas');
 await find('<b>nail</b>',1);await find('<img src=x>',0);A.match(await T('#logs'),/Nothing matches "<img src=x>"/);await sh(p,'none');await p.click('#logs [data-a=unseek]');await p.waitForTimeout(50);A.equal(await n(),5);A.equal(await p.inputValue('#q'),'');p.ok('no match offers to clear the search, and typed code stays text');
 await find('honda',1);await p.click('#fil [data-f=fuel]');A.equal(await n(),0);A.match(await T('#logs'),/No fuel entry matches/);await p.click('#fil [data-f=all]');A.equal(await n(),1);p.ok('search and the type filter work together');
 await p.locator('#logs .en').click();A(await p.isVisible('#dlg'));await p.fill('#f-mech','Jun R');await p.save();A.equal(await n(),1);A.equal(await p.inputValue('#q'),'honda');await p.tab('home');await p.tab('log');A.equal(await n(),5);A.equal(await p.inputValue('#q'),'');p.ok('editing keeps the search; leaving the Log clears it');
 // Reminder time.
 await p.evaluate(()=>{location.hash='#profile-phone'});await p.waitForTimeout(60);A.equal(await p.inputValue('#n-time'),'09:00');await sh(p,'time');
 await p.fill('#n-time','18:30');await p.locator('#n-time').dispatchEvent('change');await p.waitForTimeout(80);A.match(await T('#msg'),/around 6:30\sPM/);A.equal(await p.evaluate(()=>localStorage['shinro-remind-at']),'18:30');
 await p.open();await p.evaluate(()=>{location.hash='#profile-phone'});await p.waitForTimeout(60);A.equal(await p.inputValue('#n-time'),'18:30');
 A(!JSON.stringify(await p.db()).includes('18:30'));p.ok('the reminder time is kept on this phone and leaves the log alone');
 await p.evaluate(()=>{localStorage['shinro-remind-at']='99:99'});await p.open();await p.evaluate(()=>{location.hash='#profile-phone'});await p.waitForTimeout(60);A.equal(await p.inputValue('#n-time'),'09:00');p.ok('a broken time falls back to 9 AM');
 await p.setViewportSize({width:320,height:700});for(const h of['log','profile-phone']){await p.evaluate(h=>{location.hash='#'+h},h);await p.waitForTimeout(60);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),h)}
},'ROUND 28');
