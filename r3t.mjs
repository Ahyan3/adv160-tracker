import {plan,track,skipToday,hhmm} from './remind.js';import A from 'assert';
const D=(...a)=>new Date(...a),f=n=>n.map(x=>x.at.toString().slice(4,21)+' '+x.title),it=(id,name)=>({it:{id,name},text:'t'});
const ok=(n,c)=>{A(c,n);console.log('ok  ',n)};
const over=[{...it('oil','Oil'),s:'over',date:'2026-12-22'}];
// open the app every day at 10 AM for 30 days and see what would really ring
let since={},rang=[],pend=[];for(let d=0;d<30;d++){const now=D(2026,11,22+d,10);rang.push(...pend.filter(x=>x.at<=now));since=track(since,over,now);pend=plan(over,null,now,since)}
ok('overdue rings weekly even if the app is opened daily: '+rang.length+' in 30 days',rang.length===5&&f(rang)[0].startsWith('Dec 23')&&f(rang)[1].startsWith('Dec 30'));
rang=[];since={};pend=[];for(let d=0;d<30;d++){const now=D(2026,11,22+d,8);rang.push(...pend.filter(x=>x.at<=now));since=track(since,over,now);pend=plan(over,null,now,since)}
ok('same when opened before 9 AM: '+f(rang).map(x=>x.slice(0,6)),f(rang).map(x=>x.slice(0,6)).join()==='Dec 23,Dec 30,Jan 06,Jan 13');
ok('unopened app still gets 4 weekly alerts',plan(over,null,D(2026,11,22,10),track({},over,D(2026,11,22,10))).length===4);
const many=[{...it('a','A'),s:'soon',date:'2026-12-30'},{...it('b','B'),s:'soon',date:'2026-12-30'},{...it('c','C'),s:'soon',date:'2026-12-24'}];
const p=plan(many,'2026-12-16',D(2026,11,22,10));ok('one alert a day, unique ids',new Set(p.map(x=>x.id)).size===p.length&&new Set(p.map(x=>x.at.toDateString())).size===p.length);
ok('same-day items combined',p.find(x=>x.id===20261223).title==='4 reminders for your ADV160'&&/A due in a week\. B due in a week\. C due tomorrow\. Update/.test(p[0].body));
ok('all at 9 AM and in the future',p.every(x=>x.at.getHours()===9&&x.at>D(2026,11,22,10)));
ok('date passes without opening the app: overdue follows',f(plan([many[2]],null,D(2026,11,22,10))).some(x=>x.startsWith('Dec 25 2026 09:00 C is overdue')));
ok('estimated dates never claim overdue',!f(plan([{...many[2],guess:true}],null,D(2026,11,22,10))).some(x=>/overdue/.test(x)));
ok('unlogged items give none',plan([{...it('x','X'),s:'none'}],null,D()).length===0);
ok('logging the service clears it',Object.keys(track({oil:{s:'over',day:'2026-12-01'}},[{...it('oil','Oil'),s:'ok',date:'2027-12-01'}])).length===0);
ok('clock moved back resets the start day',track({oil:{s:'over',day:'2027-06-01'}},over,D(2026,11,22)).oil.day==='2026-12-22');
ok('leap day and month end',f(plan([{...it('l','L'),s:'ok',date:'2028-03-01'}],null,D(2028,1,1)))[1].startsWith('Feb 29 2028 09:00'));
ok('capped at 60',plan(Array.from({length:80},(_,i)=>({...it('q'+i,'Q'+i),s:'ok',date:'2027-'+String(i%12+1).padStart(2,'0')+'-'+String(i%28+1).padStart(2,'0')})),null,D(2026,11,1)).length<=60);
ok('an unopened app is still heard from for half a year',plan([{...it('oil','Oil'),s:'ok',guess:true,date:'2027-01-05'}],'2026-12-22',D(2026,11,22,10)).some(x=>x.at>D(2027,4,30)));
const eve=plan(many,'2026-12-16',D(2026,11,22,10),{},'19:30');ok('a chosen time is used for every alert, still one a day',eve.every(x=>x.at.getHours()===19&&x.at.getMinutes()===30)&&new Set(eve.map(x=>x.id)).size===eve.length);
ok('the same day can still ring when its time has not passed',plan(many,null,D(2026,11,24,10),{},'19:30')[0].id===20261224);
ok('moving the time after an alert does not ring twice that day',skipToday('09:00',null,D(2026,11,24,10))==='2026-12-24'&&plan(many,null,D(2026,11,24,10),{},'19:30','2026-12-24')[0].id>20261224);
ok('moving it before the alert keeps it today',skipToday('19:30',null,D(2026,11,24,10))===null);ok('two changes in one day remember the first',skipToday('19:30','2026-12-24',D(2026,11,24,11))==='2026-12-24');
ok('an odd time falls back to 9 AM',['','25:00','9','ab:cd',null,undefined].every(t=>hhmm(t)==='09:00')&&hhmm('00:05')==='00:05');
rang=[];since={};pend=[];for(let d=0;d<30;d++){const now=D(2026,11,22+d,8);rang.push(...pend.filter(x=>x.at<=now));since=track(since,over,now);pend=plan(over,null,now,since,'06:15')}ok('weekly repeats keep their step at another time',f(rang).map(x=>x.slice(0,6)).join()==='Dec 23,Dec 30,Jan 06,Jan 13,Jan 20'||f(rang).map(x=>x.slice(0,6)).join()==='Dec 23,Dec 30,Jan 06,Jan 13');console.log('remind ok');
