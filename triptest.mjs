import {fromTrip,kmLogs,pairable} from './trip.js';import assert from 'assert';
const T=1e12,odo=(d,at,km,x={})=>({type:'odo',date:d,at:T+at,km,...x});
const A=odo('2026-01-01',0,5000,{trip:{kind:'a',val:100}});
assert.deepEqual(fromTrip([],'a',50,T),{km:50,est:true,how:'start',last:0});
assert.equal(fromTrip([odo('2026-01-01',0,5000)],'a',50,T+9e9).km,5000);
// the first photo of a trip that is above the known total moves the total; so does one just after a total was typed
assert.equal(fromTrip([odo('2026-01-01',0,788.1)],'a',812.4,T+9e9).km,812.4);assert.equal(fromTrip([odo('2026-01-01',0,788.1)],'a',812.4,T+3e5).km,812.4);
// an earlier photo without a total still counts the ride since then
{const P={type:'odo',date:'2026-01-02',at:T+1e8,km:null,trip:{kind:'a',val:780}},L=[odo('2026-01-01',0,794),P];assert.equal(fromTrip(L,'a',800,T+9e9).km,814);assert.equal(fromTrip([P,odo('2026-01-03',2e8,794)],'a',800,T+9e9).km,800)}
assert.equal(fromTrip([A],'b',50,T+9e9).how,'start');
let r=fromTrip([A],'a',395.2,T+9e9);assert.equal(r.km,5295.2);assert(r.est);
r=fromTrip([A],'a',20,T+9e9);assert.equal(r.how,'reset');assert.equal(r.km,5020);
// a later total is above what the trip implies: it was reset and rode past
r=fromTrip([A,odo('2026-01-05',5e8,5600)],'a',150,T+9e9);assert.equal(r.how,'reset');assert.equal(r.km,5600);
r=fromTrip([A,odo('2026-01-05',5e8,5200)],'a',350,T+9e9);assert.equal(r.km,5250);
assert.deepEqual(fromTrip([odo('2026-01-01',0,5000)],'a',77,T+3e5),{km:5000,est:false,how:'paired'});
// a real total lower than an old estimate wins
const E1=odo('2026-01-03',2e8,9000,{est:true});assert.deepEqual(kmLogs([A,E1]).map(l=>l.km),[5000,9000]);
assert.deepEqual(kmLogs([A,E1,odo('2026-01-04',3e8,5100)]).map(l=>l.km),[5000,5100]);
assert.equal(pairable([{trip:{},km:null,at:T}],T+1000).length,1);assert.equal(pairable([{trip:{},km:null,at:T}],T+1e7).length,0);
console.log('trip ok');
