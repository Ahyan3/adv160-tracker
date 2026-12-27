// Reads seven-segment digits from part of a photo, entirely on the phone.
import {createWorker,PSM} from 'tesseract.js';
const W={};
const worker=l=>W[l]??=(async()=>{
  const base=new URL('ocr/',document.baseURI).href;
  const w=await createWorker(l,1,{workerPath:base+'worker.min.js',corePath:base,langPath:base,workerBlobURL:false,gzip:false,cacheMethod:'none'});
  await w.setParameters({user_defined_dpi:'200'});return w;
})().catch(e=>{delete W[l];throw e});

// Crop to a fixed height, split light from dark, return black digits on white.
function prep(src,[x,y,w,h],{invert,grow,H=70,rad=.7,shear=0,trim=false,bits=false}){
  const s=H/h,cw=Math.max(8,Math.round(w*s)),pad=24,c=document.createElement('canvas');
  c.width=cw+pad*2;c.height=H+pad*2;const g=c.getContext('2d',{willReadFrequently:true});
  g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  const t=document.createElement('canvas');t.width=cw;t.height=H;const q=t.getContext('2d',{willReadFrequently:true});
  q.imageSmoothingQuality='high';q.fillStyle='#777';q.setTransform(1,0,shear,1,-shear*H/2,0);q.drawImage(src,x-w*.1,y,w*1.2,h,-cw*.1,0,cw*1.2,H);q.setTransform(1,0,0,1,0,0);
  const d=q.getImageData(0,0,cw,H),n=cw*H,L=new Float32Array(n);
  for(let i=0;i<n;i++)L[i]=.3*d.data[i*4]+.59*d.data[i*4+1]+.11*d.data[i*4+2];
  // flatten slow changes in light (glare) by subtracting a wide local mean
  const I=new Float64Array((cw+1)*(H+1));
  for(let j=0;j<H;j++){let r=0;for(let i=0;i<cw;i++){r+=L[j*cw+i];I[(j+1)*(cw+1)+i+1]=I[j*(cw+1)+i+1]+r}}
  const R=Math.max(2,H*rad|0),F=new Float32Array(n);let lo=1e9,hi=-1e9;
  for(let j=0;j<H;j++)for(let i=0;i<cw;i++){const a=Math.max(0,i-R),b=Math.min(cw,i+R+1),e=Math.max(0,j-R),f=Math.min(H,j+R+1);
    const m=(I[f*(cw+1)+b]-I[e*(cw+1)+b]-I[f*(cw+1)+a]+I[e*(cw+1)+a])/((b-a)*(f-e)),v=(L[j*cw+i]-m)*(invert?1:-1);F[j*cw+i]=v;lo=Math.min(lo,v);hi=Math.max(hi,v)}
  const hist=new Uint32Array(256),K=255/(hi-lo||1);for(const v of F)hist[(v-lo)*K|0]++;
  let sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];let wb=0,sb=0,best=0,th=128;
  for(let i=0;i<256;i++){wb+=hist[i];if(!wb||wb===n)continue;sb+=i*hist[i];const mb=sb/wb,mf=(sum-sb)/(n-wb),v=wb*(n-wb)*(mb-mf)**2;if(v>best){best=v;th=i}}
  let on=new Uint8Array(n);for(let i=0;i<n;i++)on[i]=(F[i]-lo)*K>th?1:0;
  if(trim){ // drop bits of labels, units and smears cut by the edge of the box
    const seen=new Uint8Array(n);
    for(let s=0;s<n;s++){
      if(!on[s]||seen[s])continue;
      const st=[s],px=[];seen[s]=1;let x0=cw,x1=0,y0=H,y1=0;
      while(st.length){const p=st.pop(),i=p%cw,j=p/cw|0;px.push(p);x0=Math.min(x0,i);x1=Math.max(x1,i);y0=Math.min(y0,j);y1=Math.max(y1,j);
        for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const u=i+a,v=j+b,q=v*cw+u;if(u>=0&&u<cw&&v>=0&&v<H&&on[q]&&!seen[q]){seen[q]=1;st.push(q)}}}
      if((x0<2||y0<2||x1>cw-3||y1>H-3)&&(y1-y0<H*.5||x0<2||x1>cw-3))for(const p of px)on[p]=0;
    }
  }
  for(let k=0;k<grow;k++){const o=new Uint8Array(on);for(let j=0;j<H;j++)for(let i=0;i<cw;i++)if(!on[j*cw+i]&&((i&&on[j*cw+i-1])||(i<cw-1&&on[j*cw+i+1])||(j&&on[(j-1)*cw+i])||(j<H-1&&on[(j+1)*cw+i])))o[j*cw+i]=1;on=o}
  if(bits)return{on,w:cw,h:H};
  for(let i=0;i<n;i++){const v=on[i]?0:255;d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=v;d.data[i*4+3]=255}
  g.putImageData(d,pad,pad);return c;
}
// Decode clean seven-segment digits by checking which bars are lit. Null unless every digit is a real one.
const BARS={abcdef:0,bc:1,abdeg:2,abcdg:3,bcfg:4,acdfg:5,acdefg:6,cdefg:6,abc:7,abcf:7,abcdefg:8,abcdfg:9,abcfg:9};
function segments({on,w,h}){
  const seen=new Uint8Array(w*h),comps=[];
  for(let s=0;s<w*h;s++){if(!on[s]||seen[s])continue;const st=[s],c={px:[],x0:w,x1:0,y0:h,y1:0};seen[s]=1;
    while(st.length){const p=st.pop(),i=p%w,j=p/w|0;c.px.push(p);c.x0=Math.min(c.x0,i);c.x1=Math.max(c.x1,i);c.y0=Math.min(c.y0,j);c.y1=Math.max(c.y1,j);
      for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const u=i+a,v=j+b,q=v*w+u;if(u>=0&&u<w&&v>=0&&v<h&&on[q]&&!seen[q]){seen[q]=1;st.push(q)}}}
    comps.push(c)}
  const keep=comps.filter(c=>Math.max(c.x1-c.x0,c.y1-c.y0)>=h*.13);if(!keep.length)return null;
  const M=new Uint8Array(w*h);for(const c of keep)for(const p of c.px)M[p]=1;
  let runs=[],cur=null;
  for(let i=0;i<=w;i++){let a=-1,b=-1;if(i<w)for(let j=0;j<h;j++)if(M[j*w+i]){if(a<0)a=j;b=j}
    if(a>=0){cur??={x0:i,y0:h,y1:0};cur.x1=i;cur.y0=Math.min(cur.y0,a);cur.y1=Math.max(cur.y1,b)}else if(cur){runs.push(cur);cur=null}}
  const D=Math.max(...runs.map(q=>q.y1-q.y0+1));if(D<h*.3)return null;
  const full=q=>q.y1-q.y0+1>=D*.8;while(runs.length&&!full(runs[0]))runs.shift();while(runs.length&&!full(runs.at(-1)))runs.pop();
  let out='';
  for(const q of runs){
    const W=q.x1-q.x0+1,Q=q.y1-q.y0+1;if(!full(q)||W>D*.85)return null;
    if(W<D*.3){let c=0;for(let j=q.y0;j<=q.y1;j++){let a=0;for(let i=q.x0;i<=q.x1;i++)a|=M[j*w+i];c+=a}if(c<Q*.75)return null;out+='1';continue}
    const lit=(a,b,c,d,vert)=>{const X0=q.x0+a*W|0,X1=Math.ceil(q.x0+b*W),Y0=q.y0+c*Q|0,Y1=Math.ceil(q.y0+d*Q);let n=0;
      if(vert){for(let j=Y0;j<Y1;j++){let v=0;for(let i=X0;i<X1;i++)v|=M[j*w+i];n+=v}return n/(Y1-Y0)}
      for(let i=X0;i<X1;i++){let v=0;for(let j=Y0;j<Y1;j++)v|=M[j*w+i];n+=v}return n/(X1-X0)};
    const f={a:lit(.3,.7,0,.18),b:lit(.7,1,.2,.4,1),c:lit(.7,1,.6,.8,1),d:lit(.3,.7,.82,1),e:lit(0,.3,.6,.8,1),f:lit(0,.3,.2,.4,1),g:lit(.3,.7,.4,.6)};
    let k='';for(const z in f){if(f[z]>.35&&f[z]<.65)return null;if(f[z]>.5)k+=z}
    if(!(k in BARS))return null;out+=BARS[k];
  }
  return out||null;
}
const tidy=s=>s.replace(/[^\d.]/g,'').replace(/^\.+|\.+$/g,'');
// [thicken, light-flattening radius, slant]. Small radii drop smears and bubbles; slant matches the panel's lettering.
const SET=[[1,.7,0],[0,.18,0],[1,.18,0],[0,.18,.15],[1,.18,.15],[2,.18,.15],[0,.12,.15],[1,.25,.15],[0,.7,0]];
// One job at a time: the readers are shared and their settings change between jobs.
let tail=Promise.resolve();const solo=f=>(...a)=>{const r=tail.then(()=>f(...a));tail=r.catch(()=>{});return r};

