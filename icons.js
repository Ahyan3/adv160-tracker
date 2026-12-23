// Launcher pictures for phones older than Android 8. Newer ones use the vector icon in drawable/.
const{chromium}=require('playwright');const R='android/app/src/main/res/';
(async()=>{const{A,CH,LAMPS}=await import('./logo.js'),b=await chromium.launch(),p=await b.newPage();
const svg=bg=>`<style>*{margin:0}body{background:none;overflow:hidden}svg{display:block}</style><svg viewBox="0 0 72 72" width="100%" height="100%">${bg}<g transform="translate(14.4 16.56) scale(.216)"><path d="${A} ${CH.join(' ')}" fill="#fff"/><path d="${LAMPS}" fill="#F5B81C"/></g></svg>`;
for(const[d,k]of Object.entries({mdpi:1,hdpi:1.5,xhdpi:2,xxhdpi:3,xxxhdpi:4}))for(const[n,bg]of[['ic_launcher','<rect width="72" height="72" rx="16" fill="#20262B"/>'],['ic_launcher_round','<circle cx="36" cy="36" r="36" fill="#20262B"/>']]){await p.setViewportSize({width:48*k,height:48*k});await p.setContent(svg(bg));await p.screenshot({path:`${R}mipmap-${d}/${n}.png`,omitBackground:true})}
await b.close()})()
