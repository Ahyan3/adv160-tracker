// Measured fuel use, from one full tank to the next. Pure, so it can be tested.
const by=(a,b)=>a.km-b.km||a.date.localeCompare(b.date)||(a.at||0)-(b.at||0);
export function fuel(logs){
  const fills=logs.filter(l=>l.type==='fuel'&&l.litres>0),tanks=[];
  let start=null,l=0,cost=0,n=0;
  for(const x of fills.filter(x=>x.km!=null).sort(by)){
    if(x.missed)start=null; // a refill before this one was not logged, so the litres would be too low
    if(start){l+=x.litres;n++;cost=cost!=null&&x.cost>0?cost+x.cost:null}
    if(x.full){
      if(start&&x.km>start.km){const km=x.km-start.km;tanks.push({date:x.date,from:start.km,to:x.km,km,litres:l,fills:n,cost,kml:km/l,odd:km/l<15||km/l>90})}
      start=x;l=0;cost=0;n=0;
    }
  }
  const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0),good=tanks.filter(t=>!t.odd),paid=good.filter(t=>t.cost),priced=fills.filter(x=>x.cost>0);
  const last=[...priced].sort((a,b)=>b.date.localeCompare(a.date)||(b.at||0)-(a.at||0))[0];
  return{tanks,last:good.at(-1)||null,
    kml:good.length?sum(good,t=>t.km)/sum(good,t=>t.litres):null,
    perKm:paid.length?sum(paid,t=>t.cost)/sum(paid,t=>t.km):null,
    price:priced.length?sum(priced,x=>x.cost)/sum(priced,x=>x.litres):null,
    lastPrice:last?last.cost/last.litres:null,spent:sum(priced,x=>x.cost),litres:sum(fills,x=>x.litres)};
}
// Fills in the missing one of litres, cost and price per litre.
export function solve({litres,cost,price}){
  if(!litres&&cost&&price)litres=Math.round(cost/price*100)/100;
  else if(litres&&!cost&&price)cost=Math.round(litres*price*100)/100;
  else if(litres&&cost&&price&&Math.abs(litres*price-cost)>Math.max(1,cost*.02))return{error:'Litres, cost and price per litre do not match. Clear one of them and the app works it out.'};
  return{litres,cost};
}
