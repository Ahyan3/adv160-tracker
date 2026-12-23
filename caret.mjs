import A from 'assert';import{streak,week,stickers}from'./care.js';import{zones,ZONES}from'./bike.js';
A.equal(week('2026-12-22'),'2026-12-21');A.equal(week('2026-12-27'),'2026-12-21');A.equal(week('2027-01-01'),'2026-12-28');A.equal(week('2026-12-22',-1),'2026-12-14');
let k=streak([],'2026-12-22');A.deepEqual([k.n,k.best,k.now],[0,0,false]);
k=streak(['2026-12-20','2026-12-08'],'2026-12-22');A.deepEqual([k.n,k.best,k.now],[2,2,false]); // open week does not break it
k=streak(['2026-12-22','2026-12-20','2026-12-08','2026-11-02','2026-10-28','2026-10-19','2026-10-12','2030-01-01'],'2026-12-22');A.deepEqual([k.n,k.best,k.now],[3,4,true]);A.deepEqual(k.last8,[true,false,false,false,false,true,true,true]);
k=streak(['2026-12-01'],'2026-12-22');A.deepEqual([k.n,k.best],[0,1]);
k=streak(['2026-12-28','2027-01-04'],'2027-01-05');A.equal(k.n,2);
const base={logs:[],journal:[],items:[],gear:{},must:['a','b'],best:0,tanks:0,backup:null},got=o=>stickers({...base,...o}).filter(x=>x.got).map(x=>x.id);
A.deepEqual(got({}),[]);A.deepEqual(got({logs:[{type:'odo'}]}),['start']);A.deepEqual(got({logs:[{type:'repair',items:['oil','tires']}]}),['start','oil','tires']);
A.deepEqual(got({items:[{src:'manual',srcNote:'2025 US manual, not confirmed for the Philippines'},{src:'dealer'}]}),[]);A.deepEqual(got({items:[{src:'manual',srcNote:'Booklet page 80'}]}),['book']);
A.deepEqual(got({gear:{a:1}}),[]);A.deepEqual(got({gear:{a:1,b:1},best:12,tanks:1,backup:'x',journal:[{resolved:'2026-01-01'}]}),['start','four','twelve','fuel','eyes','gear','backup']);
A(!/\bkm\b|fast|speed|distance/i.test(JSON.stringify(stickers(base))));
const d=(id,s)=>({it:{id},s}),z=l=>Object.fromEntries(zones(l).map(x=>[x.id,x.s]));
A.deepEqual(z([d('oil','ok'),d('plug','none'),d('tires','over'),d('brakes','ok'),d('brake-fluid','ok'),d('coolant','none'),d('mine','soon')]),{tires:'over',brakes:'ok',engine:'part',cooling:'none',other:'soon'});
A.equal(new Set(ZONES.flatMap(x=>x[2])).size,12);console.log('care ok');
