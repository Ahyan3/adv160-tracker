// Test access to the browser stand-in for the phone's file storage.
exports.disk=p=>({
 all:()=>p.evaluate(()=>new Promise((k,x)=>{const q=indexedDB.open('Disc');q.onerror=x;q.onsuccess=()=>{const g=q.result.transaction('FileStorage').objectStore('FileStorage').getAll();g.onsuccess=()=>{q.result.close();k(g.result.map(e=>({path:e.path,type:e.type,content:e.content})))}}})),
 put:(path,content)=>p.evaluate(([path,content])=>new Promise((k,x)=>{const q=indexedDB.open('Disc');q.onerror=x;q.onsuccess=()=>{const t=q.result.transaction('FileStorage','readwrite'),s=t.objectStore('FileStorage'),d=path.slice(0,path.lastIndexOf('/'));s.put({path:'/DATA',folder:'',type:'directory',size:0,ctime:1,mtime:1});s.put({path:d,folder:'/DATA',type:'directory',size:0,ctime:1,mtime:1});s.put({path,folder:d,type:'file',size:content.length,ctime:1,mtime:1,content});t.oncomplete=()=>{q.result.close();k()}}}),[path,content])});
exports.att=async p=>(await exports.disk(p).all()).filter(e=>e.type==='file'&&e.path.startsWith('/DATA/att/'));
exports.zipOf=async p=>{const f=(await exports.disk(p).all()).filter(e=>/^\/CACHE\/adv160/.test(e.path));if(f.length!==1)throw Error('zips '+f.length);return{name:f[0].path.split('/').pop(),buffer:Buffer.from(f[0].content,'base64')}};
exports.share=p=>p.addInitScript(()=>{navigator.share=async()=>{};navigator.canShare=()=>true});
