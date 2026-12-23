// The service pages of Honda Philippines' ADV160 owner's manual (32K0WA200): three free service coupons and twelve checkups.
// Pure, so it can be tested. Dates are 'YYYY-MM-DD'.
const co=(n,from,km,months)=>({id:'c'+n,kind:'coupon',name:'Free service '+n,from,km,months});
export const LINES=[co(1,500,2000,3),co(2,2001,6000,7),co(3,6001,12000,12),
  ...[[1000,1],[4000,6],[8000,12],[12000,16],[16000,20],[20000,24],[24000,28],[28000,32],[32000,36],[36000,40],[40000,44],[44000,48]].map(([km,months])=>({id:'k'+km,kind:'checkup',name:km.toLocaleString('en')+' km checkup',km,months}))];
export const nameOf=id=>LINES.find(l=>l.id===id)?.name;
// Each line gets s: done, open, soon, late, skip or later. addM(date, months) and add(date, days) come from the app.
export function booklet({logs,bought,odo,today,pace,addM,addD,say=x=>x}){
  const by={};for(const l of [...logs].sort((a,b)=>(a.date||'').localeCompare(b.date||'')))for(const i of l.book||[])by[i]??=l;
  const L=LINES.map(x=>{
    const log=by[x.id],date=bought?addM(bought,x.months):null,past=odo>x.km||(!!date&&today>date);
    if(log)return{...x,date,log,s:'done'};
    if(x.kind==='coupon')return{...x,date,s:past?'late':odo>=x.from?'open':'later'};
    const near=!past&&(odo>=x.km-500||(!!date&&addD(today,30)>=date));
    return{...x,date,s:past?'late':near?'soon':'later'};
  });
  // An unmarked checkup before a later one that is marked, or already reached, is history rather than something to do now.
  const C=L.filter(x=>x.kind==='checkup'),top=Math.max(-1,...C.map((x,i)=>x.s==='done'||x.s==='late'?i:-1));
  C.forEach((x,i)=>{if(x.s==='late'&&i<top)x.s='skip'});
  const next=C.find((x,i)=>i>=top&&x.s!=='done')||null,coupon=L.find(x=>x.kind==='coupon'&&(x.s==='open'||x.s==='later'))||null;
  const eta=(km,date)=>{const g=pace&&odo&&km>odo?addD(today,Math.min(3650,Math.ceil((km-odo)/pace))):null;return[date,g].filter(Boolean).sort()[0]||null};
  // Alerts before a deadline only. Nothing is sent once it has passed, because the visit may simply not be marked here.
  const alerts=[coupon,next].filter(x=>x&&x.s!=='late').map(x=>{const d=eta(x.km,x.date);return d&&{it:{id:'book-'+x.id,name:x.name},s:'ok',date:d,guess:d!==x.date,once:true,text:(x.kind==='coupon'?'Use it by ':'At ')+x.km.toLocaleString('en')+' km'+(x.date?' or '+say(x.date):'')}}).filter(Boolean);
  return{lines:L,next,coupon,alerts};
}
