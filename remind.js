// Decides which phone alerts should exist. Pure, so it can be tested.
const pad=n=>String(n).padStart(2,'0');
// The rider picks the time. Anything odd falls back to 9 AM.
export const hhmm=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)?t:'09:00';
export const atTime=(s,add,t)=>{const[a,b,c]=s.split('-').map(Number),[h,m]=hhmm(t).split(':').map(Number);return new Date(a,b-1,c+add,h,m)};
// Changing the time after today's alert must not ring a second time today: returns the day to leave out, or null.
export const skipToday=(old,skip,now=new Date())=>{const t=iso(now);return skip===t||now>=atTime(t,0,old)?t:null};
export const iso=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(pad).join('-');
const gap=(a,b)=>Math.round((Date.UTC(...ymd(b))-Date.UTC(...ymd(a)))/864e5),ymd=s=>{const[a,b,c]=s.split('-').map(Number);return[a,b-1,c]};

// Remembers the day each item became overdue or due soon, so weekly repeats do not restart when the app opens.
export function track(since,ds,now=new Date()){
  const out={},t=iso(now);
  for(const d of ds)if(d.s==='over'||(d.s==='soon'&&!d.date)){const o=since?.[d.it.id];out[d.it.id]=o?.s===d.s&&o.day<=t?o:{s:d.s,day:t}}
  return out;
}
// One alert a day at most. since comes from track(), time is 'HH:MM', skip is a day that already had its alert.
export function plan(ds,lastRead,now=new Date(),since={},time='09:00',skip=null){
  const on=(s,add=0)=>atTime(s,add,time),day={},t=iso(now),push=(at,title,body)=>{if(at>now&&iso(at)!==skip)(day[iso(at)]??=[]).push({at,title,body})};
  // The next alert time after the item changed state, then every 7 days.
  const weekly=(id,title,body)=>{
    const s=since[id]?.day??t,n=Math.max(0,Math.floor((gap(s,t)-1)/7));
    for(let k=n,c=0;c<4&&k<n+6;k++){const a=on(s,1+k*7);if(a>now){push(a,title,body);c++}}
  };
  for(const d of ds){
    if(d.s==='none')continue;
    const n=d.it.name;
    if(d.s==='over'||(d.date&&d.date<t)){weekly(d.it.id,n+' is overdue',d.text);continue}
    if(!d.date){if(d.s==='soon')weekly(d.it.id,n+' is due soon',d.text);continue}
    const e=d.guess?' (estimated from your usual riding)':'';
    push(on(d.date,-7),n+' due in a week',d.text+e);
    push(on(d.date,-1),n+' due tomorrow',d.text+e);
    push(on(d.date),n+' due today',d.text+e);
    if(!d.guess&&!d.once)for(const k of[1,8,15,22])push(on(d.date,k),n+' is overdue','Was '+d.text);
  }
  // One date for one bike, or [[date, bike name]] for several.
  const many=Array.isArray(lastRead);
  for(const[r,n]of many?lastRead:lastRead?[[lastRead]]:[])for(const k of[7,14,21,28,56,84,112,140,168])push(on(r,k),n?'Update the odometer of '+n:'Update your odometer','A fresh reading keeps your service reminders accurate.');
  return Object.keys(day).sort().slice(0,60).map(k=>{
    const x=day[k],id=+k.replace(/-/g,'');
    return x.length===1?{...x[0],id}:{id,at:x[0].at,title:x.length+' reminders for your '+(many?'bikes':'ADV160'),body:x.map(y=>y.title).join('. ')+'.'};
  });
}
