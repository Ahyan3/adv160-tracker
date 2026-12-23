// Works out the total odometer from a trip meter. Pure, so it can be tested.
const newest=(a,b)=>b.date.localeCompare(a.date)||(b.at||0)-(a.at||0);
const NEAR=10*60e3,r1=n=>Math.round(n*10)/10;
// Readings that count toward the odometer: every total, plus estimates made after the latest total.
export function kmLogs(logs){
  const all=logs.filter(l=>l.km!=null),real=all.filter(l=>!l.est).sort(newest)[0];
  return all.filter(l=>!l.est||!real||newest(l,real)<0);
}
// kind 'a' or 'b'. Returns {km, est, how} or {how:'none'} when there is nothing to count from.
export function fromTrip(logs,kind,val,now){
  const good=kmLogs(logs),last=good.reduce((m,l)=>Math.max(m,l.km),0);
  const same=good.filter(l=>!l.est&&l.type==='odo'&&l.at&&now-l.at>=0&&now-l.at<NEAR).sort(newest)[0];
  if(same)return{km:same.km,est:false,how:'paired'};
  const base=logs.filter(l=>l.km!=null&&l.trip?.kind===kind).sort(newest)[0];
  if(!base)return{how:'none'};
  const km=r1(base.km+val-base.trip.val);
  if(val<base.trip.val||km<last-1)return{km:r1(Math.max(last,base.km+(val<base.trip.val?val:0))),est:true,how:'reset',was:base.trip.val};
  return{km:Math.max(km,last),est:true,how:'counted',added:r1(val-base.trip.val)};
}
// Trip readings saved just before a total get tied to that total.
export const pairable=(logs,now)=>logs.filter(l=>l.trip&&l.km==null&&l.at&&now-l.at>=0&&now-l.at<NEAR);
