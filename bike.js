// The bike picture on Home: which parts it shows, where they are, and how its paint is recoloured.
export const ZONES=[
  ['tires','Tires',['tires']],['brakes','Brakes',['brakes','brake-fluid']],['engine','Engine',['oil','plug']],['cooling','Cooling',['coolant']],
  ['air','Air filter',['air-cleaner']],['drive','Drive',['cvt','belt','final-drive']],['papers','Papers',['registration','insurance']],
];
export const STATE={over:'Overdue',soon:'Due soon',ok:'Up to date',part:'Partly logged',none:'Not logged'};
// Green only when every item in the zone is known to be up to date.
const worst=l=>['over','soon'].find(s=>l.some(d=>d.s===s))||(l.every(d=>d.s==='ok')?'ok':l.some(d=>d.s==='ok')?'part':'none');
// ds is the due list. Items that belong to no zone, such as ones the rider added, go under Other.
export function zones(ds){
  const used=new Set(ZONES.flatMap(z=>z[2])),out=ZONES.map(([id,name,ids])=>({id,name,list:ds.filter(d=>ids.includes(d.it.id)||(id==='papers'&&d.it.renew))}));
  out.push({id:'other',name:'Other',list:ds.filter(d=>!used.has(d.it.id)&&!d.it.renew)});
  return out.filter(z=>z.list.length).map(z=>({...z,s:worst(z.list)}));
}
// Dot positions, in percent of the picture.
export const SIZE=[840,570];
export const PINS=Object.fromEntries(Object.entries({tires:[771,557],brakes:[721,477],engine:[222,412],cooling:[303,474],air:[392,352],drive:[98,512],papers:[352,266],other:[540,455]}).map(([k,[x,y]])=>[k,[x/8.4,(y-30)/5.7]]));
// Where each dot sits on the 3D bike: x, y of the side picture and z towards the rider's right.
export const SPOTS={tires:[768,520,0],brakes:[700,452,0],engine:[236,415,62],cooling:[303,444,84],air:[238,372,-111],drive:[170,466,-94],papers:[352,222,0],other:[520,405,92]};
export const HIDDEN={air:1,drive:1};
const g=(id,s)=>`<g class="z" data-b="z" data-z="${id}">${s}</g>`;
export const SVG=`<svg viewBox="0 30 840 570" aria-hidden="true" focusable="false">
${g('tires','<path d="M768 393A96 96 0 1 1 630 453"/><path d="M229.500 537A91 91 0 0 1 75 442"/>')}
${g('brakes','<path class="d" d="M745 443A41 41 0 1 1 697 510"/><path class="d" d="M190 507A40 40 0 0 1 129 518"/>')}
${g('cooling','<path class="f" d="M250 456L262 438L300 442L345 470L340 484L325 500L295 506Z"/>')}
${g('engine','<path class="f" d="M240 408L262 396L286 401L299 438L262 434L232 460L217 434L236 430Z"/>')}
<path class="cone" d="M728 262L900 205V345Z"/><path class="beam" d="M664 214L712 250L734 268L728 290L706 262Z"/></svg>`;
export const COLORS=[[null,'Original'],['#f2f3f1','White'],['#a9afb3','Silver'],['#26292c','Black'],['#b5121b','Red'],['#1f4e9c','Blue'],['#5b6b4a','Green'],['#f5b81c','Yellow']];
export const isColor=c=>/^#[0-9a-f]{6}$/.test(c||'');
export function hex([h,s,l]){const f=n=>{const k=(n+h/30)%12,a=s/100*Math.min(l/100,1-l/100);return Math.round(255*(l/100-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')};return'#'+f(0)+f(8)+f(4)}
export function hsl(c){const[r,g,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255),M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,l=(M+m)/2;return[Math.round(d?60*(M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4):0),Math.round(d?100*d/(1-Math.abs(2*l-1)):0),Math.round(l*100)]}
// Repaints only the painted panels. px and mask are RGBA pixels: mask red = paint, green = the ADV160 lettering.
// The shading of the original paint is kept, so creases and highlights stay where they were.
export function repaint(px,mask,color){
  const T=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)),t=(T[0]*.299+T[1]*.587+T[2]*.114)/255,p=1.3-.35*t;
  for(let i=0;i<px.length;i+=4){
    const m=mask[i]/255,d=mask[i+1]/255;
    if(m){const s=Math.min(2.2,(px[i]*.299+px[i+1]*.587+px[i+2]*.114)/134),b=Math.min(s,1)**p,h=Math.max(0,Math.min(1,(s-1)*.75)),k=(1-t)*16*s;
      for(let c=0;c<3;c++){let o=T[c]*b+k;o+=(255-o)*h;px[i+c]=px[i+c]*(1-m)+o*m}}
    if(d&&t>.6)for(let c=0;c<3;c++)px[i+c]=px[i+c]*(1-d)+38*d; // white lettering turns dark on light paint
  }
  return px;
}
