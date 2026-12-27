// Decides which phone alerts should exist. Pure, so it can be tested.
const pad=n=>String(n).padStart(2,'0');
export const at9=(s,add=0)=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c+add,9)};
export const iso=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(pad).join('-');
const gap=(a,b)=>Math.round((Date.UTC(...ymd(b))-Date.UTC(...ymd(a)))/864e5),ymd=s=>{const[a,b,c]=s.split('-').map(Number);return[a,b-1,c]};

// Remembers the day each item became overdue or due soon, so weekly repeats do not restart when the app opens.
export function track(since,ds,now=new Date()){
  const out={},t=iso(now);
  for(const d of ds)if(d.s==='over'||(d.s==='soon'&&!d.date)){const o=since?.[d.it.id];out[d.it.id]=o?.s===d.s&&o.day<=t?o:{s:d.s,day:t}}
  return out;
}
// One alert a day at most. since comes from track().
export function plan(ds,lastRead,now=new Date(),since={}){
  const day={},t=iso(now),push=(at,title,body)=>{if(at>now)(day[iso(at)]??=[]).push({at,title,body})};
  // Next 9 AM after the item changed state, then every 7 days.
  const weekly=(id,title,body)=>{
    const s=since[id]?.day??t,n=Math.max(0,Math.floor((gap(s,t)-1)/7));
    for(let k=n,c=0;c<4&&k<n+6;k++){const a=at9(s,1+k*7);if(a>now){push(a,title,body);c++}}
  };
  for(const d of ds){
    if(d.s==='none')continue;
    const n=d.it.name;
    if(d.s==='over'||(d.date&&d.date<t)){weekly(d.it.id,n+' is overdue',d.text);continue}
    if(!d.date){if(d.s==='soon')weekly(d.it.id,n+' is due soon',d.text);continue}
    const e=d.guess?' (estimated from your usual riding)':'';
    push(at9(d.date,-7),n+' due in a week',d.text+e);
    push(at9(d.date,-1),n+' due tomorrow',d.text+e);
    push(at9(d.date),n+' due today',d.text+e);
    if(!d.guess&&!d.once)for(const k of[1,8,15,22])push(at9(d.date,k),n+' is overdue','Was '+d.text);
  }
  // One date for one bike, or [[date, bike name]] for several.
  const many=Array.isArray(lastRead);
  for(const[r,n]of many?lastRead:lastRead?[[lastRead]]:[])for(const k of[7,14,21,28,56,84,112,140,168])push(at9(r,k),n?'Update the odometer of '+n:'Update your odometer','A fresh reading keeps your service reminders accurate.');
  return Object.keys(day).sort().slice(0,60).map(k=>{
    const x=day[k],id=+k.replace(/-/g,'');
    return x.length===1?{...x[0],id}:{id,at:x[0].at,title:x.length+' reminders for your '+(many?'bikes':'ADV160'),body:x.map(y=>y.title).join('. ')+'.'};
  });
}
