# Run by build.py last: wording, the site's own files, and the offline list.
# A website is also opened on computers, so "this phone" becomes "this device", in the Filipino list as well.
SWAP=[('his phone','his device'),('other phones','other devices'),('another phone','another device'),('lost or new phone','lost or new device'),('a phone is still','a device is still'),(' some phone storage',' some storage'),('save it in your phone','save it in your browser'),
('phone na ito','device na ito'),('ibang phone','ibang device'),('iba mong phone','iba mong device'),('storage sa phone','storage sa device'),('may phone na','may device na'),('i-save sa phone','i-save sa browser'),('mapalitan ang phone','mapalitan ang device')]
for n in('index.html','native.js'):
    t=(w/n).read_text()
    for a,b in SWAP:t=t.replace(a,b)
    (w/n).write_text(t)
for f in('tab.html','manifest.webmanifest','icon-192.png','icon-512.png','preview.png','wordmark.svg'):shutil.copy('web/'+f,w)
def tag(l):
    h=hashlib.sha256()
    for f in l:h.update(str(f.relative_to(w)).encode()+f.read_bytes())
    return h.hexdigest()[:12]
files=sorted(f for f in w.iterdir() if f.is_file() and f.name not in('preview.png',))
t=open('web/sw.js').read()
for a,b in(("/*V*/",'app-'+tag(files)),("/*O*/",'ocr-'+tag(sorted(o.iterdir()))),("/*F*/[]",json.dumps([f.name for f in files]))):
    assert t.count(a)==1,a;t=t.replace(a,b)
(w/'sw.js').write_text(t)
