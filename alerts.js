// Says in plain words what happened to the 15-minute test, and what still stands in the way. Pure, so it can be tested.
// r: what the phone reports (see AlarmCheck.java).
const MIN=60e3;
export function result(r,now,clock){
  if(!r?.at)return null;const late=r.fired?Math.round((r.fired-5000-r.at)/MIN):0;
  if(r.fired)return r.shown?{ok:late<3,text:late<3?'The last test worked: it was set for '+clock(r.at)+' and arrived on time.'+(r.again?' The first alert did not show, so the app showed it again itself.':''):'The last test arrived '+late+' minutes late, at '+clock(r.fired)+'.'}
    :{ok:false,text:'The phone woke the app at '+clock(r.fired)+', and it showed the alert twice, but the phone did not keep it on screen. In Settings, open Notifications, then ADV160 Tracker, and allow every switch there.'};
  if(now<r.at+MIN)return{wait:true,text:'Test set for '+clock(r.at)+'. Close the app and lock the phone until then.'};
  if(!r.waiting)return{ok:false,stopped:true,text:'The last test, set for '+clock(r.at)+', did not arrive. The phone fully stopped the app and removed its alarm.'};
  return{ok:false,text:'The last test, set for '+clock(r.at)+', has not arrived. The alarm is still set, but the phone is holding it back.'};
}
// [done, words, button, action]
export function checks(r){
  const l=[[r.on&&!r.quiet,r.on?r.quiet?'Alerts are set to silent':'Notifications are allowed':'Notifications are blocked','Open settings','app'],
    [r.exact,r.exact?'Alerts can come at the exact time':'Android may deliver alerts late','Open settings','app'],
    [r.free,r.free?'Battery saving does not hold this app back':'Battery saving can hold this app back','Allow','free']];
  if(r.held)l.push([false,'Background use is restricted for this app','Open settings','app']);
  if(r.saver)l.push([false,'Power saving mode is on now, and can delay alerts']);
  return l;
}
