// The 3D bike: it shows, its dots sit on their parts, colors reach it, Profile previews it, and a phone without 3D keeps the picture.
const{run,A,ago}=require('./h.js');
const seed=c=>({logs:{o:{type:'odo',date:ago(1),km:812,at:2}},settings:{bike:{color:c}}});
(async()=>{
await run(8291,seed('#f2f3f1'),async p=>{
 await p.waitForFunction(()=>window.bike3?.state().gl);A.equal((await p.evaluate(()=>bike3.state())).yaw,-26);
 const look=()=>p.evaluate(()=>{const c=document.querySelector('#look canvas'),d=c.getContext('2d').getImageData(0,0,840,570).data;let r=0,g=0,b=0,n=0;for(let y=325;y<340;y++)for(let x=470;x<500;x++){const i=(y*840+x)*4;r+=d[i];g+=d[i+1];b+=d[i+2];n++}return[r/n,g/n,b/n]});
 const w=await look();A(Math.min(...w)>150,w+'');
 for(const y of[0,90,180,-90]){await p.evaluate(y=>bike3.turn(y-bike3.state().yaw),y);const o=await p.evaluate(()=>{const s=document.getElementById('stage').getBoundingClientRect();return[...document.querySelectorAll('#stage .pin')].filter(b=>b.offsetWidth).map(b=>{const r=b.getBoundingClientRect();return[b.dataset.z,(r.x+r.width/2-s.x)/s.width,(r.y+r.height/2-s.y)/s.height,b.hasAttribute('data-far')]})});
  A.equal(o.length>=6,true);for(const[z,x,v]of o)A(x>.05&&x<.95&&v>.05&&v<.97,y+' '+z+' '+x+' '+v);const far=o.filter(q=>q[3]).map(q=>q[0]).sort()+'';if(y===0)A.equal(far,'air,drive');if(y===180)A.equal(far,'cooling,engine')}
 p.ok('dots stay on their parts from every side, and fade when the part is behind the bike');
 await p.evaluate(()=>bike3.reset());await p.evaluate(()=>bike3.turn(400));A.equal((await p.evaluate(()=>bike3.state())).yaw,14);await p.evaluate(()=>bike3.reset());A.equal(await p.isVisible('[data-r=home]'),false);p.ok('a full turn wraps around, and reset goes back');
 await p.tab('profile');await p.evaluate(()=>{for(const d of document.querySelectorAll('#v-profile details'))d.open=true});await p.evaluate(()=>document.querySelector('#sws [data-c="#b5121b"]').click());await p.waitForTimeout(500);const r=await look();A(r[0]>r[1]*1.8&&r[0]>r[2]*1.8,r+'');p.ok('a new color shows on the 3D bike in Profile');
 await p.tab('home');await p.click('#stage .pin[data-z=air]');A((await p.innerText('#z-in')).includes('left side of the bike. Turn the bike'));await p.click('#zn [data-x]');p.ok('a part on the far side says to turn the bike');
},'ROUND 32');
await run(8293,seed(null),async p=>{
 await p.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return/webgl/.test(t)?null:g.call(this,t,...a)}});await p.reload();await p.waitForTimeout(700);
 const s=await p.evaluate(()=>({...bike3.state(),live:document.getElementById('stage').classList.contains('live'),op:getComputedStyle(document.querySelector('#stage>canvas')).opacity,px:document.querySelector('#stage>canvas').getContext('2d').getImageData(300,300,1,1).data[3]}));A.deepEqual([s.gl,s.live,s.yaw],[false,false,0]);A(s.px>200);A.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('#stage>.pc')).display),'block');await p.evaluate(()=>{location.hash='#profile-look'});await p.waitForTimeout(200);A.equal(await p.isVisible('#bk-seg'),false);A.equal(p.er.length,0);p.ok('without 3D support the picture is shown');
},'ROUND 32b');
process.env.MOTION=1;
await run(8294,seed('#f2f3f1'),async p=>{
 await p.waitForFunction(()=>window.bike3?.state().gl);const st=()=>p.evaluate(()=>bike3.state()),top=()=>p.evaluate(()=>{const i=document.getElementById('intro');if(!i.hidden)i.click();scrollTo(0,0)}),show=()=>p.evaluate(()=>{const v=s=>{const e=document.querySelector(s);return!!e.offsetWidth&&getComputedStyle(e).opacity==='1'};return[v('#stage .gl canvas'),v('#stage>.pc')]});
 const pick=async k=>{await p.evaluate(()=>{location.hash='#profile-look'});await p.click('#bk-'+k);await p.waitForTimeout(150)},sel=()=>p.locator('#bk-seg button[aria-pressed=true]').innerText();
 await top();await pick('std');A.equal(await sel(),'Picture');const flat=await p.evaluate(()=>{const[a,b]=['#look canvas','#stage>canvas'].map(s=>document.querySelector(s).getContext('2d').getImageData(0,0,840,570).data);for(let i=0;i<a.length;i+=397)if(a[i]!==b[i])return false;return true});A(flat);
 await p.tab('home');await top();await p.waitForFunction(()=>document.getElementById('stage').classList.contains('spun'));A.deepEqual([(await st()).on,(await st()).yaw],[false,0]);A.equal((await show())[0],false);A.equal(await p.innerText('#ctl-t'),'Pinch to zoom');
 const B=await p.locator('#stage').boundingBox(),x=B.x+B.width*.55,y=B.y+B.height*.6;await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-120,y,{steps:5});await p.mouse.up();await p.focus('#stage');await p.keyboard.press('ArrowRight');A.equal((await st()).yaw,0);
 const wheel=()=>p.evaluate(()=>[...document.querySelector('#stage>.pc').getContext('2d').getImageData(700,500,40,20).data].join());await p.waitForFunction(()=>bike3.state().moving);const w1=await wheel();await p.waitForTimeout(200);A.notEqual(w1,await wheel());p.ok('the picture shows, spins its wheels and does not turn');
 await p.click('[data-r=in]');A((await st()).zoom>1.3);A.match(await p.evaluate(()=>document.querySelector('#stage>.pc').style.transform),/scale\(1\.4/);await p.click('[data-r=home]');await p.click('#stage .pin[data-z=drive]');A((await p.innerText('#z-in')).includes('The picture shows the right side.'));await p.click('#zn [data-x]');p.ok('it zooms, and its dots open their parts');
 await p.open();await p.waitForFunction(()=>window.bike3?.state().gl);await p.waitForTimeout(200);A.equal((await st()).on,false);await pick('3d');A.equal(await sel(),'3D bike');await p.tab('home');await top();A.deepEqual([(await st()).on,(await st()).yaw],[true,-26]);A.deepEqual(await show(),[true,false]);A.equal(await p.innerText('#ctl-t'),'Drag to turn, pinch to zoom');p.ok('the choice is remembered, and the 3D bike comes back');
},'ROUND 32c');
})();
