// Two phones, one account, against the real table rules in an in-memory Postgres.
import{PGlite}from'@electric-sql/pglite';import fs from'fs';import A from'assert';import{createSync,hash,sound,META}from'./sync.js';
const db=new PGlite(),U='00000000-0000-4000-8000-00000000000a',V='00000000-0000-4000-8000-00000000000b';
await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.uid',true),'')::uuid$$;grant usage on schema auth,public to authenticated;insert into auth.users values('${U}'),('${V}')`);
await db.exec(fs.readFileSync('cloud/schema.sql','utf8'));
let T=1e12,down=false;const cloud={},P=n=>`att/00000000-0000-4000-8000-0000000000${n}.jpg`;
const q=async(u,s,a)=>{if(down)throw Error('offline');await db.exec(`set role authenticated;select set_config('request.uid','${u}',false)`);try{return(await db.query(s,a)).rows}finally{await db.exec('reset role')}};
function phone(user,state){
  const m={},ls={getItem:k=>m[k]??null,setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>delete m[k]},F={},p={s:state,F,m,user};
  const make=()=>createSync({ls,now:()=>T,read:()=>structuredClone(p.s),apply:o=>{if(p.full)throw Error('full');for(const k in o)if(o[k]===null)delete p.s[k];else p.s[k]=o[k]},
    files:{get:async x=>F[x]??null,has:async x=>x in F,put:async(x,f)=>{F[x]=f}},
    api:{page:3,pull:async c=>{const r=(await q(p.user,'select coll,id,data,deleted,changed::float8 changed,rev::float8 rev from docs where rev>$1 order by rev limit 3',[c]));p.hook?.();return r},
      push:async rows=>{for(const r of rows)await q(p.user,'insert into docs(coll,id,data,deleted,changed) values($1,$2,$3,$4,$5) on conflict(user_id,coll,id) do update set data=excluded.data,deleted=excluded.deleted,changed=excluded.changed',[r.coll,r.id,r.data,r.deleted,r.changed]);if(p.cut){p.cut=false;throw Error('cut')}},
      upload:async(x,f)=>{if(down)throw Error('offline');cloud[p.user+x]=f},download:async x=>cloud[p.user+x]??null,erase:async l=>{for(const x of l)delete cloud[p.user+x]}}});
  p.y=make();p.reopen=()=>{p.y=make()};p.go=()=>{T+=1000;return p.y.run()};return p;
}
const odo=(km,x={})=>({type:'odo',date:'2026-12-01',km,...x}),ex=(n)=>({type:'expense',date:'2026-12-01',cost:5,files:[{name:'a',mime:'image/jpeg',size:1,path:P(n)}]}),same=(a,b)=>A.equal(hash(a.s),hash(b.s));
A.equal(hash({b:1,a:[1,{d:2,c:3}]}),hash({a:[1,{c:3,d:2}],b:1}));A.notEqual(hash({a:1}),hash({a:2}));
const a=phone(U,{'items/oil':{name:'Oil',km:6400},'logs/1':odo(100),'logs/2':ex(11),'settings/main':{currency:'₱'}});a.F[P(11)]='photo';
a.y.link(U);await a.go();A.equal((await q(U,'select count(*)::int n from docs'))[0].n,4);A.equal(cloud[U+P(11)],'photo');A.equal(a.y.waiting,0);console.log('ok   everything on the phone goes up, photos too');
const b=phone(U,{'items/oil':{name:'Oil',km:5000},'logs/9':odo(90)});b.y.link(U);await b.go();A.equal(b.s['items/oil'].km,6400);A.equal(b.s['logs/9'].km,90);A.equal(b.s['logs/1'].km,100);A.equal(b.F[P(11)],'photo');await a.go();same(a,b);console.log('ok   a second phone gets it all, and its own entries are kept');
down=true;a.s['logs/3']=odo(200);delete a.s['logs/1'];await A.rejects(a.go());a.reopen();A.equal(a.y.waiting,2);down=false;await a.go();await b.go();same(a,b);A(!b.s['logs/1']&&b.s['logs/3']);console.log('ok   changes made offline wait, survive a restart, then arrive');
b.s['logs/3']=odo(210);b.y.waiting;T+=5000;a.s['logs/3']=odo(220);a.y.waiting;await a.go();await b.go();await a.go();same(a,b);A.equal(a.s['logs/3'].km,220);
a.s['logs/3']=odo(230);a.y.waiting;T+=5000;b.s['logs/3']=odo(240);b.y.waiting;await a.go();await b.go();await a.go();same(a,b);A.equal(a.s['logs/3'].km,240);console.log('ok   when both phones change one entry, the newest edit wins on both');
a.s['logs/5']=odo(300);a.cut=true;await A.rejects(a.go());a.reopen();await a.go();await b.go();same(a,b);A.equal((await q(U,`select count(*)::int n from docs where id='5'`))[0].n,1);console.log('ok   a cut connection never doubles an entry');
b.s['logs/6']=odo(400);await b.go();a.hook=()=>{a.hook=null;a.s['logs/6b']=odo(410);a.s['logs/3']=odo(250)};await a.go();A.equal(a.s['logs/3'].km,250);A.equal(a.s['logs/6b'].km,410);await b.go();same(a,b);console.log('ok   an entry saved during a sync is kept');
delete a.s['logs/2'];await a.go();A(!(U+P(11)in cloud));await b.go();A(!b.s['logs/2']);a.s['logs/2']=ex(11);await a.go();A.equal(cloud[U+P(11)],'photo');await b.go();same(a,b);console.log('ok   a deleted photo leaves the account, and Undo brings it back');
A.equal(sound('logs','x',{type:'odo',date:'2026-01-01',km:-4}),false);A.equal(sound('logs','x',{...ex(1),files:[{name:'a',mime:'image/jpeg',size:1,path:'../../databases/x.jpg'}]}),false);A.equal(sound('logs','../x',odo(1)),false);A.equal(sound('settings','cover',{url:'https://x/y.jpg'}),false);
await q(U,`insert into docs(coll,id,data,changed) values('logs','evil','{"type":"odo","date":"x"}',5)`);await a.go();A(!a.s['logs/evil']);console.log('ok   damaged or unsafe records are not let in');
const c=phone(V,{'logs/z':odo(1)});c.y.link(V);await c.go();A.deepEqual(Object.keys(c.s),['logs/z']);await a.go();A(!a.s['logs/z']);console.log('ok   accounts never see each other');
b.m[META]='broken';b.reopen();A.equal(b.y.user,null);b.y.link(U);await b.go();same(a,b);console.log('ok   lost sync notes rebuild without loss');
for(let i=0;i<40;i++){const w=[a,b][i%2],k='logs/r'+(i*7%9);if(i%5===4)delete w.s[k];else w.s[k]=odo(1000+i);w.y.waiting;T+=10;if(i%3===0)await w.go().catch(()=>{});if(i%8===7)w.reopen()}await a.go();await b.go();await a.go();same(a,b);console.log('ok   40 mixed edits end the same on both phones');
// 2.7: weak spots found in the review
{const s0=structuredClone(a.s);a.s={'items/oil':{name:'Oil',km:6400}};a.reopen();a.y.relink();A.equal(a.y.waiting,0);await a.go();await b.go();A.equal(hash(a.s),hash(s0));same(a,b);console.log('ok   a phone that lost its log gets it back and never empties the account')}
{const t0=T;T-=9e8;a.s['logs/late']=odo(5000);await a.y.run();a.s['logs/late']=odo(5001);a.y.waiting;await a.y.run();T=t0;await b.go();await a.go();same(a,b);
 b.s['logs/late']=odo(5002);await b.go();await a.go();const t1=T;T-=9e8;a.s['logs/late']=odo(5003);a.y.waiting;await a.y.run();T=t1;await b.go();await a.go();A.equal(b.s['logs/late'].km,5003);same(a,b);console.log('ok   an edit counts even when the phone clock is behind')}
{b.s['logs/full']=odo(6000);await b.go();a.full=true;await A.rejects(a.go());await A.rejects(a.go());a.full=false;await a.go();await b.go();same(a,b);A.equal(a.s['logs/full'].km,6000);console.log('ok   a full phone never sends old data back')}
{await q(U,`update docs set data='{"type":"odo","date":"2026-12-01","km":77}',changed=changed+1 where id='evil'`);await a.go();a.reopen();await a.go();A.equal(a.s['logs/evil'].km,77);await q(U,`insert into docs(coll,id,data,changed) values('logs','new','{"type":"hologram","date":"2026-12-01"}',5)`);await a.go();A(!a.s['logs/new']);A(JSON.parse(a.m[META]).odd);a.reopen();await a.go();A(!a.s['logs/new']);A(JSON.parse(a.m[META]).odd);console.log('ok   records this version cannot read are tried again at each start')}
{const x=phone(U,{'logs/mine':ex(12)});x.F[P(12)]='p';x.y.link(U);const up=x.go().catch(e=>e.message);x.hook=()=>{x.hook=null;x.y.unlink();x.y.link(V)};const r=await up;A.match(String(r),/changed/);A.equal((await q(V,`select count(*)::int n from docs where id='mine'`))[0].n,0);console.log('ok   changing accounts in the middle never sends one log to the other')}
console.log('sync ok');process.exit(0);
