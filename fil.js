// Filipino for the screens. The app keeps writing English; this layer swaps each phrase for the one in fil/*.txt as it appears.
// Lines are `English|Filipino`. # stands for a number, {} for any words, and {2} for the second one of either kind.
import A from './fil/1-app.txt';import B from './fil/2-phone.txt';import C from './fil/3-care.txt';import D from './fil/4-gear.txt';import E from './fil/5-riding.txt';import F from './fil/6-rest.txt';import G from './fil/7-web.txt';
export const DICT=[A,B,C,D,E,F,G].join('\n').split('\n').filter(l=>l.includes('|')).map(l=>l.split('|'));
const W='\u2060',low=s=>s.toLowerCase(),re=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const EX=new Map(),PT=[];
for(const[en,fil]of DICT){
  if(!/#|\{\}/.test(en)){if(!EX.has(low(en)))EX.set(low(en),fil);continue}
  const kinds=[],bits=en.split(/(#|\{\})/),lits=bits.filter(b=>b&&b!=='#'&&b!=='{}');
  const src=bits.map(b=>b==='#'?(kinds.push('#'),'(\\S{0,4}?\\d(?:[\\d,.:]*\\d)?)'):b==='{}'?(kinds.push('{}'),'(.+?)'):re(b)).join('');
  PT.push({r:new RegExp('^'+src+'$','i'),kinds,fil,lits:lits.map(low),w:lits.join('').length-kinds.filter(k=>k==='{}').length*2,many:/[.?!] +[A-Z#{]/.test(en)});
}
PT.sort((a,b)=>b.w-a.w);
const MO={Jan:'Ene',Feb:'Peb',Mar:'Mar',Apr:'Abr',May:'May',Jun:'Hun',Jul:'Hul',Aug:'Ago',Sep:'Set',Oct:'Okt',Nov:'Nob',Dec:'Dis'},
  ML={January:'Enero',February:'Pebrero',March:'Marso',April:'Abril',May:'Mayo',June:'Hunyo',July:'Hulyo',August:'Agosto',September:'Setyembre',October:'Oktubre',November:'Nobyembre',December:'Disyembre'},
  DA={Mon:'Lun',Tue:'Mar',Wed:'Miy',Thu:'Huw',Fri:'Biy',Sat:'Sab',Sun:'Lin'};
const m1=Object.keys(MO).join('|'),m2=Object.keys(ML).join('|'),d1=Object.keys(DA).join('|');
const DATE=new RegExp(`\\b(?:(${d1}), )?(?:(\\d{1,2}) (${m2}) (\\d{4})|(${m2}) (\\d{4})|(${m1}|${m2}) (\\d{1,2}\\b(?!:)(?:, \\d{4})?)(, \\d{1,2}:\\d\\d(?:[ \\u202f]?[AP]M)?)?)`,'g');
const day=(_,d,n,m,y,m3,y3,m4,r,t)=>(d?DA[d]+', ':'')+(m?`${n} ${ML[m]} ${y}`:m3?`${ML[m3]} ${y3}`:`${MO[m4]||ML[m4]} ${r}${t||''}`);
const same=(src,out)=>/^[a-z]/.test(src)&&/^[A-ZÑ][a-zñ]/.test(out)?out[0].toLowerCase()+out.slice(1):/^[A-Z]/.test(src)&&/^[a-zñ]/.test(out)?out[0].toUpperCase()+out.slice(1):out;
const dull=s=>!/[A-Za-z]{2}/.test(s);
export const missed=new Set();// phrases with no Filipino, for the tests
let deep=0,OWN=null,ownKey='';
// Names the rider chose (bikes, own reminders, shops) keep their words inside longer sentences too.
export function own(l){
  const u=[...new Set(l.map(s=>String(s??'').trim()).filter(s=>s.length>1&&!EX.has(low(s))))].sort((a,b)=>b.length-a.length),k=u.join('\n');
  if(k===ownKey)return;ownKey=k;cache.clear();OWN=u.length?new RegExp('(?<![\\p{L}\\d])(?:'+u.map(re).join('|')+')(?![\\p{L}\\d])','gu'):null;
}
const SENT=/((?<=[.?!]["”)]?) +(?=[A-Z0-9₱"“\uE000-\uE8FF]))/;
function one(s){
  if(dull(s))return s;
  const e=EX.get(low(s));if(e!=null)return same(s,e);
  const l=low(s),long=SENT.test(s);
  if(deep<6)for(const p of PT){
    if(long&&!p.many)continue;
    let i=0,ok=1;for(const t of p.lits){i=l.indexOf(t,i);if(i<0){ok=0;break}i+=t.length}
    if(!ok)continue;
    const m=p.r.exec(s);if(!m)continue;
    let q=0;deep++;
    const cap=m.slice(1).map((c,i)=>p.kinds[i]==='#'?c:part(c));deep--;
    return same(s,p.fil.replace(/\{(\d)\}|\{\}|#/g,(_,n)=>n?cap[n-1]??'':cap[q++]??''));
  }
  return null;
}
function part(s){
  const m=/^(\s*)([^]*?)(\s*)$/.exec(s),b=m[2];if(!b||dull(b))return s;
  const r=one(b);if(r!=null)return m[1]+r+m[3];
  for(const sp of[/(\n+)/,SENT,/((?<=:) +)/,/(; +)/,/(, +)/,/( \()/]){
    const x=b.split(sp);if(x.length<3)continue;
    const y=x.map((t,i)=>i%2?t:part(t));
    if(y.some((t,i)=>t!==x[i]))return m[1]+y.join('')+m[3];
  }
  const z=/^([^]*[^.!?:)])([.!?:)]+)$/.exec(b);if(z){const y=one(z[1]);if(y!=null)return m[1]+y+z[2]+m[3]}
  missed.add(b);return s;
}
const cache=new Map();
export function tr(s){
  if(s==null||s==='')return s;s=String(s);
  if(cache.has(s))return cache.get(s);
  const keep=[],hide=t=>(keep.push(t),String.fromCharCode(0xE000+keep.length-1));
  const ends=/^(\s*)([^]*?)(\s*)$/.exec(s);
  let b=ends[2].replace(new RegExp(W+'([^'+W+']*)'+W,'g'),(_,t)=>hide(t)).replace(/[^\S\n]+/g,' ').replace(/ ?\n ?/g,'\n'),r=null;
  if(dull(b)||/^[\uE000-\uE8FF]+$/.test(b))r=b;else if(EX.has(low(b)))r=one(b);else r=part((OWN?b.replace(OWN,hide):b).replace(DATE,(...a)=>hide(day(...a))));
  for(let i=0;i<3&&/[\uE000-\uE8FF]/.test(r);i++)r=r.replace(/[\uE000-\uE8FF]/g,c=>keep[c.charCodeAt(0)-0xE000]??c);
  r=ends[1]+r+ends[3];
  if(cache.size>4000)cache.clear();cache.set(s,r);return r;
}
export const known=s=>String(s).trim().split(SENT).every((t,i)=>i%2||EX.has(low(t))||EX.has(low(t.replace(/\.$/,''))));
// Words the rider typed go between two invisible marks, so they are never translated.
export const mark=s=>s==null||s===''?s:W+String(s).replaceAll(W,'')+W;
