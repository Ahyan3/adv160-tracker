// Flat tire: what to do, what was done, and how to prevent the next one. Pure text and rules, so they can be tested.
// None of the sources is the ADV160 manual, which could not be opened. The app says so.
const H='https://www.manualslib.com/manual/';
export const SRCS=[
  ['Honda PCX160 owner’s manual','https://www.manualslib.com/manual/3257976/Honda-Pcx-160.html?page=268'],
  ['Honda NSS250A owner’s manual',H+'1362464/Honda-Nss250a.html?page=141'],
  ['Continental on sealants for scooter tires','https://www.continental-tires.com/products/b2c/tire-knowledge/puncture-sealants-for-motorcycle-and-scooter-tires'],
  ['Slime','https://slime.com/pages/what-type-of-punctures-will-slime-tire-sealant-seal'],
  ['Ride-On','https://ride-on.com/us/support/technical-faq'],
];
export const STEPS=[
  ['Stop safely','Hold the grips firmly, close the throttle slowly and go straight. Stop away from traffic, on hard ground.'],
  ['Do not ride on the flat tire','It can ruin the tire and the rim, and the bike is hard to control.'],
  ['Find the cause','Turn the engine off. Roll the bike slowly and look for a nail, wire, glass or a cut. A thin wire can hide in a groove.'],
  ['Leave it in for now','It can slow the leak. Pull it out only when you are ready to plug the hole. Take a photo for the shop.'],
];
export const CASES={
  hole:['Small hole in the tread',[
    'You can plug it from the outside with a tubeless plug kit, then add air. If you have no kit, call a tire shop that can come to you.',
    'After a plug, ride gently and no faster than 50 km/h, straight to a shop. Carry no passenger or heavy load.',
    'Have the tire taken off and checked from the inside. Honda calls a plug an emergency repair and tells you to replace the tire as soon as possible.']],
  cut:['Cut, large hole or the side',[
    'Do not plug it, use sealant or ride on it.',
    'Have the bike carried to a shop. This tire needs to be replaced.']],
  dunno:['I cannot see a hole',[
    'Check that the valve cap and valve are not damaged. Add air and listen, or wet the tire with soapy water and look for bubbles.',
    'If the air stays in, ride slowly to a shop and check the pressure on the way. If it does not, have the bike carried.']],
};
// value: [label, words for the log, still needs a shop]
export const FIX={
  none:['Not fixed yet','not fixed yet',1],
  plug:['Plugged from the outside','plugged from the outside',1],
  seal:['Closed with sealant','closed with sealant',1],
  patch:['Repaired from the inside by a shop','repaired from the inside',0],
  new:['New tire','new tire',0],
};
export const PREVENT=[
  ['Sealant in both tires can help','It can close a small hole in the tread, up to about 6 mm, often while you ride. It does not close cuts, large holes or the side of the tire, and it does not prevent every flat.'],
  ['Know its limits first','Buy one made for tubeless motorcycle tires and use the dose on its label. Check its speed limit and how long it lasts. Slime Super Duty, for example, lists about 72 km/h and two years. Never mix two brands. Continental says sealant is never a permanent repair.'],
  ['Tell the shop it is inside','They need to know before they open or patch the tire. A tire maker may also refuse a warranty claim.'],
  ['Carry a plug kit and a pump','Sealant is an extra. A plug kit, a gauge and a small pump help with holes it cannot close.'],
  ['Look at both tires every week','Check the grooves for wire, nails and glass, and measure the pressure cold. A tire that loses air every week may have a slow leak.'],
];
export const NAME={front:'Front tire',rear:'Rear tire'};
// What a flat becomes in the log. Not fixed: an open journal entry marked Critical, in the rider's own words. Fixed: a repair.
export function record({tire,fix,date,cause='',shop='',cost=null},now){
  const flat={tire,fix},name=NAME[tire];
  if(fix==='none')return{coll:'journal',doc:{date,km:null,symptom:name+' is flat',obs:cause&&'Found: '+cause,severity:'High',status:'critical',cause:'',causeOk:false,resolution:'',resolved:'',files:[],flat,at:now}};
  const items=fix==='new'?['tire-'+tire]:[];
  return{coll:'logs',doc:{type:'repair',date,km:null,work:name+' flat, '+FIX[fix][1],items,...(items.length?{names:{[items[0]]:name}}:{}),parts:fix==='new'?name:'',provider:shop,mech:'',cost,note:cause&&'Found: '+cause,files:[],flat,at:now}};
}
// Follow-up for the advice on Home: it ends when a lasting repair or a new tire is logged. No extra alerts.
export function follow(logs,today){
  const out=[],by=(a,b)=>b.date.localeCompare(a.date)||(b.at||0)-(a.at||0);
  for(const tire of['front','rear']){
    const l=logs.filter(l=>(l.type==='repair'||l.type==='service')&&(l.flat?.tire===tire||l.items?.includes('tire-'+tire))).sort(by)[0];if(!l?.flat||l.items?.includes('tire-'+tire))continue;
    const n=tire+' tire',age=(Date.parse(today)-Date.parse(l.date))/864e5;
    if(FIX[l.flat.fix]?.[2])out.push({now:true,date:l.date,text:'Have a shop check the '+n+' from the inside, or replace it.',why:(l.flat.fix==='plug'?'Plugged':'Closed with sealant')+' on ',bad:'Do not go faster than 50 km/h or carry a passenger before the '+n+' is checked.'});
    else if(age<=7)out.push({now:false,date:l.date,text:'Check the '+n+' pressure before you ride this week.',why:'Repaired after a flat on ',bad:null});
  }
  return out;
}
