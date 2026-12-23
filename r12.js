// The 1.6 flows: one-tap checks, Undo, counted from new, Profile pages.
const{run,A,ago}=require('./h.js');
run(8142,{logs:{t:{type:'service',date:ago(40),km:300,items:['tires'],note:'',at:1},o:{type:'odo',date:ago(8),km:660,at:2}},settings:{main:{currency:'₱',kmDay:null},profile:{bname:'Shinro',bought:ago(100)}}},async p=>{
 const msg=()=>p.innerText('#msg'),n=async()=>Object.keys((await p.db()).logs).length,due=t=>p.innerText(`#due li:has(h3:text-is("${t}"))`);
 A.equal((await p.innerText('#fab')).trim(),'');A.equal(await p.getAttribute('#fab','aria-label'),'Add');p.ok('the add button is a plus with no text');
 A.match(await p.innerText('#nd'),/Mark it done today/);await p.click('#nd button');await p.waitForTimeout(120);
 A.equal(await n(),3);A.match(await msg(),/^Tire pressure check done/);A(await p.isVisible('#undo'));A.equal(await p.isVisible('#dlg'),false);p.ok('a quick check is saved in one tap');
 const L=Object.values((await p.db()).logs).find(l=>l.date===ago(0));A.equal(L.km,660);A.deepEqual(L.items,['tires']);
 await p.click('#undo');await p.waitForTimeout(80);A.equal(await n(),2);A.equal(await msg(),'Undone.');A.equal(await p.isVisible('#undo'),false);A.match(await p.innerText('#nd'),/Mark it done today/);p.ok('Undo takes it back');
 A.match(await p.innerText('#setup'),/brand new/);A.match(await due('Brake pads check'),/not logged/);await p.click('#setup [data-id="1"]');await p.waitForTimeout(80);
 A.equal(await p.isVisible('#setup'),false);A.match(await due('Brake pads check'),/Counted from new: 5,740 km left, at 6,400 km/);const pr=(await p.db()).settings.profile;A.equal(pr.fresh,true);A.equal(pr.bought,ago(100));
 A.match(await due('Engine oil'),/First service: 340 km left/);A.match(await due('Tire pressure check'),/^Tire pressure check\s+Overdue|Was due/);p.ok('items are counted from new only after the rider says so');
 await p.tab('profile');await p.click('[data-a=profile]');A(await p.isChecked('#f-fresh'));await p.uncheck('#f-fresh');await p.save();A.equal((await p.db()).settings.profile.fresh,false);await p.tab('home');A.match(await due('Brake pads check'),/not logged/);p.ok('and it can be turned off in Profile');
 await p.tab('log');await p.del(p.locator('#logs li:has-text("660")').first());await p.click('#fs');await p.waitForTimeout(100);A.equal(await n(),1);await p.click('#undo');await p.waitForTimeout(80);const d=(await p.db()).logs.o;A.deepEqual({...d},{type:'odo',date:ago(8),km:660,at:2});p.ok('a deleted entry comes back whole');
 await p.tab('home');await p.click('.me');await p.waitForTimeout(40);A(await p.isVisible('#v-profile'));for(const h of['look','stickers','gear','phone','about']){await p.click(`.menu a[href="#profile-${h}"]`);await p.waitForTimeout(40);A(await p.isVisible('#v-'+h));A.equal(await p.getAttribute('nav a[href="#profile"]','aria-current'),'page');await p.click(`#v-${h} .bk`);await p.waitForTimeout(40);A(await p.isVisible('#v-profile'))}p.ok('Profile opens each page and back');
 await p.fit();p.ok('nothing is wider than the screen');
},'ROUND 12');
