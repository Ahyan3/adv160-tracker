// Turns the bike's current state into "Best to do" and "Bad to do". Pure, so it can be tested.
export const TIPS={
  oil:['Change the engine oil (10W-30, JASO MB), then reset the oil change indicator.','Do not keep stretching an overdue oil change, or fill it with a different grade.'],
  'final-drive':['Change the final drive oil.','Do not ignore a whine from the rear wheel area.'],
  'air-cleaner':['Replace the air cleaner element.','Do not wash or oil the old element to reuse it.'],
  cvt:['Have the CVT cleaned and the belt checked.','Do not ignore shudder, squeal or slipping when you pull away.'],
  belt:['Replace the drive belt.','Do not take a long trip on an overdue belt. If it breaks, the bike stops.'],
  plug:['Replace the spark plug.','Do not ignore hard starting or misfires.'],
  brakes:['Check the brake pads and disc.','Do not keep riding on thin pads or with grinding brakes.'],
  'brake-fluid':['Replace the brake fluid (DOT 3 or DOT 4).','Do not top up from an old, already opened bottle.'],
  coolant:['Replace the radiator coolant.','Do not open the radiator cap while the engine is hot.'],
  tires:['Check both tire pressures while the tires are cold.','Do not set tire pressure right after a ride. Warm tires read high.'],
  registration:['Renew the registration.','Do not ride with an expired registration.'],
  insurance:['Renew the insurance.','Do not ride uninsured.'],
};
export const LIGHTS={
  temp:['Coolant temperature light','Stop somewhere safe, switch the engine off and let it cool. Then check the coolant reserve tank and hoses.','Do not keep riding while it overheats, or open the radiator cap hot.'],
  engine:['Engine (PGM-FI) light on with the engine running','Slow down and have a Honda dealer inspect the bike as soon as you can.','Do not ride hard or put off the inspection.'],
  abs:['ABS light still on while riding','Have the ABS checked. The brakes still work, but without ABS.','Do not brake hard on wet or loose roads until it is fixed.'],
  tc:['Torque control (T) light still on while riding','Have the torque control checked. You can still ride, but open the throttle gently.','Do not accelerate hard on wet or loose roads.'],
  oil:['Oil change indicator',TIPS.oil[0],TIPS.oil[1]],
  fuel:['First fuel segment flashing','Refuel soon. About 1.3 L was left when it started flashing.','Do not run the tank dry.'],
};
export function advise(ds,logs,kml,journal=[],flats=[]){
  const good=[],bad=[],add=(rank,now,a,why,b)=>{if(!good.some(x=>x.text===a))good.push({rank,now,text:a,why});if(b&&!bad.some(x=>x.text===b))bad.push({rank,text:b})};
  const byNew=(a,b)=>b.date.localeCompare(a.date)||(b.at||0)-(a.at||0);
  const chk=logs.filter(l=>Array.isArray(l.lights)).sort(byNew)[0];
  if(chk){
    const oil=logs.some(l=>(l.type==='service'||l.type==='repair')&&l.items?.includes('oil')&&byNew(l,chk)<=0);
    ['temp','engine','abs','tc','oil','fuel'].forEach((k,i)=>{if(!chk.lights.includes(k)||(k==='oil'&&oil))return;const L=LIGHTS[k];add(i-10,k!=='fuel',L[1],L[0]+', from your last check',L[2])});
    if(chk.bars!=null&&chk.bars<=1&&!chk.lights.includes('fuel')&&!logs.some(l=>l.type==='fuel'&&byNew(l,chk)<=0))add(-4.5,false,'Refuel soon.','Fuel showed '+chk.bars+' of 8 bars on your last check','Do not run the tank dry.');
    const v=chk.volts;
    if(v){
      if(chk.running?v<13||v>15:v<12.4)add(-4,true,chk.running?'Have the battery and charging system tested.':'Charge the battery and have it tested.',v+' V with the engine '+(chk.running?'running':'off')+' (general guide, not a Honda limit)','Do not leave the ignition on with the engine off.');
    }
    if(chk.avg&&kml&&chk.avg<kml*.85)add(500,false,'Check tire pressure, dragging brakes and the air cleaner.','Panel shows '+chk.avg+' km/L, below your logged '+kml.toFixed(1),null);
  }
  // The rider's own words and judgment, never a diagnosis.
  for(const j of journal)if(!j.resolved&&(j.status==='critical'||j.status==='attention')){
    const c=j.status==='critical';
    add(c?-9.5:-3,true,'Have a mechanic check: '+j.symptom,(c?'You marked this Critical':'You marked this Attention required')+' in your journal on '+j.date,c?'Do not ride until this is checked: '+j.symptom:null);
  }
  for(const f of flats)add(f.now?-6:90,f.now,f.text,f.why+f.date,f.bad);
  for(const d of ds){
    if(d.s!=='over'&&d.s!=='soon')continue;
    const t=TIPS[d.it.id]||[d.it.name+'.',null];
    add(d.s==='over'?0:100+d.rank,d.s==='over',t[0],(d.s==='over'?'Overdue. ':'Due soon. ')+d.text+(d.it.src==='estimate'?' (estimated interval)':''),t[1]);
  }
  const none=ds.filter(d=>d.s==='none').map(d=>d.it.name);
  const by=(a,b)=>a.rank-b.rank;good.sort(by);bad.sort(by);
  const now=good.filter(g=>g.now).length;
  const head=now?now+(now===1?' thing needs':' things need')+' attention now':good.length?'Nothing overdue, but '+good.length+' coming up':none.length===ds.length?'Not enough logged yet':'Nothing due from what you have logged';
  if(!bad.length)bad.push({text:TIPS.coolant[1]},{text:TIPS.tires[1]});
  return{head,now,good,bad:bad.slice(0,6),none,chk};
}
