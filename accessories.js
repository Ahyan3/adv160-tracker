// What to buy, by topic. General riding advice, not a Honda list. Ticks are stored in settings/gear by id, so ids never change.
// Each item: id, name, must-have, why, what to look for, what to avoid, price seen, example seen, shop link.
const M='https://www.motoworld.com.ph/collections/',i=(id,name,must,why,look,avoid,price='',seen='',url='')=>({id,name,must,why,look,avoid,price,seen,url});
export const SEEN='23 December 2026';
export const TABS=[
  ['wear','To wear','helmet',[
    i('helmet','Full-face helmet that fits',1,'Your most important protection. It also covers your chin.',['A real ICC or PS mark on the helmet itself','Snug all around, with no pressure pain after 10 minutes','It does not roll off when you push it from the back with the strap closed'],'A used helmet, or one that was in a crash. You cannot see the damage inside.','₱3,990 to ₱15,770','RYO RF-6V from ₱3,990, LS2 Stream II from ₱4,990',M+'motorcycle/products/ls2-ff808-stream-ii-mono-motorcycle-full-face-helmet'),
    i('gloves','Riding gloves',1,'Hands hit the road first in a fall.',['Hard knuckles and a padded palm','A strap that closes at the wrist','Mesh on the back for hot days'],'Bicycle or half-finger gloves.','₱800 to ₱2,490','LS2 Dart 2 at ₱800, Komine GK-2475 mesh at ₱2,490',M+'motorcycle/products/ls2-dart-2-gloves'),
    i('jacket','Mesh riding jacket with armor',0,'Protects your shoulders, elbows and back. Mesh lets air through in the heat.',['Armor marked CE at the elbows, shoulders and back','Fits close, so the armor does not slide','A light color or reflective strips'],'A fashion jacket with soft foam only.','₱3,480 to ₱11,800','Komine JK-181 mesh at ₱3,480',M+'motorcycle-gears-apparels/products/komine-jk-181-enigma-light-mesh-jacket'),
    i('boots','Riding shoes or boots',0,'Your feet and ankles are close to the road, and you put them down at every stop.',['Covers the ankle','A sole that grips when wet','Laces that tuck in or close with a strap'],'Slippers and sandals.','₱5,000 to ₱17,000, from an undated MotoDeal guide'),
    i('pants','Knee guards or riding pants',0,'Knees often hit the road in a low-speed fall.',['Hard caps with straps that do not slip','Thin enough to wear over or under normal pants'],'Shorts on any ride.'),
    i('plugs','Ear plugs',0,'Wind noise is tiring on long rides. You should still hear horns.',['Plugs made for motorcycles, which let voices and horns through'],'Music so loud that it hides traffic.'),
  ]],
  ['rainy','Rain','rain',[
    i('rain','Rain suit, jacket and pants',1,'Keeps you warm and focused in heavy rain.',['Two pieces, large enough to go over your riding gear','A bright color or reflective strips','Elastic or straps at the ankles'],'A poncho. It can catch the wind or the rear wheel.','₱1,960 to ₱4,990','Hevik HRV109 from ₱1,960, Givi RRS06 at ₱2,990',M+'motorcycle-rainwear'),
    i('docs','Waterproof pouch for OR, CR and license',1,'You need them at every checkpoint.',['A zip or roll top that seals','Fits the CR without folding it many times'],'Keeping the only copies loose under the seat.'),
    i('covers','Waterproof shoe covers',0,'Wet shoes stay wet all day.',['A grooved sole, so your foot does not slip at a stop'],'Plastic bags over your shoes. They are slippery.'),
    i('visor','Clear visor and anti-fog',0,'Fog and scratches hide the road in rain and at night.',['A spare clear visor for your helmet model','A pinlock insert or anti-fog spray made for visors'],'A dark visor at night or in heavy rain.'),
    i('bikecover','Bike cover',0,'Keeps sun and rain off the seat and panel when you park outside.',['Holes or a strap for a lock','A soft inside'],'Putting it on while the exhaust is still hot.'),
  ]],
  ['secure','Security','lock',[
    i('lock','Disc lock or alarm lock',1,'The smart key does not stop someone from lifting or pushing the bike.',['A pin that fits the holes of your front brake disc','A bright reminder cable to the handlebar, so you never ride off with it on','Spare batteries that are easy to find, if it has an alarm'],'Leaving it on when you ride off. It can damage the brake and make you fall.','₱139 to ₱716','Eight alarm disc locks in a Lazada guide from August 2026','https://auto.lazada.com.ph/disc-brake-lock-with-alarm-buying-guide-key-specs-for-motorcycle-security-ph/'),
    i('chain','Chain or U-lock',0,'Ties the bike to something fixed, which a disc lock cannot do.',['Hardened steel','Long enough to go around the frame and a post'],'Locking only a wheel, or letting the chain lie on the ground.'),
    i('tracker','GPS tracker',0,'Helps you find the bike if it is taken.',['Battery backup and a fuse','Fitted by a shop that knows the ADV160 wiring'],'Going after a stolen bike yourself. Give the location to the police.'),
    i('keybat','Spare battery for the smart key',0,'A weak key battery can leave you stranded.',['The exact type printed in your manual','A sealed pack from a known brand'],'Old stock without an expiry date.'),
  ]],
  ['tools','Tires and tools','tirekit',[
    i('gauge','Tire pressure gauge',1,'Makes the monthly pressure check in this app quick.',['Reads psi or kPa like your manual','A short or angled head that fits the small wheels'],'Guessing by pressing the tire with your thumb.'),
    i('tirekit','Tubeless tire plug kit',1,'A nail hole can be plugged at the roadside. Have a shop check the tire after.',['For tubeless tires. Look for the word TUBELESS on your tire','A reamer, a plug tool and spare plugs'],'Plugging a cut or hole in the side of the tire. Get it towed.'),
    i('sealant','Sealant for both tires',0,'Can close a small hole in the tread while you ride. It is an extra, not a guarantee and not a permanent repair.',['Made for tubeless motorcycle or scooter tires, and put in before a flat','A dose on the label for your tire size, printed on the side of each tire','The highest speed and how long it lasts, both on the label'],'Mixing two brands, using it on a cut or the side of the tire, or not telling the shop that it is inside.'),
    i('pump','Portable tire inflator',0,'A plug is no use without air.',['Lists motorcycles as a use','Reaches the pressure in your manual','Its own battery, and it stops by itself at the set pressure'],'Leaving a battery pump under the hot seat for months without charging it.','₱669 to ₱2,539','Ten models in a mybest guide','https://ph.my-best.com/16386'),
    i('multi','Small tool set',0,'For a loose mirror, a panel screw or a battery terminal.',['The sizes your bike uses','A pouch, so nothing rattles'],'Taking apart brakes or the CVT at the roadside.'),
    i('jump','Jump starter',0,'The ADV160 has no kick start, so a flat battery stops you.',['Made for 12 V motorcycles','Protection against wrong connection'],'Connecting it to a car with the engine running.'),
  ]],
  ['carry','Carrying','box',[
    i('box','Top box and bracket',0,'More room than under the seat.',['A bracket made for your ADV160 model year','Stay within the weight limit of both the bracket and the box','A size that holds what you carry, not the largest one'],'Heavy things in the top box. High weight at the back makes steering light. LTO rules are under Riding advice, Road rules.'),
    i('phone','Phone mount with a damper',0,'Vibration can damage a phone camera.',['A vibration damper','A lock that needs two actions to open','A place that does not hide the panel'],'Touching the phone while you ride.'),
    i('cable','Charging cable',0,'The ADV160 has a charging port in the front compartment.',['The right plug for the port. Check yours before you buy','Short, with the port closed when it rains'],'Charging a wet phone.'),
    i('net','Cargo net or straps',0,'Loose cargo can fall into the rear wheel.',['Hooks covered with rubber','Flat straps with a buckle for heavier things'],'Hanging bags from the handlebar.'),
    i('comm','Helmet intercom',0,'Hear directions without looking at a screen.',['Fits your helmet without cutting the foam','Buttons you can use with gloves'],'Long calls while you ride.'),
  ]],
  ['protect','Bike and extras','crash',[
    i('crash','Crash guard or frame sliders',0,'Protects the body panels if the bike tips over.',['Made for your ADV160 model year','Does not touch the ground when you lean, or block a service cover'],'Resting your feet on it while you ride.'),
    i('lights','Auxiliary lights',0,'For dark roads without street lights.',['At most two, white or yellowish, no higher than the handlebar','A relay, a fuse and their own switch'],'Using them in town or when you meet other vehicles. The rule is under Riding advice, Road rules.'),
    i('vest','Reflective vest or strips',0,'Drivers see you earlier at night and in rain.',['Visible from the front, back and sides','Fits over your jacket without flapping'],'Dark clothes on unlit roads.'),
    i('screen','Panel screen protector',0,'Prevents scratches.',['Cut for the panel of your model year','Fitted without bubbles, because they make the photo check harder'],'Glass cleaner on the panel.'),
    i('cam','Dash cam',0,'Useful proof after an accident.',['Waterproof, front and rear','Wired with a fuse, and off when the bike is off'],'A camera that hides the panel or a mirror.'),
    i('aid','Small first aid kit',0,'For cuts and scrapes until help comes.',['Gauze, bandage, antiseptic and gloves','A waterproof bag that fits under the seat'],'Pulling off an injured rider’s helmet, unless they cannot breathe.'),
  ]],
];
export const ITEMS=TABS.flatMap(t=>t[3]);
// The older shape, used by the stickers and the part pictures.
export const GEAR=[['Must have',ITEMS.filter(x=>x.must)],['Good to have',ITEMS.filter(x=>!x.must)]].map(([h,l])=>[h,l.map(x=>[x.id,x.name,x.why])]);