// fix(text) turns raw digits into a valid reading for the field, or null. Returns the best vote.
export const readBox=solo(async(src,box,fix,trim=false)=>{
  const w=await worker('ssd_int'),votes={};
  await w.setParameters({tessedit_char_whitelist:'0123456789.',tessedit_pageseg_mode:PSM.SINGLE_LINE});
  for(const invert of[true,false]){
    for(const rad of[.7,.25,.18,.12])for(const shear of[0,.07,.14,.21])for(const grow of[0,1]){
      const d=segments(prep(src,box,{invert,grow,rad,shear,trim:true,bits:true})),t=d&&fix(d);if(t)votes[t]=(votes[t]||0)+90;
    }
    for(const[grow,rad,shear]of SET){
      const{data}=await w.recognize(prep(src,box,{invert,grow,rad,shear,trim})),t=fix(tidy(data.text));
      if(t)votes[t]=(votes[t]||0)+Math.max(1,data.confidence);
    }
    if(Math.max(0,...Object.values(votes))>250)break; // light digits on dark is the usual panel
  }
  const r=Object.entries(votes).sort((a,b)=>b[1]-a[1]);
  return r[0]?{text:r[0][0],score:r[0][1],share:r[0][1]/r.reduce((s,x)=>s+x[1],0),votes}:null;
});
// Where the small label sits for a box drawn tightly around digits: just above, at the right end.
export const labelZone=([x,y,w,h])=>[x+w-1.9*h,y-.72*h,3.2*h,.8*h];
// Which number is this? Reads that label: 'odo', 'a', 'b', 'trip' (A or B unclear) or null.
export const readLabel=solo(async(src,[x,y,w,h])=>{
  const e=await worker('eng');await e.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT});
  const X=Math.max(0,x),Y=Math.max(0,y),z=[X,Y,Math.min(src.width-X,w),Math.min(src.height-Y,h)];
  let trip=0,total=0,a=0,b=0;
  for(const[grow,rad,H]of[[0,.5,70],[1,.5,70],[0,.9,50],[0,.3,90],[0,.9,110]]){
    const t=(await e.recognize(prep(src,z,{invert:true,grow,rad,H}))).data.text.toUpperCase();readLabel.raw?.push(t.trim());
    const m=t.match(/(?:TR[I1L|]P?|RIP)\W*(\w?)/);if(m){trip++;if(/[A4]/.test(m[1]))a++;else if(/[B8]/.test(m[1]))b++}else if(/TO.?AL|TOT|OTA|TAL\b|\bODO/.test(t))total++;
  }
  return trip>total?(a>b?'a':b>a?'b':'trip'):total>trip?'odo':null;
});
const turn=(src,deg)=>{const c=document.createElement('canvas');c.width=src.width;c.height=src.height;const g=c.getContext('2d');g.fillStyle='#777';g.fillRect(0,0,c.width,c.height);g.translate(c.width/2,c.height/2);g.rotate(deg*Math.PI/180);g.drawImage(src,-c.width/2,-c.height/2);return c};
// Finds the words "AVG CONS." and works out where the numbers under it sit. Tilted photos are straightened: use the returned img.
export const findPanel=solo(async(src,stop=()=>false)=>{
  const e=await worker('eng');await e.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT});
  // The panel is usually mid-photo, so look there first, straight and then tilted; the whole frame comes last.
  for(const[H,rad,grow,deg,m]of[...[0,7,-7,14,-14,21,-21,28,-28].map(a=>[1200,.05,0,a,.2]),[1500,.03,0,0,.2],[700,.08,0,0,.2],[800,.12,0,0,.1],[1800,.03,1,0,0],[2400,.03,0,0,0]]){
    if(stop())return null;
    const img=deg?turn(src,deg):src,ox=img.width*m,oy=img.height*m,ch=img.height*(1-2*m);
    if(H>ch*2.1)continue;
    const{data}=await e.recognize(prep(img,[ox,oy,img.width*(1-2*m),ch],{invert:true,grow,H,rad}),{},{blocks:true}),k=ch/H;
    for(const b of data.blocks||[])for(const p of b.paragraphs)for(const l of p.lines){
      const a=l.words.find(q=>/AVG/i.test(q.text)),c=l.words.find(q=>/CONS/i.test(q.text));
      if(!a||!c)continue;
      const at=(q,y)=>[(q-24)*k+ox,(y-24)*k+oy],L=at(a.bbox.x0,a.bbox.y0),A=at(a.bbox.x0,a.bbox.y1),C=at(c.bbox.x1,c.bbox.y1);
      // straighten whatever tilt is left, turning the anchor point with the picture
      const d=Math.atan2(C[1]-A[1],C[0]-A[0]),fine=Math.abs(d)>.02,cx=img.width/2,cy=img.height/2,co=Math.cos(d),si=Math.sin(d);
      const [x,y]=fine?[cx+(L[0]-cx)*co+(L[1]-cy)*si,cy-(L[0]-cx)*si+(L[1]-cy)*co]:L,u=Math.hypot(C[0]-A[0],C[1]-A[1]);
      const all=deg-(fine?d*180/Math.PI:0);
      return{img:all?turn(src,all):src,deg:all,at:[x,y,u],avg:[x+.62*u,y+.17*u,.98*u,.52*u],low:[x-.04*u,y+.94*u,1.95*u,.6*u],label:[x+1.2*u,y+.76*u,1.05*u,.36*u]};
    }
  }
  return null;
});
// Fuel bars and warning lamps sit at fixed places from the "AVG CONS." label. at = [x, y, width of that label].
const LAMP={abs:[-2.6,2.86],temp:[-.29,2.94],engine:[.47,2.94],tc:[-1,-2.4]};
export function readExtras({img,at:[x,y,u]}){
  const cut=(a,b,w,h,W,H)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(img,x+a*u,y+b*u,w*u,h*u,0,0,W,H);return g.getImageData(0,0,W,H).data};
  // 100 columns per label width, 2 rows per .05
  const W=230,X=-2.35,d0=cut(X,1.1,2.3,.8,W,32),row=(j,n)=>{const o=new Float32Array(W);for(let i=0;i<W;i++){for(let q=j;q<j+n;q++){const k=(q*W+i)*4;o[i]+=(d0[k]+d0[k+1])/2/n}}return o};
  const mean=(L,a,b)=>{let v=0,n=0;a=Math.max(0,Math.round(a));b=Math.min(W,Math.round(b));for(let i=a;i<b;i++,n++)v+=L[i];return n?v/n:0};
  // Find the row where both closing brackets of the gauge show, then compare each of its 8 cells with the strip above.
  let top=0,at=null;
  for(let j=14;j<25;j++){const on=row(j,3);for(let R=172;R<196;R++){const r=mean(on,R,R+3)-mean(on,R+5,R+9);if(r<18||r<=top)continue;for(let w=16;w<=18;w+=.25){const l=R-8*w-7,e=mean(on,l,l+3)-mean(on,l-9,l-4);if(Math.min(e*2.2,r)>top){top=Math.min(e*2.2,r);at={j,R,w}}}}}
  let bars=null;
  if(at){
    // the darker part of the strip above, because "km/h" is printed there
    const{j,R,w}=at,px=(a,b,y0,y1,f)=>{const v=[];for(let q=Math.max(0,y0);q<y1;q++)for(let i=Math.round(a);i<b;i++){const k=(q*W+i)*4;v.push((d0[k]+d0[k+1])/2)}return v.sort((m,n)=>m-n)[v.length*f|0]};
    const lit=[...Array(8)].map((_,k)=>{const a=R-(8-k)*w-1+w*.3,b=a+w*.4;return px(a,b,j,j+3,.5)-px(a,b,j-13,j-7,.3)});
    let n=0;while(n<8&&lit[n]>top*.33)n++;
    if(n&&(n===8||(lit[n]<top*.12&&Math.min(...lit.slice(0,n))>Math.max(...lit.slice(n)))))bars=n; // the first empty bar must be clearly empty
  }
  const lamps=[];
  for(const k in LAMP){
    const[a,b]=LAMP[k],d=cut(a-.36,b-.36,.72,.72,48,48);let n=0;
    for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],l=d[i+2],m=Math.max(r,g,l),s=m-Math.min(r,g,l);if(r===m&&m>170&&s>m*.6&&g<r*.92)n++}
    if(n>48*48*.03)lamps.push(k);
  }
  return{bars,lamps};
}
export const _prep=prep;
