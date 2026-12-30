// Shows the app in Filipino when this phone is set to it. English stays the source, so the saved log is the same in both.
import {tr,known,mark,own,missed} from './fil.js';
const KEY='shinro-lang',ATTR=['placeholder','aria-label','alt','title'],SKIP=/^(STYLE|SCRIPT|TEXTAREA|DATALIST)$/;
let lang='en';try{if(localStorage.getItem(KEY)==='fil')lang='fil'}catch{}
export const fil=lang==='fil';
export const say=s=>fil?tr(s):s;
// Same words before they were translated, for the few places that compare them.
const raw=el=>[...el.childNodes].map(n=>n.nodeType===3?n.__o===n.data?n.__r:n.data:raw(n)).join('');
window.shinroRaw=el=>fil?raw(el):el.textContent;
// my: words the rider typed. mx: the same, unless the app itself wrote them.
window.shinroMy=s=>fil?mark(s):s;window.shinroMx=s=>fil&&!known(s)?mark(s):s;if(fil){window.shinroTr=tr;window.shinroMissed=missed}
export const names=l=>fil&&own(l);
export const setLang=l=>{localStorage.setItem(KEY,l);location.reload()};
function text(n){if(n.__o===n.data||SKIP.test(n.parentNode?.nodeName))return;const r=n.data,o=tr(r);n.__r=r;n.__o=o;if(o!==r)n.data=o}
function attrs(e,only){for(const a of only?[only]:ATTR){const v=e.getAttribute(a);if(!v)continue;const m=e.__a||={};if(m[a]===v)continue;m[a]=tr(v);if(m[a]!==v)e.setAttribute(a,m[a])}}
function walk(n){if(n.nodeType===3)return text(n);if(n.nodeType!==1||SKIP.test(n.nodeName)&&n.nodeName!=='TEXTAREA'||n.translate===false&&n.getAttribute('translate')==='no')return;attrs(n);if(n.nodeName!=='TEXTAREA')for(const c of n.childNodes)walk(c)}
const off=n=>(n.nodeType===1?n:n.parentElement)?.closest?.('[translate=no]');
if(fil){
  const R=document.documentElement;R.lang='fil';R.style.visibility='hidden';
  const go=()=>{try{walk(R);new MutationObserver(l=>{for(const m of l){if(off(m.target))continue;if(m.type==='characterData')text(m.target);else if(m.type==='attributes')attrs(m.target,m.attributeName);else for(const n of m.addedNodes)walk(n)}}).observe(R,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR})}finally{R.style.visibility=''}};
  if(document.readyState==='loading')document.addEventListener('readystatechange',go,{once:true});else go();
  const ask=window.confirm.bind(window);window.confirm=s=>ask(tr(s));
}
