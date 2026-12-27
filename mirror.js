// A second copy of the log, as a file outside the browser storage. Two files take turns, so one is always whole.
// Pure: read(name) gives text or null, write(name, text) saves it.
import {shaped,V} from './store.js';
export const NAMES=['log-copy-a.json','log-copy-b.json'];
const parse=t=>{try{const c=JSON.parse(t);return c&&c.stamp>0&&shaped(c.state)&&(c.state.v??1)<=V&&typeof c.sum==='number'&&JSON.stringify(c.state).length===c.sum?c:null}catch{return null}};
export function mirror({read,write}){
  let turn=0,want=null,busy=null;
  return{
    async newest(){const l=[];for(const n of NAMES)l.push(parse(await read(n).catch(()=>null)));const a=l[0]?.stamp||0,b=l[1]?.stamp||0;turn=a>b?1:0;return a>b?l[0]:l[1]},
    // Only the newest state is written, however fast saves follow each other.
    keep(stamp,state){want={stamp,state};return busy??=(async()=>{try{while(want){const w=want;want=null;const s=JSON.stringify(w.state);await write(NAMES[turn],'{"stamp":'+w.stamp+',"sum":'+s.length+',"state":'+s+'}');turn^=1}}catch{}finally{busy=null}})()},
  };
}
