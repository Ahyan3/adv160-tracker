// Attachment files in the app's private folder. Records hold {name,mime,size,path}; only the path ties them together.
import {Filesystem as FS,Directory} from '@capacitor/filesystem';
const DIR='att',directory=Directory.Data;
export const EXT={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','application/pdf':'pdf'};
export const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
export const un64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
export const saveFile=async(bytes,mime)=>{const path=DIR+'/'+crypto.randomUUID()+'.'+EXT[mime];await FS.writeFile({path,directory,data:b64(bytes),recursive:true});return path};
export const loadFile=async path=>un64((await FS.readFile({path,directory})).data);
export const uriOf=async path=>(await FS.getUri({path,directory})).uri;
export const dropFile=path=>FS.deleteFile({path,directory}).catch(()=>{});
export const filesOf=s=>['logs','journal','settings'].flatMap(c=>Object.values(s?.[c]||{})).flatMap(r=>Array.isArray(r?.files)?r.files:[]);
// Removes files that no saved record, safety copy or draft still points to.
export async function sweep(states){
  const keep=new Set(states.flatMap(filesOf).map(f=>f.path));let l;
  try{l=(await FS.readdir({path:DIR,directory})).files}catch{return 0}
  let n=0;for(const f of l)if(f.type==='file'&&!keep.has(DIR+'/'+f.name)){await dropFile(DIR+'/'+f.name);n++}
  return n;
}

const user=m=>Object.assign(Error(m),{user:m}),MAX=10485760;
const bytesOf=async b=>new Uint8Array(await b.arrayBuffer());
// Photos are shrunk to 1600 px and lose their location data. PDFs are kept as they are, up to 10 MB.
export async function addFile(f){
  let mime,u;const top=await bytesOf(f.slice(0,5));
  if(String.fromCharCode(...top)==='%PDF-'){if(f.size>MAX)throw user('That PDF is over 10 MB. Use a smaller one.');mime='application/pdf';u=await bytesOf(f)}
  else{
    let b;try{b=await createImageBitmap(f,{imageOrientation:'from-image'})}catch{throw user('That file is not a photo or PDF this phone can read.')}
    const k=Math.min(1,1600/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0,c.width,c.height);b.close?.();
    mime='image/jpeg';u=await bytesOf(await new Promise((r,j)=>c.toBlob(o=>o?r(o):j(Error('blob')),mime,.82)));
  }
  let path;try{path=await saveFile(u,mime)}catch{throw user('The file could not be saved. Free some phone storage, then try again.')}
  return{name:(f.name||'Photo').slice(0,120),mime,size:u.length,path};
}
export const urlOf=async f=>URL.createObjectURL(new Blob([await loadFile(f.path)],{type:f.mime}));
