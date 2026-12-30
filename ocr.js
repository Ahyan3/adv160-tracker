// Reads seven-segment digits from part of a photo, entirely on the phone.
import {createWorker,PSM} from 'tesseract.js';
const W={};
const worker=(l,n='')=>W[l+n]??=(async()=>{
  const base=new URL('ocr/',document.baseURI).href;
  const w=await createWorker(l,1,{workerPath:base+'worker.min.js',corePath:base,langPath:base,workerBlobURL:false,gzip:false,cacheMethod:'none'});
  await w.setParameters({user_defined_dpi:'200'});return w;
})().catch(e=>{delete W[l+n];throw e});

// Crop to a fixed height. The cut itself is kept for the next call, because the same box is tried with several light settings in a row.
let kept=null;
function cutOut(src,[x,y,w,h],H,shear,slope){
  const key=[x,y,w,h,H,shear,slope].join();if(kept?.src===src&&kept.key===key)return kept;
  const cw=Math.max(8,Math.round(w*H/h)),t=document.createElement('canvas');t.width=cw;t.height=H;const q=t.getContext('2d',{willReadFrequently:true});
  q.imageSmoothingQuality='high';q.fillStyle='#777';q.setTransform(1,slope,shear,1,-shear*H/2,-slope*cw/2);q.drawImage(src,x-w*.1,y,w*1.2,h,-cw*.1,0,cw*1.2,H);q.setTransform(1,0,0,1,0,0);
  const d=q.getImageData(0,0,cw,H),n=cw*H,L=new Float32Array(n);
  for(let i=0;i<n;i++)L[i]=.3*d.data[i*4]+.59*d.data[i*4+1]+.11*d.data[i*4+2];
  // flatten slow changes in light (glare) by subtracting a wide local mean
  const I=new Float64Array((cw+1)*(H+1));
  for(let j=0;j<H;j++){let r=0;for(let i=0;i<cw;i++){r+=L[j*cw+i];I[(j+1)*(cw+1)+i+1]=I[j*(cw+1)+i+1]+r}}
  return kept={src,key,cw,d,L,I};
}
// Split light from dark, return black digits on white.
function prep(src,box,{invert,grow,H=70,rad=.7,shear=0,slope=0,trim=false,bits=false}){
  const{cw,d,L,I}=cutOut(src,box,H,shear,slope),n=cw*H;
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
  const pad=24,c=document.createElement('canvas');c.width=cw+pad*2;c.height=H+pad*2;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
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
  const full=q=>q.y1-q.y0+1>=D*.8;while(runs.length&&!full(runs[0])){const q=runs.shift();if(q.y1-q.y0>D*.45&&runs[0]?.x0-q.x1<D*.6)return null} // a broken digit in front is not dropped
  while(runs.length&&!full(runs.at(-1)))runs.pop();
  // Digits stand at equal steps, right edge to right edge. A wider step means one in between was lost.
  for(let i=1;i<runs.length;i++)if(runs[i].x1-runs[i-1].x1>D*1.2)return null;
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
  segments.end=runs.at(-1).x1/w;return out||null;
}
const tidy=s=>s.replace(/[^\d.]/g,'').replace(/^\.+|\.+$/g,'');
// [thicken, light-flattening radius, slant]. Small radii drop smears and bubbles; slant matches the panel's lettering.
const SET=[[1,.7,0],[0,.18,0],[1,.18,0],[0,.18,.15],[1,.18,.15],[2,.18,.15],[0,.12,.15],[1,.25,.15],[0,.7,0]];
// One job at a time for each reader, because its settings change between jobs. The two readers work side by side.
const queue=()=>{let tail=Promise.resolve();return f=>(...a)=>{const r=tail.then(()=>f(...a));tail=r.catch(()=>{});return r}},words=queue(),digits=queue();
// Both readers take a moment to load, so the app starts them as soon as a photo is likely.
export const forget=()=>{kept=null};
export const warm=()=>Promise.all([worker('eng'),worker('ssd_int')]).catch(()=>{});

