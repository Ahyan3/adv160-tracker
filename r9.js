// The 1.3 flows: map, zone sheet, quick add, feedback, streak, stickers.
const{run,A,ago}=require('./h.js');
run(8137,{logs:{t:{type:'service',date:ago(40),km:300,items:['tires'],note:'',at:1},o:{type:'odo',date:ago(7),km:660,at:2}}},async p=>{
 const cls=z=>p.getAttribute(`#map [data-z=${z}]`,'class'),msg=()=>p.innerText('#msg'),zb=z=>p.getAttribute(`#zs [data-z=${z}]`,'aria-label');
 A.match(await cls('tires'),/over/);A.match(await cls('cooling'),/none/);A.equal(await zb('tires'),'Tires, overdue');A.equal(await zb('cooling'),'Cooling, not logged');p.ok('bike map shows each part');
 A.match(await p.innerText('#setup'),/day you bought it/);A.match(await p.innerText('#k-t'),/1 week in a row/);A.match(await p.innerText('#k-s'),/keep it going/);
 A.deepEqual(await p.evaluate(()=>JSON.parse(localStorage['shinro-stickers'])),['start','tires']);A.equal(await msg(),'');p.ok('stickers already earned do not pop up after the update');
 await p.click('#map .pin[data-z=tires]');A(await p.isVisible('#zn'));A.match(await p.innerText('#z-in'),/Every month[^]*Honda Official/);await p.click('#zn [data-a=service]');A.equal(await p.isVisible('#zn'),false);A(await p.isChecked('#i-tires'));
 await p.save();A.match(await msg(),/^Tire pressure check done\. Next: by .*2 weeks in a row\.$/);A.match(await cls('tires'),/ ok/);A.match(await cls('tires'),/hit/);await p.waitForTimeout(1800);A.doesNotMatch(await cls('tires'),/hit/);p.ok('one tap from the bike to done: '+await msg());
 A.equal(await p.locator('#k-w .on').count(),3);
 await p.click('#fab');A(await p.isVisible('#add'));await p.keyboard.press('Escape');A.equal(await p.isVisible('#add'),false);await p.click('#fab');await p.mouse.click(190,30);A.equal(await p.isVisible('#add'),false);
 await p.tab('costs');await p.click('#fab');await p.click('#add [data-a=odo]');await p.click('.step [data-n="25"]');await p.click('.step [data-n="10"]');A.equal(await p.inputValue('#f-km'),'695');A.equal(await p.isVisible('#f-date'),false);await p.save();A.match(await msg(),/695 km saved/);p.ok('odometer in three taps, from any tab');
 // an error about a hidden field opens it
 await p.click('header [data-a=odo]').catch(()=>{});if(!await p.isVisible('#dlg')){await p.tab('home');await p.click('header [data-a=odo]')}
 await p.fill('#f-date',ago(-2));await p.fill('#f-km','700');await p.evaluate(()=>{document.getElementById('f-more').open=false});A.match(await p.err(),/future/);A(await p.isVisible('#f-date'));await p.click('#fx');p.ok('hidden field with a mistake is shown');
 await p.click('.acts [data-a=service]');await p.check('#i-oil');await p.fill('#f-km','695');await p.save();A.match(await msg(),/Engine oil done\. Next: 6,400 km left[^]*New sticker: Fresh oil/);A.match(await cls('engine'),/part/);p.ok('new sticker announced once, zone with unlogged items is not called up to date');
 await p.click('.acts [data-a=expense]');await p.fill('#f-cost','5');await p.save();A.equal(await msg(),'Expense saved.');
 await p.tab('profile');A.match(await p.innerText('#st-n'),/^3 of 11/);await p.tab('log');A.match(await p.innerText('#logs'),/20\d\d/);
 await p.locator('#logs .en').first().click();await p.click('#ff [data-a=del]');A.match(await p.innerText('#ft'),/Delete this entry/);await p.click('#fx');A.equal(await p.locator('#logs .en').count(),6);p.ok('delete asks first');
 await p.tab('home');A.doesNotMatch(await p.innerText('body'),/safe to ride|ready to ride|healthy/i);
 // touch targets and text contrast, light and dark
 for(const m of['light','dark'])for(const t of['home','log','costs','schedule','profile','profile-look','profile-stickers','profile-gear','profile-phone','profile-about']){await p.emulateMedia({colorScheme:m});if(t[7])await p.evaluate(h=>{location.hash=h},t);else await p.tab(t);await p.waitForTimeout(600);
  const bad=await p.evaluate(()=>{const lum=c=>{const v=c.map(x=>(x/=255)<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]},rgb=s=>s.match(/[\d.]+/g).map(Number),out=[];
   for(const e of document.querySelectorAll('main *,header *,nav *,#fab')){if(!e.offsetParent||e.closest('.hero,svg,.vh')||e.disabled)continue;const own=[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim());
    if(e.tagName==='BUTTON'&&e.offsetHeight<(e.closest('.ctl')?32:44))out.push('small '+e.textContent.slice(0,20));
    if(!own)continue;let b=e,c;do{c=rgb(getComputedStyle(b).backgroundColor);if(c.length<4||c[3]===1)break}while(b=b.parentElement);const s=getComputedStyle(e),a=lum(rgb(s.color)),z=lum(c),q=(Math.max(a,z)+.05)/(Math.min(a,z)+.05);if(q<(parseFloat(s.fontSize)>=24?3:4.5))out.push(q.toFixed(1)+' '+e.textContent.slice(0,30))}return[...new Set(out)]});
  A.deepEqual(bad,[],m+t+bad)}p.ok('text contrast and tap sizes, light and dark');await p.fit();
},'ROUND 9');
