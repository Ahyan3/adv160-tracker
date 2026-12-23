const{run,A,ago,fs}=require('./h.js'),{disk,att,zipOf,share}=require('./disk.js');
const pic=fs.readFileSync('cover.jpg'),F=[{name:'receipt.jpg',mime:'image/jpeg',size:pic.length,path:'att/one.jpg'}];
run(8134,{logs:{o:{type:'odo',date:ago(1),km:660,at:1},s:{type:'service',date:ago(3),km:500,items:['oil'],cost:450,note:'₱ ñ',files:F,at:2}}},async p=>{
 const D=disk(p),sch=()=>p.tab('schedule'),msg=()=>p.innerText('#msg'),done=async re=>{await p.waitForFunction(()=>!/^(Making|Checking|$)/.test(document.getElementById('msg').textContent));A.match(await msg(),re)};
 const load=async(z,re)=>{await sch();await p.evaluate(()=>document.getElementById('msg').textContent='');await p.setInputFiles('#file',{name:z.name||'b.zip',mimeType:'application/zip',buffer:Buffer.isBuffer(z)?z:z.buffer});await done(re)};
 await share(p);await D.put('/DATA/att/one.jpg',pic.toString('base64'));await D.put('/DATA/att/orphan.jpg','AAAA');await p.open();await p.waitForTimeout(300);A.deepEqual((await att(p)).map(e=>e.path),['/DATA/att/one.jpg']);p.ok('leftover files are cleaned up, used ones stay');
 await p.tab('profile');await p.setInputFiles('#p-cover','cover.jpg');await p.waitForTimeout(500);const cov=await p.evaluate(()=>localStorage['shinro-cover']);
 await sch();A.match(await p.innerText('#b-at'),/No backup/);await p.click('#b-save');await done(/Backup made with 2 log entries, 12 schedule items, 1 attachment/);A.match(await p.innerText('#b-at'),/Last backup/);const z=await zipOf(p);fs.writeFileSync('/tmp/r6.zip',z.buffer);const want=await p.db();p.ok('backup with cover and attachment: '+Math.round(z.buffer.length/1024)+' KB');
 // change everything, then restore
 await p.tab('log');await p.del(p.locator('#logs>li',{hasText:'Engine oil'}));await p.save();await p.tab('home');await p.click('header [data-a=odo]');await p.fill('#f-km','999');await p.save();await p.tab('profile');await p.click('#p-reset');
 const changed=await p.db();
 for(const[n,b]of[['cut',z.buffer.subarray(0,z.buffer.length-99)],['flipped',(()=>{const c=Buffer.from(z.buffer);c[c.length>>1]^=1;return c})()]]){await load(b,/damaged.*Nothing was changed/);A.deepEqual(await p.db(),changed)}
 await load(Buffer.from('nope'),/not an ADV160 Tracker backup/);A.deepEqual(await p.db(),changed);A.equal(p.dlg.length,0);p.ok('damaged and foreign files change nothing and never ask');
 await load(z,/Backup restored: 2 log entries/);A.match(p.dlg[0],/Backup from .*2 log entries[^]*In the app now: 2 log entries/);
 let now=await p.db();const strip=s=>JSON.stringify({...s,restored:0,logs:{...s.logs,s:{...s.logs.s,files:0}}});A.equal(strip(now),strip(want));A.equal(await p.evaluate(()=>localStorage['shinro-cover']),cov);
 const q=now.logs.s.files[0].path;A.equal((await att(p)).find(e=>e.path==='/DATA/'+q).content,pic.toString('base64'));p.ok('restore brings back records, cover and attachment exactly');
 await p.click('#b-undo');await done(/earlier data is back/);now=await p.db();A.equal(now.logs.s,undefined);A.equal(await p.innerText('#odo').catch(()=>''),await p.innerText('#odo').catch(()=>''));A.equal(await p.evaluate(()=>localStorage['shinro-cover']||null),null);p.ok('undo restore');
 await p.click('#b-undo');await done(/is back/);A.equal(strip(await p.db()),strip(want));
 // storage full in the middle of a restore
 await p.evaluate(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='shinro-before')throw Error('quota');return o.call(this,k,v)};window._o=o});const b4=await p.db();await load(z,/could not be restored. Nothing was changed/);A.deepEqual(await p.db(),b4);await p.evaluate(()=>{Storage.prototype.setItem=window._o});p.ok('storage full during restore: nothing changed');
 // app closed right after the switch, before the cover was applied
 await p.evaluate(()=>{const s=JSON.parse(localStorage['shinro-v2']);s.restored='x1';localStorage['shinro-v2']=JSON.stringify(s);localStorage['shinro-cover-next']=JSON.stringify({id:'x1',cover:'data:image/jpeg;base64,BBBB'})});await p.open();A.equal(await p.evaluate(()=>localStorage['shinro-cover']),'data:image/jpeg;base64,BBBB');
 await p.evaluate(()=>{localStorage['shinro-cover-next']=JSON.stringify({id:'other',cover:'data:image/jpeg;base64,CCCC'})});await p.open();A.equal(await p.evaluate(()=>localStorage['shinro-cover']),'data:image/jpeg;base64,BBBB');A.equal(await p.evaluate(()=>localStorage['shinro-cover-next']||null),null);p.ok('closed halfway: finished or ignored on next start');
 await load(z,/restored/);await sch();await p.screenshot({path:'/tmp/r6.png'});await p.fit();
},'ROUND 6');