// fix(text) turns raw digits into a valid reading for the field, or null. Returns the best vote.
export const readBox=digits(async(src,box,fix,trim=false)=>{
  const votes={};let w;
  const best=()=>{const r=Object.entries(votes).sort((a,b)=>b[1]-a[1]);return r[0]?{text:r[0][0],score:r[0][1],share:r[0][1]/r.reduce((s,x)=>s+x[1],0),votes}:null};
  const load=async()=>{if(w)return;w=await worker('ssd_int');await w.setParameters({tessedit_char_whitelist:'0123456789.',tessedit_pageseg_mode:PSM.SINGLE_LINE})};
  for(const invert of[true,false]){
    for(const shear of[0,.07,.14,.21])for(const rad of[.7,.25,.18,.12])for(const grow of[0,1]){
      const d=segments(prep(src,box,{invert,grow,rad,shear,trim:true,bits:true})),t=d&&fix(d);if(t)votes[t]=(votes[t]||0)+90;
    }
    await load();
    for(const[grow,rad,shear]of SET){
      const{data}=await w.recognize(prep(src,box,{invert,grow,rad,shear,trim})),t=fix(tidy(data.text));
      if(t)votes[t]=(votes[t]||0)+Math.max(1,data.confidence);
    }
    if(Math.max(0,...Object.values(votes))>250)break; // light digits on dark is the usual panel
  }
  return best();
});
// The quick way: the bars alone, tried over slightly moved boxes and slopes. An answer only when nearly all tries agree.
// Seen from the side, the lower lines sit higher or lower than the words above them say, so the far boxes come last.
const MOVE=[[0,0,1,1],[-.12,-.1,1.05,1.2],[0,.08,1,1],[0,-.08,1,1],[0,0,.93,1]],FAR=[-.35,-.25,-.17,.17,.25,.35].map(b=>[0,b,1,1]);
// Numbers on the panel always end at the same place, the lower ones a little further right than the average. A reading that stops short of it (end, a share of the box) lost its last digits.
export function readBars(src,[x,y,w,h],fix,end=0){
  const votes={},at={},ends={};
  for(const[slope,boxes]of[[0,MOVE],[-.05,MOVE],[.05,MOVE],[0,FAR],[-.05,FAR],[.05,FAR],[-.1,MOVE],[.1,MOVE]]){
    for(const[a,b,c,d]of boxes)for(const shear of[0,.1,.2])for(const rad of[.7,.25,.18,.12]){
      const D=segments(prep(src,[x+a*h,y+b*h,w*c,h*d],{invert:true,grow:0,rad,shear,slope,trim:true,bits:true})),t=D&&(a*h/w+c*segments.end>=end)&&fix(D);if(t){votes[t]=(votes[t]||0)+1;(at[t]??=[]).push(b);(ends[t]??=[]).push(x+a*h+w*c*segments.end)}}
    // A box that cuts digits off gives a part of the number, which speaks for it. A longer one speaks against it.
    const n=t=>t.replace('.',''),l=Object.entries(votes),part=t=>l.reduce((s,o)=>s+(n(t).includes(n(o[0]))?o[1]:0),0);
    const t=l.filter(o=>o[1]>=5).sort((a,b)=>part(b[0])-part(a[0])||b[1]-a[1])[0];
    // Scraps of one or two digits left from a longer number say nothing either way.
    const yes=t&&part(t[0]),no=t&&l.reduce((s,o)=>s+(n(o[0]).length>n(t[0]).length-2&&!n(t[0]).includes(n(o[0]))?o[1]:0),0);
    if(t&&(yes>=12?no<=yes*.1:yes>=6&&!no&&n(t[0]).length>2)&&t[1]>=yes*.2&&!l.some(o=>o[1]>1&&o!==t&&n(o[0]).includes(n(t[0]))))return{text:t[0],votes,sure:true,end:ends[t[0]].reduce((a,b)=>a+b)/t[1],off:at[t[0]].reduce((a,b)=>a+b)/t[1]*h};
  }
  const m=Object.keys(votes).sort((a,b)=>b.length-a.length||votes[b]-votes[a]).find(k=>votes[k]>4);
  return{text:null,votes,off:m?at[m].reduce((a,b)=>a+b)/votes[m]*h:0};
}
// Where the small labels sit for a box drawn tightly around digits: TRIP A and TRIP B above the right end, TOTAL and RANGE above the left.
export const labelZone=([x,y,w,h])=>[[x+w-1.9*h,y-.72*h,3.2*h,.8*h],[x+w-5.6*h,y-.76*h,4.2*h,.86*h]];
// Which number is this? Reads those labels: 'odo', 'a', 'b', 'trip' (A or B unclear), 'range' (distance left on the fuel) or null.
export const readLabel=words(async(src,zones)=>{
  const e=await worker('eng');await e.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT});
  const Z=zones.map(([x,y,w,h])=>{const X=Math.max(0,x),Y=Math.max(0,y);return[X,Y,Math.min(src.width-X,x+w-X),Math.min(src.height-Y,y+h-Y)]}).filter(z=>z[2]>8&&z[3]>8);
  let trip=0,total=0,range=0,a=0,b=0;
  for(const[grow,rad,H,slope]of LAB)for(const z of Z){
    const t=(await e.recognize(prep(src,z,{invert:true,grow,rad,H,slope}))).data.text.toUpperCase();readLabel.raw?.push(t.trim());
    if(/RAN|ANGE|[PR]ANC/.test(t)){range++;if(range>1&&!trip&&!total)return'range';continue}
    const m=t.match(/(?:TR[I1L|][PDRB]?|RIP)\W*(\w?)/);if(m){trip++;if(/[A4]/.test(m[1]))a++;else if(/[B8R]/.test(m[1]))b++}else if(/TO.?AL|TOT|OTA|TAL\b|\bODO/.test(t))total++;
    if((a>1&&!b)||(b>1&&!a)||(total>1&&!trip))break;
  }
  if(range>Math.max(trip,total))return'range';
  return trip>total?(a>b?'a':b>a?'b':'trip'):total>trip?'odo':null;
});
const LAB=[[0,.5,70,0],[0,.3,90,0],[0,.18,90,0],[0,.18,90,.07],[0,.18,90,-.07],[0,.12,110,.07],[0,.12,110,-.07],[1,.5,70,0],[0,.9,50,0],[0,.9,110,0]];
const turn=(src,deg)=>{const c=document.createElement('canvas');c.width=src.width;c.height=src.height;const g=c.getContext('2d');g.fillStyle='#777';g.fillRect(0,0,c.width,c.height);g.translate(c.width/2,c.height/2);g.rotate(deg*Math.PI/180);g.drawImage(src,-c.width/2,-c.height/2);return c};
// Finds the words "AVG CONS." and works out where the numbers under it sit. Tilted photos are straightened: use the returned img.
export const findPanel=words(async(src,stop=()=>false)=>{
  const e=await worker('eng');await e.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT});
  // The panel is usually mid-photo, so look there first, straight and then tilted; the whole frame comes last.
  // Where the two words are, in photo pixels: top left, bottom left and bottom right. box is where pic sits in the photo.
  const look=async(pic,[X,Y,w,h],o,box=[X,Y,w,h],who=e)=>{
    const{data}=await who.recognize(prep(pic,[X,Y,w,h],{invert:true,...o}),{},{blocks:true}),k=box[3]/o.H,at=(q,y)=>[(q-24)*k+box[0],(y-24)*k+box[1]];
    for(const b of data.blocks||[])for(const p of b.paragraphs)for(const l of p.lines){
      const a=l.words.find(q=>/AVG/i.test(q.text)),c=l.words.find(q=>/CONS/i.test(q.text));
      if(a&&c)return[at(a.bbox.x0,a.bbox.y0),at(a.bbox.x0,a.bbox.y1),at(c.bbox.x1,c.bbox.y1)];
    }
  };
  // The middle of the photo, turned and made small in one step, because turning the full photo each time is slow.
  const quick=async([H,rad,grow,deg,m],who)=>{
    const w=src.width*(1-2*m),h=src.height*(1-2*m),k=Math.min(1,H/h),c=document.createElement('canvas');if(H>h*2.1)return;
    c.width=Math.round(w*k);c.height=Math.round(h*k);const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.fillStyle='#777';g.fillRect(0,0,c.width,c.height);
    g.translate(c.width/2,c.height/2);g.rotate(deg*Math.PI/180);g.scale(k,k);g.drawImage(src,-src.width/2,-src.height/2);
    return look(c,[0,0,c.width,c.height],{grow,H,rad},[src.width*m,src.height*m,w,h],who);
  };
  // After two straight looks, tilted ones run two at a time.
  const T=a=>[1200,.05,0,a,.2];let e2=null;
  for(const pair of[[[800,.05,0,0,.2]],[[1000,.05,0,0,.2]],[T(0),T(7)],[T(-7),T(14)],[T(-14),T(21)],[T(-21),T(28)],[T(-28),[1500,.03,0,0,.2]],[[700,.08,0,0,.2],[800,.12,0,0,.1]],[[1800,.03,1,0,0],[2400,.03,0,0,0]]]){
    if(stop())return null;
    if(pair[1]&&!e2){e2=await worker('eng',2);await e2.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT})}
    const F=await Promise.all(pair.map((t,i)=>quick(t,i?e2:e))),i=F.findIndex(Boolean),deg=pair[i]?.[3];let f=F[i];
    const img=f&&deg?turn(src,deg):src;
    if(f){
      // The quick look is rough, and the numbers are placed from these words, so measure them again up close.
      {const[[x,y],,[x1]]=f,u=x1-x;for(const rad of[.5,.25]){const g=await look(img,[Math.max(0,x-.3*u),Math.max(0,y-.35*u),1.6*u,.85*u],{grow:0,H:240,rad});if(g&&Math.abs((g[2][0]-g[0][0])/u-1)<.15){f=g;break}}}
      const[L,A,C]=f;
      // straighten whatever tilt is left, turning the anchor point with the picture
      const d=Math.atan2(C[1]-A[1],C[0]-A[0]),fine=Math.abs(d)>.02,cx=img.width/2,cy=img.height/2,co=Math.cos(d),si=Math.sin(d);
      const [x,y]=fine?[cx+(L[0]-cx)*co+(L[1]-cy)*si,cy-(L[0]-cx)*si+(L[1]-cy)*co]:L,u=Math.hypot(C[0]-A[0],C[1]-A[1]);
      const all=deg-(fine?d*180/Math.PI:0);
      return{img:all?turn(src,all):src,deg:all,at:[x,y,u],avg:[x+.62*u,y+.17*u,.98*u,.52*u],low:[x-.04*u,y+.94*u,1.95*u,.6*u],end:.755,after:e=>(e+.04*u-(x-.04*u))/(1.95*u),label:[[x+1.2*u,y+.76*u,1.05*u,.36*u],[x-.08*u,y+.74*u,1.24*u,.38*u]]};
    }
  }
  return null;
});
// Fuel bars and warning lamps sit at fixed places from the "AVG CONS." label. at = [x, y, width of that label].
const LAMP={abs:[-2.6,2.86],temp:[-.29,2.94],engine:[.47,2.94],tc:[-1,-2.4]};
export function readExtras({img,at:[x,y,u]}){
  const cut=(a,b,w,h,W,H,slope=0)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.setTransform(1,slope,0,1,0,-slope*W/2);g.drawImage(img,x+a*u,y+(b-.3)*u,w*u,(h+.6)*u,0,-.3/h*H,W,(h+.6)/h*H);return g.getImageData(0,0,W,H).data};
  // 100 columns per label width, 2 rows per .05
  const W=230,Hg=42,mean=(L,a,b)=>{let v=0,n=0;a=Math.max(0,Math.round(a));b=Math.min(W,Math.round(b));for(let i=a;i<b;i++,n++)v+=L[i];return n?v/n:0};
  // Find where both closing brackets of the gauge show, above, at and below its middle. Then compare each of the 8 cells with the strip above it.
  let top=0,at=null;
  for(const slope of[0,-.04,.04,-.08,.08]){
    const d=cut(-2.35,1.1,2.3,1.05,W,Hg,slope),rows=[...Array(Hg-2)].map((_,j)=>{const o=new Float32Array(W);for(let q=j;q<j+3;q++)for(let i=0;i<W;i++){const k=(q*W+i)*4;o[i]+=(d[k]+d[k+1])/6}return o});
    for(let j=16;j<Hg-6;j++){const L=[rows[j-4],rows[j],rows[j+3]];
      for(let R=164;R<198;R++){let r=1e9;for(const o of L)r=Math.min(r,mean(o,R,R+3)-mean(o,R+5,R+9),(mean(o,R,R+3)-mean(o,R-6,R-3))*4);if(r<18||r<=top)continue;
        for(let w=15.5;w<=20;w+=.25){const l=R-8*w-7;if(l<4)continue;let e=1e9;for(const o of L)e=Math.min(e,mean(o,l,l+3)-mean(o,l-9,l-4));const v=Math.min(e*2.2,r);if(v>top){top=v;at={j,R,w,d,slope}}}}}
  }
  let bars=null;
  if(at){
    // A lit bar is brighter than the thin gaps on both of its sides. A reflection has no gaps, so it is not counted.
    const{j,R,w,slope}=at,Z=4,d=cut(-2.35,1.1,2.3,1.05,W*Z,Hg*Z,slope),L=new Float32Array(W*Z);
    for(let q=(j-2)*Z;q<(j+3)*Z;q++)for(let i=0;i<W*Z;i++){const k=(q*W*Z+i)*4;L[i]+=(d[k]+d[k+1])/2/(5*Z)}
    const avg=(a,b)=>{let v=0,n=0;for(let i=Math.round(a*Z);i<b*Z;i++,n++)v+=L[i];return v/n},low=x=>{let m=1e9;for(let i=Math.round((x-w*.2)*Z);i<=(x+w*.2)*Z;i++)m=Math.min(m,(L[i]+L[i+1])/2);return m};
    const lit=[...Array(8)].map((_,k)=>{const l=R-(8-k)*w-1;return Math.min(avg(l+w*.3,l+w*.5)-low(l),avg(l+w*.55,l+w*.75)-low(l+w))});
    let n=0;while(n<8&&lit[n]>top*.33)n++;
    if(n&&(n===8||(lit[n]<top*.2&&Math.min(...lit.slice(0,n))>Math.max(...lit.slice(n))*1.8)))bars=n; // the first empty bar must be clearly empty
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
