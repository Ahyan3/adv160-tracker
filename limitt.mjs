// The limits per account, against the real table rules in an in-memory Postgres.
import{PGlite}from'@electric-sql/pglite';import fs from'fs';import A from'assert';
const db=new PGlite(),U='00000000-0000-4000-8000-00000000000a',V='00000000-0000-4000-8000-00000000000b',f=n=>fs.readFileSync('cloud/'+n+'.sql','utf8');
await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.uid',true),'')::uuid$$;
create schema storage;create table storage.buckets(id text,name text,public boolean,file_size_limit int,allowed_mime_types text[]);create table storage.objects(bucket_id text,name text);alter table storage.objects enable row level security;
create function storage.foldername(n text) returns text[] language sql immutable as $$select (string_to_array(n,'/'))[1:array_length(string_to_array(n,'/'),1)-1]$$;
grant usage on schema auth,public,storage to authenticated;grant all on storage.objects to authenticated;insert into auth.users values('${U}'),('${V}')`);
for(const n of['schema','files','limits'])await db.exec(f(n));
const as=async(u,s)=>{await db.exec(`set role authenticated;select set_config('request.uid','${u}',false)`);try{return(await db.query(s)).rows}finally{await db.exec('reset role')}};
const put=(a,b)=>`insert into docs(coll,id,data,changed) select 'logs','x'||g,'{}',1 from generate_series(${a},${b}) g on conflict(user_id,coll,id) do update set data='{"a":1}',changed=excluded.changed`,pic=(u,a,b)=>`insert into storage.objects select 'files','${u}/att/'||g from generate_series(${a},${b}) g`;
await as(U,put(1,10000));await A.rejects(as(U,put(10001,10001)),/full/);await as(U,put(5,5));A.deepEqual((await as(U,`select data from docs where id='x5'`))[0].data,{a:1});await as(V,put(1,3));
for(let i=0;i<5;i++)await as(U,pic(U,i*100+1,i*100+100));await A.rejects(as(U,pic(U,501,501)),/security/);await as(V,pic(V,1,1));await A.rejects(as(V,pic(U,900,900)),/security/);
await as(U,`delete from storage.objects where name='${U}/att/1'`);await as(U,pic(U,502,502));
console.log('limits OK');
