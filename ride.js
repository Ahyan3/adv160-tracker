// The Home bike: a relief of the side picture that can be turned and zoomed, with wheels that spin.
// Built from one photo of the right side, so it turns up to TURN degrees each way, never to the far side.
export const TURN=62,ZOOM=4;
const W=840,H=570,NX=168,NY=114,CAM=2300;
const WH=[[724.2,448.2,112,14],[151.3,458.5,102,17]]; // wheels: x, y, radius, half width
const rad=d=>d*Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Where a point of the picture lands on screen, both in picture units. z is towards the viewer.
export function project(x,y,z,{yaw=0,zoom=1,px=0,py=0}){
  const c=Math.cos(rad(yaw)),s=Math.sin(rad(yaw)),X=x-W/2,X2=X*c+z*s,Z2=-X*s+z*c,k=CAM/(CAM-Z2)*(1-.13*Math.abs(s));
  return[(X2*k)*zoom+px+W/2,((y-H/2)*k)*zoom+py+H/2];
}
const VS=`attribute vec3 p;attribute vec2 t;uniform vec4 v;uniform vec2 o;uniform vec3 b;varying vec2 u;varying float h;
void main(){float c=cos(v.x),s=sin(v.x);vec3 q=p;float r=b.y*(q.x/420.);q.y+=b.x+r;float X=q.x*c+q.z*s,Z=-q.x*s+q.z*c,k=${CAM}./(${CAM}.-Z)*(1.-.13*abs(s));
gl_Position=vec4((X*k*v.y+o.x)/420.,(-q.y*k*v.y-o.y)/285.,-Z/900.,1.);u=t;h=1.-.12*abs(s);}`;
const FS=`precision mediump float;varying vec2 u;varying float h;uniform sampler2D m;uniform vec3 g;uniform float a;
void main(){vec4 c;if(g.x>0.){float e=fract(u.x*30.+u.y*.5);c=vec4(vec3(.13+.09*smoothstep(.1,.25,e)*smoothstep(.95,.8,e)),1.);}else c=texture2D(m,u);
if(c.a<.04)discard;gl_FragColor=vec4(c.rgb*g.y*h,c.a);}`;
function gfx(cv,shape){
  const gl=cv.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});if(!gl)return null;
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x};
  const P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,VS));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(P);gl.useProgram(P);
  const U=n=>gl.getUniformLocation(P,n),u={v:U('v'),o:U('o'),b:U('b'),g:U('g')},ap=gl.getAttribLocation(P,'p'),at=gl.getAttribLocation(P,'t');
  const V=[],I=[],parts={};
  const sheet=(name,ch,sign)=>{const n=V.length/5,i0=I.length;
    for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){const x=i*W/NX,y=j*H/NY,k=(Math.min(H-1,y|0)*W+Math.min(W-1,x|0))*4;V.push(x-W/2,y-H/2,sign*shape[k+ch]/2,x/W,y/H)}
    for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=n+j*(NX+1)+i,b=a+NX+1;I.push(a,b,a+1,a+1,b,b+1)}parts[name]=[i0,I.length-i0]};
  sheet('far',2,-1);sheet('near',0,1);
  WH.forEach(([,,r,w],q)=>{
    for(const[nm,z]of[['fd',-w],['nd',w]]){const n=V.length/5;for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])V.push(a*r,b*r,z,(a+1)/2,(b+1)/2);parts[nm+q]=[I.length,6];I.push(n,n+2,n+1,n+1,n+2,n+3)}
    const n=V.length/5,K=48;parts['tr'+q]=[I.length,K*6];for(let i=0;i<=K;i++){const a=i/K*2*Math.PI;for(const z of[-w,w])V.push(Math.cos(a)*r*.985,Math.sin(a)*r*.985,z,i/K,z>0?1:0)}
    for(let i=0;i<K;i++){const a=n+i*2;I.push(a,a+1,a+2,a+2,a+1,a+3)}});
  const base=new Float32Array(V),cur=new Float32Array(V),vb=gl.createBuffer(),ib=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,cur,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(ap);gl.enableVertexAttribArray(at);gl.vertexAttribPointer(ap,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(at,2,gl.FLOAT,false,20,12);
  const tex=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t},body=tex(),wheel=tex();
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const w0=(2*(NX+1)*(NY+1))*5,per=(8+98)*5;
  return{
    set(what,src){gl.bindTexture(gl.TEXTURE_2D,what==='body'?body:wheel);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src)},
    draw(s,spin,bob){
      // turn the wheels by moving their corners; the picture on them stays the same
      WH.forEach(([x,y,r],q)=>{const a=spin*112/r,c=Math.cos(a),n=Math.sin(a);for(let i=w0+q*per;i<w0+(q+1)*per;i+=5){const X=base[i],Y=base[i+1];cur[i]=X*c-Y*n+x-W/2;cur[i+1]=X*n+Y*c+y-H/2}});
      gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferSubData(gl.ARRAY_BUFFER,w0*4,cur.subarray(w0));
      gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(u.v,rad(s.yaw),s.zoom,0,0);gl.uniform2f(u.o,s.px,s.py);
      const part=(n,t,shade,mv,rubber=0)=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform3f(u.g,rubber,shade,0);gl.uniform3f(u.b,mv?bob:0,mv?bob*.6:0,0);gl.drawElements(gl.TRIANGLES,parts[n][1],gl.UNSIGNED_SHORT,parts[n][0]*2)};
      if(Math.abs(s.yaw)>.5)part('far',body,.5,true);
      for(const q of[0,1]){if(Math.abs(s.yaw)>.5){part('fd'+q,wheel,.5);part('tr'+q,wheel,1,false,1)}part('nd'+q,wheel,1)}
      part('near',body,1,true);
    },
  };
}
const load=u=>new Promise((k,x)=>{const m=new Image;m.onload=()=>k(m);m.onerror=x;m.src=u});
// el: the stage. Its first canvas holds the painted flat picture, which stays as the fallback.
export function ride(el,{calm,changed}){
  const S={yaw:0,zoom:1,px:0,py:0},flat=el.querySelector('canvas'),pins=el.querySelector('.pins'),svg=el.querySelector('svg'),img=el.querySelector('img');
  let G=null,shape=null,mask=null,cv=null,spin=0,speed=0,seen=false,raf=0,last=0,still=false,clock=0;
  try{still=localStorage.getItem('shinro-still')==='1'}catch{}
  const own=()=>el.classList.contains('own'),bare=()=>el.classList.contains('bare'),turned=()=>Math.abs(S.yaw)>.5||S.zoom>1.01,moving=()=>!still&&!calm()&&!bare();
  const max=()=>own()?35:TURN;
  function fit(){
    S.yaw=clamp(S.yaw,-max(),max());S.zoom=clamp(S.zoom,1,ZOOM);const m=S.zoom-1;S.px=clamp(S.px,-W/2*m,W/2*m);S.py=clamp(S.py,-H/2*m,H/2*m);
  }
  function place(){
    const w=el.clientWidth/W,t=turned();el.classList.toggle('turned',t);el.classList.toggle('zoomed',S.zoom>1.01);el.style.touchAction=S.zoom>1.01?'none':'pan-y';
    if(own()){const f=t?`perspective(900px) translate(${S.px*w}px,${S.py*w}px) scale(${S.zoom}) rotateY(${S.yaw}deg)`:'';img.style.transform=pins.style.transform=f;for(const b of pins.children)b.style.translate=''}
    else{
      img.style.transform=pins.style.transform='';svg.style.transform=S.zoom>1.01?`translate(${S.px*w}px,${S.py*w}px) scale(${S.zoom})`:'';svg.classList.toggle('away',Math.abs(S.yaw)>3);
      for(const b of pins.children){const x=parseFloat(b.style.left)*8.4,y=parseFloat(b.style.top)*5.7,k=(clamp(y|0,0,H-1)*W+clamp(x|0,0,W-1))*4,q=project(x,y,t&&G&&shape?Math.max(12,shape[k]/2):0,G?S:{...S,yaw:0});b.style.translate=t?`${(q[0]-x)*w}px ${(q[1]-y)*w}px`:''}
    }
    changed?.({turned:t,still:still||calm(),yaw:S.yaw,zoom:S.zoom});
  }
  function frame(now){
    raf=0;const box=document.querySelector('dialog[open]'),go=moving()&&seen&&!document.hidden&&!box,dt=Math.min(.1,(now-last)/1000);
    if(go&&now-last<30){raf=requestAnimationFrame(frame);return} // about 30 pictures a second is enough and saves battery
    last=now;speed+=((go?1:0)-speed)*Math.min(1,dt*2.2);if(!go&&(speed<.02||!seen||document.hidden||box))speed=0;
    spin=(spin+dt*speed*5.2)%(Math.PI*2*112*102);clock+=dt*speed;el.classList.toggle('going',go&&speed>.1);
    if(G&&!own())G.draw(S,spin,(Math.sin(clock*7)*.9+Math.sin(clock*11.3)*.6)*speed);
    if(go||speed>0)raf=requestAnimationFrame(frame);
  }
  const kick=()=>{if(!raf){last=performance.now()-31;raf=requestAnimationFrame(frame)}};
  const size=()=>{if(!cv)return;const d=Math.min(2,devicePixelRatio||1),w=Math.round(el.clientWidth*d);if(w&&cv.width!==w){cv.width=w;cv.height=Math.round(w*H/W)}};
  const skin=()=>{if(!G)return;const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.drawImage(flat,0,0);g.globalCompositeOperation='destination-out';g.drawImage(mask,0,0);G.set('body',c);kick()};
  (async()=>{
    const[s,w]=await Promise.all([load('shape.png'),load('wheel.webp')]),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(s,0,0);
    const d=g.getImageData(0,0,W,H);shape=new Uint8Array(d.data);for(let i=0;i<d.data.length;i+=4){d.data[i+3]=shape[i+1];d.data[i]=d.data[i+1]=d.data[i+2]=0}g.putImageData(d,0,0);mask=c;
    const box=document.createElement('div');box.className='gl';cv=document.createElement('canvas');box.append(cv);
    G=gfx(cv,shape);if(!G)return;G.set('wheel',w);flat.after(box);size();skin();el.classList.add('live');place();
    cv.addEventListener('webglcontextlost',()=>{G=null;box.remove();el.classList.remove('live');S.yaw=0;place()});
  })().catch(()=>{G=null;el.classList.remove('live')});
  new IntersectionObserver(l=>{seen=l.at(-1).isIntersecting;if(seen)kick()},{threshold:.15}).observe(el);
  document.addEventListener('visibilitychange',kick);document.addEventListener('close',kick,true);addEventListener('resize',()=>{size();place();kick()});
  // One finger turns, two fingers zoom and move. An up or down swipe still scrolls the page.
  const F=new Map;let drag=null,pinch=null,moved=false;
  const two=()=>{const[a,b]=[...F.values()],r=el.getBoundingClientRect(),k=W/r.width;return{d:Math.hypot(a.x-b.x,a.y-b.y)||1,x:((a.x+b.x)/2-r.left)*k-W/2,y:((a.y+b.y)/2-r.top)*k-H/2}};
  const upd=()=>{fit();place();kick()};
  const zoomTo=(z,x=0,y=0)=>{const n=clamp(z,1,ZOOM),q=n/S.zoom;S.px=x-(x-S.px)*q;S.py=y-(y-S.py)*q;S.zoom=n;upd()};
  el.addEventListener('pointerdown',e=>{if(bare())return;F.set(e.pointerId,{x:e.clientX,y:e.clientY});if(F.size===1){moved=false;drag={x:e.clientX,y:e.clientY,yaw:S.yaw,py:S.py}}else if(F.size===2){moved=true;pinch={...two(),z:S.zoom};drag=null}});
  addEventListener('pointermove',e=>{
    if(!F.has(e.pointerId))return;F.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch&&F.size===2){const t=two();S.px+=t.x-pinch.x;S.py+=t.y-pinch.y;pinch.x=t.x;pinch.y=t.y;zoomTo(pinch.z*t.d/pinch.d,t.x,t.y);return}
    if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!moved&&Math.hypot(dx,dy)<7)return;moved=true;
    if(G||own())S.yaw=drag.yaw+dx/el.clientWidth*130;if(S.zoom>1.01)S.py=drag.py+dy*W/el.clientWidth;upd();
  });
  const end=e=>{if(!F.delete(e.pointerId))return;pinch=null;drag=null;if(F.size===1){const[p]=F.values();drag={x:p.x,y:p.y,yaw:S.yaw,py:S.py}}};
  addEventListener('pointerup',end);addEventListener('pointercancel',end);
  el.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
  el.addEventListener('click',e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false}},true); // a turn is not a tap on a part
  el.addEventListener('dragstart',e=>e.preventDefault());
  el.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();zoomTo(S.zoom*Math.exp(-e.deltaY/200))},{passive:false});
  return{
    skin,state:()=>({...S,moving:speed>.1,gl:!!G,spin}),refresh(){if(!own()&&!G)S.yaw=0;fit();place();kick()},
    zoom:k=>zoomTo(S.zoom*k),turn:d=>{if(G||own()){S.yaw+=d;upd()}},
    reset(){Object.assign(S,{yaw:0,zoom:1,px:0,py:0});upd()},
    toggle(){still=!still;try{still?localStorage.setItem('shinro-still','1'):localStorage.removeItem('shinro-still')}catch{}place();kick();return still},
  };
}
