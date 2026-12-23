// What the coming services may cost, only from prices the rider paid before. Pure.
const byNew=(a,b)=>b.date.localeCompare(a.date)||(b.at??0)-(a.at??0);
// ds: due list. Each price comes from the newest visit that was only for that item, or from a shared visit, which is counted once.
export function forecast({ds,logs,today,until,skip=()=>false,perKm=null,km=0}){
  const L=logs.filter(l=>l.cost>0).sort(byNew),seen=new Set(),rows=[],none=[];
  for(const d of ds){
    if(skip(d.it)||d.s==='none')continue;
    const day=d.s==='over'?today:d.date;if(!day||day>until)continue;
    const w=L.filter(l=>(l.type==='service'||l.type==='repair')&&l.items?.includes(d.it.id)),l=d.it.renew?L.find(l=>l.type==='expense'&&l.note===d.it.name):w.find(l=>l.items.length===1)||w[0];
    if(!l){none.push(d.it.name);continue}
    const with_=(l.items?.length||1)>1,again=seen.has(l);seen.add(l);
    rows.push({id:d.it.id,name:d.it.name,day:d.s==='over'?null:day,cost:l.cost,from:l.date,shared:with_,again});
  }
  const work=rows.filter(r=>!r.again).reduce((s,r)=>s+r.cost,0),fuel=perKm&&km?perKm*km:null;
  return{rows,none,work,fuel,total:work+(fuel||0)};
}
