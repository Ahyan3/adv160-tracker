// Keeps the website working without internet. build.py fills in the version and the files.
const V='/*V*/',OCR='/*O*/',FILES=/*F*/[];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>/^(app|ocr)-/.test(k)&&k!==V&&k!==OCR).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='go')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url),root=new URL('./',self.location);if(e.request.method!=='GET'||u.origin!==root.origin||!u.pathname.startsWith(root.pathname))return;
  const p=u.pathname.slice(root.pathname.length);
  // The panel reader is large, so it is kept only once it has been used.
  if(p.startsWith('ocr/'))return e.respondWith(caches.open(OCR).then(async c=>{const m=await c.match(u.pathname);if(m)return m;const r=await fetch(e.request);if(r.status===200)c.put(u.pathname,r.clone()).catch(()=>{});return r}));
  e.respondWith(caches.open(V).then(c=>c.match(p||'index.html',{ignoreSearch:true})).then(m=>m||fetch(e.request)));
});
