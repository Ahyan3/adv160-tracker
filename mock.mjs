// A stand-in for the online service: real table rules in an in-memory Postgres, simple versions of login and files.
import{PGlite}from'@electric-sql/pglite';import fs from'fs';import http from'http';import{randomUUID as uid}from'crypto';
export async function mock(port){
  const db=new PGlite();await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.uid',true),'')::uuid$$;grant usage on schema auth,public to authenticated,anon`);await db.exec(fs.readFileSync(new URL('./cloud/schema.sql',import.meta.url),'utf8'));
  const M={users:{},files:{},mail:[],down:false,auto:false,log:[]},toks={},ref={},codes={};let lock=Promise.resolve();
  M.sql=(u,s,a)=>lock=lock.catch(()=>{}).then(async()=>{await db.exec(`set role ${u?'authenticated':'anon'};select set_config('request.uid','${u||''}',false)`);try{return(await db.query(s,a)).rows}finally{await db.exec('reset role')}});
  const J=x=>Buffer.from(JSON.stringify(x)).toString('base64url'),pub=u=>({id:u.id,aud:'authenticated',role:'authenticated',email:u.email,identities:[{id:u.id}],app_metadata:{},user_metadata:{},created_at:'2026-01-01T00:00:00Z'});
  const sess=u=>{const t=J({alg:'HS256',typ:'JWT'})+'.'+J({sub:u.id,exp:Math.floor(Date.now()/1000)+3600,n:uid()})+'.c2ln',r=uid();toks[t]=u.id;ref[r]=u;return{access_token:t,refresh_token:r,token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user:pub(u)}};
  const send=(u,kind,to)=>{const c=uid();codes[c]=u;M.mail.push({to:u.email,kind,url:to+(to.includes('?')?'&':'?')+'code='+c})};
  M.srv=http.createServer(async(q,s)=>{
    const b=[];for await(const c of q)b.push(c);const raw=Buffer.concat(b),U=new URL(q.url,'http://x'),p=U.pathname,g=U.searchParams;
    const out=(n,x,h={})=>{s.writeHead(n,{'access-control-allow-origin':'*','access-control-allow-headers':'*, authorization, apikey, content-type, prefer, x-client-info, x-supabase-api-version, x-upsert, cache-control, accept-profile, content-profile','access-control-allow-methods':'*, DELETE, PUT, PATCH','content-type':'application/json',...h});s.end(x===undefined?'':Buffer.isBuffer(x)?x:JSON.stringify(x))},no=(n,code,msg)=>out(n,{code:n,error_code:code,msg:msg||code},{'x-supabase-api-version':'2024-01-01'});
    if(q.method==='OPTIONS')return out(204);if(M.down)return q.socket.destroy();M.log.push(q.method+' '+p);
    try{
      const js=()=>JSON.parse(raw.toString()||'{}'),me=toks[(q.headers.authorization||'').slice(7)],by=e=>Object.values(M.users).find(u=>u.email===e?.toLowerCase());
      if(p==='/auth/v1/signup'){const d=js(),o=by(d.email);if(o?.ok)return M.auto?no(422,'user_already_exists'):out(200,{...pub(o),identities:[]});const u={id:uid(),email:d.email.toLowerCase(),pw:d.password,ok:M.auto};M.users[u.id]=u;await db.query('insert into auth.users values($1)',[u.id]);if(M.auto)return out(200,sess(u));send(u,'confirm',g.get('redirect_to'));return out(200,pub(u))}
      if(p==='/auth/v1/recover'){const u=by(js().email);if(M.auto)return no(400,'email_address_not_authorized');if(u)send(u,'reset',g.get('redirect_to'));return out(200,{})}
      if(p==='/auth/v1/token'){const d=js(),t=g.get('grant_type');
        if(t==='password'){const u=by(d.email);if(!u||u.pw!==d.password)return no(400,'invalid_credentials');if(!u.ok)return no(400,'email_not_confirmed');return out(200,sess(u))}
        if(t==='pkce'){const u=codes[d.auth_code];if(!u||!d.code_verifier)return no(404,'flow_state_not_found');delete codes[d.auth_code];u.ok=true;return out(200,sess(u))}
        const u=ref[d.refresh_token];return u&&M.users[u.id]?out(200,sess(u)):no(400,'refresh_token_not_found')}
      if(p==='/auth/v1/logout')return out(204);
      if(p==='/auth/v1/user'){const u=M.users[me];if(!u)return no(403,'user_not_found');if(q.method==='PUT'){const d=js();if(d.password===u.pw)return no(422,'same_password');u.pw=d.password}return out(200,pub(u))}
      if(p==='/rest/v1/docs'){
        if(q.method==='GET')return out(200,await M.sql(me,'select coll,id,data,deleted,changed::float8 changed,rev::float8 rev from docs where rev>$1 order by rev limit $2',[+g.get('rev').slice(3),+g.get('limit')]));
        for(const r of js())await M.sql(me,'insert into docs(coll,id,data,deleted,changed) values($1,$2,$3,$4,$5) on conflict(user_id,coll,id) do update set data=excluded.data,deleted=excluded.deleted,changed=excluded.changed',[r.coll,r.id,r.data,r.deleted,r.changed]);return out(201)}
      if(p==='/rest/v1/rpc/delete_account'){await M.sql(me,'select delete_account()');delete M.users[me];return out(204)}
      const mine=f=>me&&f.split('/')[0]===me;
      if(p==='/storage/v1/object/list/files'){const x=js().prefix;return out(200,!mine(x)?[]:Object.keys(M.files).filter(k=>k.startsWith(x+'/')).map(k=>({name:k.slice(x.length+1),id:k})))}
      if(p==='/storage/v1/object/files'&&q.method==='DELETE'){const l=js().prefixes.filter(k=>mine(k)&&M.files[k]);for(const k of l)delete M.files[k];return out(200,l.map(name=>({name})))}
      const f=/^\/storage\/v1\/object\/(?:authenticated\/)?files\/(.+)$/.exec(p)?.[1];
      if(f){if(!mine(f))return out(400,{statusCode:'403',error:'Unauthorized',message:'new row violates row-level security policy'});if(q.method==='GET')return M.files[f]?out(200,M.files[f],{'content-type':'image/jpeg'}):out(400,{statusCode:'404',error:'not_found',message:'Object not found'});
        if(M.files[f])return out(400,{statusCode:'409',error:'Duplicate',message:'The resource already exists'});const i=raw.indexOf('\r\n\r\n',raw.indexOf('filename'));M.files[f]=/multipart/.test(q.headers['content-type'])?raw.subarray(i+4,raw.lastIndexOf('\r\n--')):raw;return out(200,{Key:'files/'+f,Id:uid()})}
      out(404,{message:'no route '+p});
    }catch(e){out(500,{message:String(e.message)})}
  }).listen(port);return M;
}
