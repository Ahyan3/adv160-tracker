// The Home bike: a 3D ADV160 that turns all the way around, zooms, takes any paint color and has wheels that spin.
// The shape is our own, drawn in model/bike.py and packed in bike3d.bin. Units are those of the side picture, 840 by 570.
import{MATS,PARTS3}from'./bike3d.js';
import{SPOTS}from'./bike.js';
export const ZOOM=4,HOME=-26;
const W=840,H=570,CAM=2300,PITCH=.12,FIT=.91,DOWN=6;
const WH={fw:[724.2,448.2,112],rw:[151.3,458.5,102]}; // wheels: x, y, radius
const rad=d=>d*Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>((a+180)%360+360)%360-180;
// Where a point of the bike lands on screen, in picture units. z is towards the rider's right, which is the side you see at 0 degrees.
export function project(x,y,z,{yaw=0,zoom=1,px=0,py=0}){
  const c=Math.cos(rad(yaw)),s=Math.sin(rad(yaw)),X=x-W/2,Y=y-H/2,X2=X*c+z*s,Z=-X*s+z*c,cp=Math.cos(PITCH),sp=Math.sin(PITCH),Y2=Y*cp+Z*sp,Z2=Z*cp-Y*sp,k=CAM/(CAM-Z2)*FIT*(1-.1*Math.abs(s));
  return[X2*k*zoom+px+W/2,(Y2*k+DOWN-22*Math.abs(s))*zoom+py+H/2,Z2];
}
const NM=Object.keys(MATS).length,MI=Object.fromEntries(Object.keys(MATS).map((k,i)=>[k,i]));
const VS=`attribute vec3 p;attribute vec3 n;attribute vec2 e;uniform vec4 v;uniform vec4 w;uniform vec2 b;uniform vec4 C[${NM}];uniform vec3 M[${NM}];
varying vec3 N;varying vec3 Q;varying vec4 c;varying vec3 m;varying float a;varying float id;
void main(){vec3 q=p*.025,k=n;if(w.w>0.){float s=sin(w.z),o=cos(w.z);vec2 d=q.xy-w.xy;q.xy=w.xy+vec2(d.x*o-d.y*s,d.x*s+d.y*o);k.xy=vec2(k.x*o-k.y*s,k.x*s+k.y*o);}
q.y+=b.x+b.y*q.x/420.;float o=cos(v.x),s=sin(v.x),cp=${Math.cos(PITCH).toFixed(5)},sp=${Math.sin(PITCH).toFixed(5)};
q=vec3(q.x*o+q.z*s,q.y,-q.x*s+q.z*o);q=vec3(q.x,q.y*cp+q.z*sp,q.z*cp-q.y*sp);k=vec3(k.x*o+k.z*s,k.y,-k.x*s+k.z*o);k=vec3(k.x,k.y*cp+k.z*sp,k.z*cp-k.y*sp);
float g=${CAM}./(${CAM}.-q.z)*${FIT}*(1.-.1*abs(s));gl_Position=vec4((q.x*g*v.y+v.z)/420.,-((q.y*g+${DOWN}.-22.*abs(s))*v.y+v.w)/285.,-q.z/1200.,1.);
int i=int(e.x+.5);c=C[i];m=M[i];a=e.y/255.;a*=a;N=vec3(k.x,-k.y,k.z);Q=vec3(q.x,-q.y,q.z);id=e.x;}`;
// Light: a studio with a big soft lamp above, one on each side and a dark floor. Everything stays still while the bike turns.
const FS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 N;varying vec3 Q;varying vec4 c;varying vec3 m;varying float a;varying float id;uniform vec4 g;
float box(vec3 d,vec3 o,vec3 u,vec3 v,vec2 h,float s){float k=dot(d,o);if(k<.02)return 0.;vec2 q=abs(vec2(dot(d,u),dot(d,v))/k)-h;vec2 t=smoothstep(vec2(s),vec2(-s),q);return t.x*t.y;}
vec3 env(vec3 d,float r){float s=.03+r*1.1,f=1./(1.+r*2.2);
vec3 e=mix(vec3(.16,.17,.18),vec3(.50,.56,.62),smoothstep(-.25-r*.6,.12+r*.6,d.y));e=mix(e,vec3(.24,.29,.34),smoothstep(.1,.95,d.y)*(1.-r*.6));
e+=vec3(3.1,3.1,3.05)*f*box(d,vec3(0.,.94,.34),vec3(1.,0.,0.),vec3(0.,-.34,.94),vec2(1.5,.34),s);
e+=vec3(2.1,2.15,2.25)*f*box(d,vec3(-.80,.33,.5),vec3(.53,0.,.848),vec3(0.,1.,0.),vec2(.26,.62),s);
e+=vec3(1.5,1.45,1.35)*f*box(d,vec3(.86,.25,.44),vec3(-.455,0.,.89),vec3(0.,1.,0.),vec2(.16,.7),s);return e;}
void main(){
if(g.x>.5){float k=1.-a;gl_FragColor=vec4(0.,0.,0.,clamp(k*k*1.25+k*.18,0.,.86)*g.z);return;}
vec3 n=normalize(N),v=normalize(vec3(0.,0.,${CAM}.)-Q);float nv=dot(n,v);if(nv<-.12){n=-n;nv=-nv;}nv=max(nv,.02);
float r=m.y,ao=a;vec3 F=mix(vec3(.04),c.rgb,m.x),R=reflect(-v,n);
float fr=pow(1.-nv,5.);vec3 k=F+(max(vec3(1.-r),F)-F)*fr;
float l1=max(dot(n,vec3(-.30,.78,.55)),0.),l2=max(dot(n,vec3(.62,.30,.72)),0.),up=n.y*.5+.5;
vec3 D=vec3(1.,.985,.96)*l1*.86+vec3(.80,.88,1.)*l2*.34+mix(vec3(.17,.17,.17),vec3(.46,.50,.55),up);
float so=clamp(pow(nv+ao,1.4)-1.+ao,0.,1.);so=mix(so,1.,.08);
vec3 o=c.rgb*(1.-m.x)*D*ao*(.35+.65*sqrt(ao))+env(R,r)*k*so*(r>.45?.55:1.);
if(m.z>0.)o+=env(R,.02)*(.04+.96*fr)*m.z*so*.9;
float t=1.;if(id>${MI.lamp-.5}&&id<${MI.lamp+.5})o+=vec3(.55,.6,.66)*(.35+g.y*2.4);
if(id>${MI.red-.5}&&id<${MI.red+.5})o+=vec3(.16,.002,.004)*(.6+g.y);
if(id>${MI.glass-.5}&&id<${MI.glass+.5}){float q=.04+.96*fr;vec3 x=env(R,.02);t=clamp(.16+q*1.2+dot(x,vec3(.012)),0.,.8);o=vec3(.05,.06,.07)*.5+x*(q+.015);}
o*=1.02;o=(o*(2.51*o+.03))/(o*(2.43*o+.59)+.14);o=pow(clamp(o,0.,1.),vec3(1./2.2));gl_FragColor=vec4(o*t,t);}`;
// bike3d.bin: counts, then each column as differences, split into low and high bytes so that the app package stays small.
export function unpack(buf){
  const h=new Uint32Array(buf.slice(0,8)),nv=h[0],ni=h[1],u=new Uint8Array(buf);let at=8;const un=x=>x&1?-((x+1)>>1):x>>1;
  const V=new ArrayBuffer(nv*12),p=new Int16Array(V),b=new Int8Array(V),e=new Uint8Array(V),I=new Uint32Array(ni);
  for(let c=0;c<6;c++){let s=0;for(let i=0;i<nv;i++){s+=un(u[at+i]|u[at+nv+i]<<8);if(c<3)p[i*6+c]=s;else b[i*12+5+c]=s}at+=2*nv}
  for(let i=0;i<nv;i++){e[i*12+7]=u[at+i];e[i*12+6]=u[at+nv+i]}at+=2*nv; // place, material and shade, normal
  let hi=0;for(let i=0;i<ni;i++){const x=hi-un(u[at+i]|u[at+ni+i]<<8|u[at+2*ni+i]<<16);I[i]=x;if(x>=hi)hi=x+1}
  return{V,I,nv,ni};
}
const load=u=>new Promise((k,x)=>{const m=new Image;m.onload=()=>k(m);m.onerror=x;m.src=u});
const lin=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255)**2.2);
function gfx(cv,D){
  const o={alpha:true,antialias:true,premultipliedAlpha:true},gl=cv.getContext('webgl2',o)||cv.getContext('webgl',o);if(!gl||!(window.WebGL2RenderingContext&&gl instanceof WebGL2RenderingContext)&&!gl.getExtension('OES_element_index_uint'))return null;
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x};
  const P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,VS));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));gl.useProgram(P);
  const U=n=>gl.getUniformLocation(P,n),u={v:U('v'),w:U('w'),b:U('b'),g:U('g'),C:U('C'),M:U('M')};
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,D.V,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,D.I,gl.STATIC_DRAW);
  for(const[n,c,t,norm,off]of[['p',3,gl.SHORT,false,0],['e',2,gl.UNSIGNED_BYTE,false,6],['n',3,gl.BYTE,true,8]]){const a=gl.getAttribLocation(P,n);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,c,t,norm,12,off)}
  const L=Object.values(MATS),C=new Float32Array(L.flatMap(m=>[m[0],m[1],m[2],1])),M=new Float32Array(L.flatMap(m=>[m[3],m[4],m[5]]));gl.uniform3fv(u.M,M);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const S={};let at=0;for(const[n,c]of PARTS3){S[n]=[at,c];at+=c}
  const put=(k,c)=>C.set(c,MI[k]*4),part=n=>gl.drawElements(gl.TRIANGLES,S[n][1],gl.UNSIGNED_INT,S[n][0]*4);
  return{
    // Light paint gets the silver lower trim and dark lettering of the white bike, darker paint the black trim and white lettering.
    color(h){const c=lin(h),t=c[0]*.3+c[1]*.59+c[2]*.11,w=t>.5;put('paint',c.map(x=>Math.min(x,.80)));put('trim',w?[.42,.43,.44]:[.035,.036,.038]);put('deco',w?[.03,.03,.035]:[.75,.75,.75]);gl.uniform4fv(u.C,C)},
    draw(s,spin,bob,lit){
      gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform4f(u.v,rad(s.yaw),s.zoom,s.px,s.py);
      gl.uniform2f(u.b,0,0);gl.uniform4f(u.w,0,0,0,0);gl.depthMask(false);gl.uniform4f(u.g,1,0,1,0);part('ground');gl.depthMask(true);gl.uniform4f(u.g,0,lit,1,0);
      for(const q in WH){const[x,y,r]=WH[q];gl.uniform4f(u.w,x-W/2,y-H/2,spin*112/r%(Math.PI*2),1);part(q)}
      gl.uniform4f(u.w,0,0,0,0);gl.uniform2f(u.b,bob,bob*.6);part('body');gl.depthMask(false);part('glass');gl.depthMask(true);
    },
  };
}
// el: the stage. Its first canvas holds the painted flat picture, which stays as the fallback.
export function ride(el,{calm,changed,ready}){
  // on(): the 3D bike is shown. Otherwise it is the side picture, which zooms and spins its wheels but does not turn.
  const on=()=>!!G&&!el.classList.contains('pic'),home=()=>own()||!on()?0:HOME,S={yaw:0,zoom:1,px:0,py:0},flat=el.querySelector('canvas'),pins=el.querySelector('.pins'),svg=el.querySelector('svg'),img=el.querySelector('img');
  let drag=null,G=null,cv=null,paint='#a3966c',lit=0,glide=0,mode='',pc=null,art=null,spin=0,speed=0,seen=false,raf=0,last=0,still=false,clock=0;
  try{still=localStorage.getItem('shinro-still')==='1'}catch{}
  const own=()=>el.classList.contains('own'),bare=()=>el.classList.contains('bare'),turned=()=>Math.abs(wrap(S.yaw-home()))>.5||S.zoom>1.01,moving=()=>!still&&!calm()&&!bare();
  function fit(){
    S.yaw=own()?clamp(S.yaw,-35,35):on()?wrap(S.yaw):0;S.zoom=clamp(S.zoom,1,ZOOM);const m=S.zoom-1;S.px=clamp(S.px,-W/2*m,W/2*m);S.py=clamp(S.py,-H/2*m,H/2*m);
  }
  function place(){
    const w=el.clientWidth/W,t=turned();el.classList.toggle('turned',t);el.classList.toggle('zoomed',S.zoom>1.01);el.style.touchAction=S.zoom>1.01?'none':'pan-y';
    if(own()){const f=t?`perspective(900px) translate(${S.px*w}px,${S.py*w}px) scale(${S.zoom}) rotateY(${S.yaw}deg)`:'';img.style.transform=pins.style.transform=f;for(const b of pins.children)b.style.translate=''}
    else{
      img.style.transform=pins.style.transform='';svg.style.transform=flat.style.transform=pc.style.transform=S.zoom>1.01&&!on()?`translate(${S.px*w}px,${S.py*w}px) scale(${S.zoom})`:'';svg.classList.toggle('away',on());
      // each dot sits on its part; it fades when the part is on the far side
      const L=[...pins.children].map(b=>{const x=parseFloat(b.style.left)*8.4,y=parseFloat(b.style.top)*5.7,at=on()&&SPOTS[b.dataset.z];if(!at)return{b,x,y,q:[x+(x-W/2)*(S.zoom-1)+S.px,y+(y-H/2)*(S.zoom-1)+S.py]};
        return{b,x,y,at,q:project(...at,S),far:Math.abs(at[2])>40&&Math.cos(rad(S.yaw))*Math.sign(at[2])<-.05}});
      // dots that would cover each other move apart, so that each one can be tapped
      if(on()&&w){const near=L.filter(o=>o.at&&o.b.offsetWidth),gap=38/w;for(let n=0;n<8;n++)for(const a of near)for(const o of near)if(a!==o){let dx=o.q[0]-a.q[0],dy=o.q[1]-a.q[1];const d=Math.hypot(dx,dy);if(d>=gap)continue;if(d<1){dx=0;dy=1}const k=(gap-d)/2/(d<1?1:d);a.q[0]-=dx*k;a.q[1]-=dy*k;o.q[0]+=dx*k;o.q[1]+=dy*k}}
      for(const{b,x,y,q,far}of L){b.toggleAttribute('data-far',!!far);b.style.zIndex=far?0:1;b.style.translate=`${(q[0]-x)*w}px ${(q[1]-y)*w}px`}
    }
    changed?.({turned:t,flat:!on()&&!own(),still:still||calm(),yaw:S.yaw,zoom:S.zoom});
  }
  function frame(now){
    raf=0;const box=document.querySelector('dialog[open]'),go=moving()&&seen&&!document.hidden&&!box,dt=Math.min(.1,(now-last)/1000);
    if(go&&!glide&&!drag&&now-last<30){raf=requestAnimationFrame(frame);return} // about 30 pictures a second is enough and saves battery
    last=now;speed+=((go?1:0)-speed)*Math.min(1,dt*2.2);if(!go&&(speed<.02||!seen||document.hidden||box))speed=0;
    spin=(spin+dt*speed*5.2)%(Math.PI*2*112*102);clock+=dt*speed;el.classList.toggle('going',go&&speed>.1);
    if(Math.abs(glide)>4&&!drag){S.yaw+=glide*dt;glide*=Math.exp(-dt*4);fit();place()}else if(!drag)glide=0;
    lit=Math.max(0,lit-dt/1.6);const bob=(Math.sin(clock*7)*.9+Math.sin(clock*11.3)*.6)*speed;if(own());else if(on())G.draw(S,spin,bob,Math.min(1,lit*3));else side(bob);
    if(go||speed>0||glide||lit)raf=requestAnimationFrame(frame);
  }
  const kick=()=>{if(!raf){last=performance.now()-31;raf=requestAnimationFrame(frame)}};
  const size=()=>{if(!cv)return;const d=Math.min(2,devicePixelRatio||1),w=Math.round(el.clientWidth*d);if(w&&cv.width!==w){cv.width=w;cv.height=Math.round(w*H/W)}};
  const skin=c=>{if(c!==undefined)paint=c||'#a3966c';if(art)art.cut=null;if(G)G.color(paint);kick()};
  // The side picture with wheels that spin: the wheels are drawn first, then the bike with holes where they show.
  pc=document.createElement('canvas');pc.width=W;pc.height=H;pc.className='pc';flat.after(pc);
  function side(bob){
    if(!art){art={};Promise.all([load('hole.png'),load('wheel.webp')]).then(([h,w])=>{
      const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(h,0,0);const d=g.getImageData(0,0,W,H);for(let i=0;i<d.data.length;i+=4){d.data[i+3]=d.data[i];d.data[i]=d.data[i+1]=d.data[i+2]=0}g.putImageData(d,0,0);
      Object.assign(art,{hole:c,wheel:w,cut:null});kick()},()=>{})}
    if(!art.hole)return;
    if(!art.cut){const c=art.cut=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.drawImage(flat,0,0);g.globalCompositeOperation='destination-out';g.drawImage(art.hole,0,0)}
    const g=pc.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);
    for(const[x,y,q]of Object.values(WH)){g.setTransform(1,0,0,1,x,y);g.rotate(spin*112/q%(Math.PI*2));g.drawImage(art.wheel,-q,-q,q*2,q*2)}
    g.setTransform(1,0,0,1,0,bob);g.drawImage(art.cut,0,0);el.classList.add('spun');
  }
  (async()=>{
    const r=await fetch('bike3d.bin');if(!r.ok)throw 0;const D=unpack(await r.arrayBuffer());
    const box=document.createElement('div');box.className='gl';cv=document.createElement('canvas');box.append(cv);
    G=gfx(cv,D);if(!G)throw 0;pc.after(box);size();el.classList.add('live');S.yaw=home();skin();place();ready?.();
    cv.addEventListener('webglcontextlost',()=>{G=null;box.remove();el.classList.remove('live');S.yaw=0;skin();place();ready?.()});
  })().catch(()=>{G=null;el.classList.remove('live');place();kick();ready?.()});
  new IntersectionObserver(l=>{seen=l.at(-1).isIntersecting;if(seen)kick()},{threshold:.15}).observe(el);
  document.addEventListener('visibilitychange',kick);document.addEventListener('close',kick,true);addEventListener('resize',()=>{size();place();kick()});
  // One finger turns, two fingers zoom and move. An up or down swipe still scrolls the page.
  const F=new Map;let pinch=null,moved=false;
  const two=()=>{const[a,b]=[...F.values()],r=el.getBoundingClientRect(),k=W/r.width;return{d:Math.hypot(a.x-b.x,a.y-b.y)||1,x:((a.x+b.x)/2-r.left)*k-W/2,y:((a.y+b.y)/2-r.top)*k-H/2}};
  const upd=()=>{fit();place();kick()};
  const zoomTo=(z,x=0,y=0)=>{const n=clamp(z,1,ZOOM),q=n/S.zoom;S.px=x-(x-S.px)*q;S.py=y-(y-S.py)*q;S.zoom=n;upd()};
  el.addEventListener('pointerdown',e=>{if(bare())return;F.set(e.pointerId,{x:e.clientX,y:e.clientY});if(F.size===1){moved=false;glide=0;drag={x:e.clientX,y:e.clientY,yaw:S.yaw,py:S.py,t:e.timeStamp,v:0,lx:e.clientX}}else if(F.size===2){moved=true;pinch={...two(),z:S.zoom};drag=null}});
  addEventListener('pointermove',e=>{
    if(!F.has(e.pointerId))return;F.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch&&F.size===2){const t=two();S.px+=t.x-pinch.x;S.py+=t.y-pinch.y;pinch.x=t.x;pinch.y=t.y;zoomTo(pinch.z*t.d/pinch.d,t.x,t.y);return}
    if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!moved&&Math.hypot(dx,dy)<7)return;moved=true;
    if(on()||own())S.yaw=drag.yaw+dx/el.clientWidth*(own()?130:200);{const q=e.timeStamp-drag.t;if(q>0){drag.v=drag.v*.6+.4*(e.clientX-drag.lx)/el.clientWidth*200/q*1000;drag.t=e.timeStamp;drag.lx=e.clientX}}if(S.zoom>1.01)S.py=drag.py+dy*W/el.clientWidth;upd();
  });
  const end=e=>{if(!F.delete(e.pointerId))return;if(drag&&moved&&on()&&!own()&&!calm()&&e.timeStamp-drag.t<90&&Math.abs(drag.v)>60){glide=clamp(drag.v,-420,420);drag=null;kick()}pinch=null;drag=null;if(F.size===1){const[p]=F.values();drag={x:p.x,y:p.y,yaw:S.yaw,py:S.py,t:e.timeStamp,v:0,lx:p.x}}};
  addEventListener('pointerup',end);addEventListener('pointercancel',end);
  el.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
  el.addEventListener('click',e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false}},true); // a turn is not a tap on a part
  // A tap on the tire, brake disc, engine, radiator, air box or drive case itself opens that part, like its dot.
  const HIT=[['engine',236,415,62,34],['cooling',300,444,80,46],['air',238,384,-108,70],['drive',225,462,-92,58],['brakes',724,448,0,48],['brakes',151,458,34,42],['tires',724,448,0,112],['tires',151,458,0,102]];
  el.addEventListener('click',e=>{
    if(!on()||own()||bare()||e.target.closest('button,a'))return;const r=el.getBoundingClientRect(),k=W/r.width,x=(e.clientX-r.left)*k,y=(e.clientY-r.top)*k,c=Math.cos(rad(S.yaw)),w=Math.max(.3,Math.abs(c));
    const h=HIT.find(([,a,b,z,n])=>{if(Math.abs(z)>40&&c*Math.sign(z)<.1)return false;const q=project(a,b,z,S),m=n*S.zoom*FIT;return Math.hypot((x-q[0])/(m*w),(y-q[1])/m)<1});if(h)pins.querySelector(`[data-z=${h[0]}]`)?.click();
  });
  el.addEventListener('dragstart',e=>e.preventDefault());
  el.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();zoomTo(S.zoom*Math.exp(-e.deltaY/200))},{passive:false});
  return{
    skin,
    // Copies the bike, at its usual angle, to a flat picture such as the color preview in Profile.
    snap(to){const g=to.getContext('2d');if(!on()){g.clearRect(0,0,to.width,to.height);g.drawImage(flat,0,0);return}const w=cv.width,h=cv.height;cv.width=to.width;cv.height=to.height;G.draw({yaw:HOME,zoom:1,px:0,py:0},0,0,0);g.clearRect(0,0,to.width,to.height);g.drawImage(cv,0,0);cv.width=w;cv.height=h;kick();if(!own())G.draw(S,spin,0,0)},
    state:()=>({...S,moving:speed>.1,gl:!!G,on:on()&&!own(),spin}),light(){if(!calm()){lit=1;kick()}},refresh(){const m=own()?'own':on()?'3d':'pic';if(m!==mode){mode=m;glide=0;Object.assign(S,{yaw:home(),zoom:1,px:0,py:0})}fit();place();kick()},
    zoom:k=>zoomTo(S.zoom*k),turn:d=>{if(on()||own()){S.yaw+=d;upd()}},
    reset(){glide=0;Object.assign(S,{yaw:home(),zoom:1,px:0,py:0});upd()},
    toggle(){still=!still;try{still?localStorage.setItem('shinro-still','1'):localStorage.removeItem('shinro-still')}catch{}place();kick();return still},
  };
}
