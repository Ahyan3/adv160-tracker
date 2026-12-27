import{mirror,NAMES}from'./mirror.js';import A from'assert';
const F={},s=n=>({v:2,items:{},logs:{a:{km:n}},settings:{},journal:{},files:{}}),io={read:async n=>F[n]??null,write:async(n,d)=>{F[n]=d}};
let m=mirror(io);A.equal(await m.newest(),undefined);await m.keep(5,s(1));await m.keep(6,s(2));await m.keep(7,s(3));m=mirror(io);let c=await m.newest();A.equal(c.stamp,7);A.equal(c.state.logs.a.km,3);
const n=NAMES.find(k=>F[k].includes('"stamp":7'));F[n]=F[n].slice(0,-9);m=mirror(io);c=await m.newest();A.equal(c.stamp,6);await m.keep(8,s(4));A(F[n].includes('"stamp":8'));console.log('ok   a half-written copy is skipped, and the whole one is never overwritten');
m.keep(9,s(5));m.keep(10,s(6));await m.keep(11,s(7));A.equal((await mirror(io).newest()).stamp,11);F[NAMES[0]]=F[NAMES[1]]='{"stamp":99,"sum":2,"state":{}}';A.equal(await mirror(io).newest(),undefined);console.log('mirror ok');
