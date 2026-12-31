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
 const s=await p.evaluate(()=>({...bike3.state(),live:document.getElementById('stage').classList.contains('live'),op:getComputedStyle(document.querySelector('#stage>canvas')).opacity,px:document.querySelector('#stage>canvas').getContext('2d').getImageData(300,300,1,1).data[3]}));A.deepEqual([s.gl,s.live,s.op,s.yaw],[false,false,'1',0]);A(s.px>200);A.equal(p.er.length,0);p.ok('without 3D support the picture is shown');
},'ROUND 32b');
})();
