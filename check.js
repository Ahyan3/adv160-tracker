// The photo check screen: photo, a box to place over a number, fields to confirm.
import {readBox,readLabel,labelZone,findPanel} from './ocr.js';
import {LIGHTS} from './advice.js';
const $=i=>document.getElementById(i);
// The panel always shows one decimal for these, and the point is often too faint to read.
const dec=t=>{t=t.replace(/\./g,'');return/^\d{2,5}$/.test(t)?+t.slice(0,-1)+'.'+t.slice(-1):null};
const range=(a,b)=>t=>{t=dec(t);return t&&+t>=a&&+t<=b?t:null};
const whole=t=>/^\d{1,6}$/.test(t)?String(+t):null;
const F={km:['Distance'],avg:['Average km/L',range(10,90)],volts:['Battery volts',range(8,18)]};
const NAME={odo:'ODO',a:'Trip A',b:'Trip B'};
const kind=()=>document.querySelector('[name=c-kind]:checked')?.value||null;
const setKind=k=>{for(const e of document.getElementsByName('c-kind'))e.checked=e.value===k};
const kmFix=k=>k==='a'||k==='b'||k==='trip'?range(0,9999.9):whole;
const which=lab=>NAME[lab]?NAME[lab]+' ':lab==='trip'?'Trip (A or B unclear) ':'';
let img=null,box=null,target='km',last=0,save=null,run=0,busy=false,moved=false;
const say=t=>{$('c-say').textContent=t};
function place(){const s=$('c-img').clientWidth/img.width,b=$('c-box').style;b.left=box[0]*s+'px';b.top=box[1]*s+'px';b.width=box[2]*s+'px';b.height=box[3]*s+'px'}
function pick(k){target=k;for(const b of document.querySelectorAll('[data-t]'))b.setAttribute('aria-pressed',b.dataset.t===k)}
const odd=(k,v)=>k==='odo'&&last&&(v<last||v>last+5000)?' That does not follow your last total of '+last+' km, so look closely.':'';
const pickOne=' Then choose ODO, Trip A or Trip B below.';
async function read(){
  if(busy)return;busy=true;moved=true;const id=run,k=target,b=[...box];$('c-read').disabled=true;say('Reading the box');
  try{
    let lab=k==='km'?await readLabel(img,labelZone(b)):null;if(id!==run)return;
    if(k==='km'){if(NAME[lab])setKind(lab);else lab=lab||kind()}
    const r=await readBox(img,b,k==='km'?kmFix(lab):F[k][1],true);if(id!==run)return;
    if(!r)return say('Could not read that. Fit the box closely around the digits, or type the number below.');
    $('c-'+k).value=r.text;
    say('Read '+(k==='km'?which(lab):F[k][0]+' ')+r.text+'. Check it against the photo.'+(k==='km'?(kind()?odd(kind(),+r.text):pickOne):''));
  }catch(e){if(id===run)say('The reader could not start. Type the numbers below.')}
  finally{busy=false;$('c-read').disabled=false}
}
async function auto(id){
  const hint='Drag the box over the ODO or Trip number, then tap Read box.',off=()=>moved||id!==run;
  say('Reading the panel. This can take several seconds.');
  try{
    const P=await findPanel(img,off);if(off())return;
    if(!P)return say('Could not find the panel by itself. '+hint);
    if(P.img!==img)img.getContext('2d').drawImage(P.img,0,0);
    box=P.low;place();
    const lab=await readLabel(img,P.label),A=await readBox(img,P.avg,F.avg[1],true);if(id!==run)return;
    if(A&&!$('c-avg').value)$('c-avg').value=A.text;
    if(moved)return;
    const got=A?'Average '+A.text+' km/L. ':'';
    const r=await readBox(img,P.low,kmFix(lab),true);if(off())return;
    if(!r)return say(got+'The distance was not clear. '+hint);
    $('c-km').value=r.text;setKind(NAME[lab]?lab:null);
    say(got+which(lab)+r.text+' km. Check both against the photo.'+(NAME[lab]?odd(lab,+r.text):pickOne));
  }catch(e){if(id===run)say('The reader could not start. Type the numbers below.')}
}
async function open(file,ctx){
  const id=++run;let bmp;
  try{bmp=await createImageBitmap(file,{imageOrientation:'from-image'})}catch{ctx.say('That photo could not be opened. Try another one.');return}
  if(id!==run)return;
  const s=Math.min(1,3200/Math.max(bmp.width,bmp.height));img=$('c-img');img.width=Math.round(bmp.width*s);img.height=Math.round(bmp.height*s);
  img.getContext('2d').drawImage(bmp,0,0,img.width,img.height);bmp.close?.();
  last=ctx.last;save=ctx.save;
  for(const k in F)$('c-'+k).value='';for(const e of document.querySelectorAll('[data-l]'))e.checked=false;$('c-run').checked=true;setKind(null);$('c-total').value='';moved=false;$('c-err').textContent='';
  box=[img.width*.35,img.height*.55,img.width*.4,img.height*.12];$('c-img').style.width='100%';$('c-zoom').textContent='Zoom in';pick('km');
  $('chk').showModal();$('chk').scrollTop=0;place();
  auto(id);
}
window.photoCheck=open;
addEventListener('DOMContentLoaded',()=>{
  $('c-tg').innerHTML=Object.entries(F).map(([k,v])=>`<button type="button" data-t="${k}" aria-pressed="false">${v[0]}</button>`).join('');
  $('c-lights').innerHTML=Object.entries(LIGHTS).map(([k,v])=>`<label class="c"><input type="checkbox" id="l-${k}" data-l="${k}">${v[0]}</label>`).join('');
  $('c-tg').onclick=e=>{const b=e.target.closest('[data-t]');if(b){pick(b.dataset.t);say('Drag the box over '+({km:'the ODO or Trip number',avg:'the AVG CONS. number',volts:'the battery voltage'})[target]+', then tap Read box.')}};
  $('c-read').onclick=read;
  $('c-zoom').onclick=()=>{const c=$('c-img'),z=c.style.width==='100%';c.style.width=z?'250%':'100%';$('c-zoom').textContent=z?'Zoom out':'Zoom in';place();const v=$('c-stage'),s=c.clientWidth/img.width;v.scrollTo((box[0]+box[2]/2)*s-v.clientWidth/2,(box[1]+box[3]/2)*s-v.clientHeight/2)};
  const B=$('c-box');let d=null;
  B.onpointerdown=e=>{e.preventDefault();B.setPointerCapture(e.pointerId);moved=true;d={x:e.clientX,y:e.clientY,b:[...box],size:e.target.id==='c-grip'}};
  B.onpointermove=e=>{if(!d)return;const s=img.width/$('c-img').clientWidth,x=(e.clientX-d.x)*s,y=(e.clientY-d.y)*s,m=24*s,[a,b,w,h]=d.b;
    box=d.size?[a,b,Math.max(m,Math.min(img.width-a,w+x)),Math.max(m*.7,Math.min(img.height-b,h+y))]:[Math.max(0,Math.min(img.width-w,a+x)),Math.max(0,Math.min(img.height-h,b+y)),w,h];place()};
  B.onpointerup=B.onpointercancel=()=>{d=null};
  addEventListener('resize',()=>{if($('chk').open)place()});
  $('c-x').onclick=()=>$('chk').close();$('chk').onclose=()=>{run++};
  $('c-form').onsubmit=async e=>{
    e.preventDefault();$('c-err').textContent='';const n=k=>$('c-'+k).value===''?null:Number($('c-'+k).value);$('c-ok').disabled=true;
    if(n('km')!=null&&!kind()){$('c-err').textContent='Choose which number this is: ODO, Trip A or Trip B.';$('c-ok').disabled=false;return}
    const err=await save({kind:kind(),dist:n('km'),total:n('total'),avg:n('avg'),volts:n('volts'),running:$('c-run').checked,lights:[...document.querySelectorAll('[data-l]:checked')].map(x=>x.dataset.l)});
    $('c-ok').disabled=false;if(err){$('c-err').textContent=err;$('c-err').scrollIntoView({block:'center'})}else $('chk').close();
  };
});
