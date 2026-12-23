// Rewards looking after the bike, never distance or speed. Pure, so it can be tested.
const D=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)},iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
export const week=(s,n=0)=>{const d=D(s);d.setDate(d.getDate()-(d.getDay()+6)%7+n*7);return iso(d)};
// A week counts when it has at least one entry. The current week never breaks the streak while it is still open.
export function streak(dates,today){
  const on=new Set(dates.filter(d=>d&&d<=today).map(d=>week(d))),now=on.has(week(today));
  let n=0;for(let k=now?0:-1;on.has(week(today,k));k--)n++;
  let best=0,run=0,last=null;for(const w of[...on].sort()){run=last&&week(last,1)===w?run+1:1;best=Math.max(best,run);last=w}
  return{n,best,now,last8:[-7,-6,-5,-4,-3,-2,-1,0].map(k=>on.has(week(today,k)))};
}
export function stickers({logs,journal,items,gear,must,best,tanks,backup}){
  const work=logs.filter(l=>l.type==='service'||l.type==='repair'),has=id=>work.some(l=>l.items?.includes(id));
  return[
    ['start','First entry','Save anything in the log',logs.length+journal.length>0],
    ['oil','Fresh oil','Log an oil change',has('oil')],
    ['brakes','Stopping power','Log a brake pads check',has('brakes')],
    ['tires','Right pressure','Log a tire pressure check',has('tires')],
    ['four','Four weeks','Check in 4 weeks in a row',best>=4],
    ['twelve','Twelve weeks','Check in 12 weeks in a row',best>=12],
    ['book','By the book','Confirm an interval from your booklet or dealer',items.some(i=>(i.src==='manual'||i.src==='dealer')&&i.srcNote&&!/not confirmed/.test(i.srcNote))],
    ['fuel','True mileage','Log two full tanks',tanks>0],
    ['eyes','Good ears','Resolve a journal entry',journal.some(j=>j.resolved)],
    ['gear','Geared up','Tick every must-have accessory',must.every(g=>gear[g])],
    ['backup','Safe copy','Make a backup',!!backup],
  ].map(([id,name,how,got])=>({id,name,how,got}));
}
