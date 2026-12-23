import A from'assert';import{booklet,LINES}from'./booklet.js';import{plan}from'./remind.js';import{bad}from'./backup.js';
const iso=d=>d.toISOString().slice(0,10),addD=(s,n)=>iso(new Date(Date.parse(s)+n*864e5)),addM=(s,n)=>{const d=new Date(s);d.setUTCMonth(d.getUTCMonth()+n);return iso(d)};
const B=(o)=>booklet({logs:[],bought:null,odo:0,today:'2026-12-22',pace:null,addM,addD,...o}),s=(b,id)=>b.lines.find(l=>l.id===id).s;
A.equal(LINES.length,15);let b=B({odo:660});A.equal(s(b,'c1'),'open');A.equal(s(b,'k1000'),'soon');A.equal(s(b,'c2'),'later');A.equal(b.next.id,'k1000');
A.equal(s(B({odo:499}),'c1'),'later');A.equal(s(B({odo:500}),'c1'),'open');A.equal(s(B({odo:2000}),'c1'),'open');b=B({odo:2001});A.equal(s(b,'c1'),'late');A.equal(s(b,'c2'),'open');
b=B({odo:660,bought:'2026-09-01'});A.equal(s(b,'c1'),'late');A.equal(s(b,'k1000'),'late');A.equal(b.next.id,'k1000');A.equal(b.coupon.id,'c2');
A.equal(s(B({odo:660,bought:'2026-09-22'}),'c1'),'open'); // the last day still counts
b=B({odo:9000});A.equal(s(b,'k1000'),'skip');A.equal(s(b,'k4000'),'skip');A.equal(s(b,'k8000'),'late');A.equal(b.next.id,'k8000');
b=B({odo:4100,logs:[{date:'2026-12-01',km:4050,book:['k4000','c2']}]});A.equal(s(b,'k4000'),'done');A.equal(s(b,'k1000'),'skip');A.equal(b.next.id,'k8000');A.equal(b.coupon.id,'c3');
A.equal(B({odo:50000,logs:[{date:'2026-12-01',km:44000,book:['k44000']}]}).next,null);
b=B({odo:660,bought:'2026-12-01',pace:10});A.deepEqual(b.alerts.map(a=>[a.it.id,a.date]),[['book-c1','2027-03-01'],['book-k1000','2027-01-01']]);
const P=plan(b.alerts,null,new Date(2026,11,22,12),{});A.equal(P.length,6);A(!P.some(p=>/overdue/.test(p.title)));A.deepEqual(B({odo:660}).alerts,[]);
const S=l=>({items:{},logs:{a:{type:'service',date:'2026-12-01',...l}},settings:{}});A.equal(bad(S({book:['c1'],mech:'x'})),'');A(bad(S({book:'c1'})));A(bad(S({mech:4})));console.log('booklet ok');
