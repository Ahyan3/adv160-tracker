// A small PDF writer: A4 pages, two built-in fonts, text and lines. No library needed. Pure.
const W1='278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584'.split(' ').map(Number);
const X={'€':128,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'…':133,'™':153};
// The built-in fonts hold Western letters, ñ included. The peso sign is not in them, so it is written as PHP.
export const plain=s=>[...String(s??'').normalize('NFC').replace(/₱\s?/g,'PHP ').replace(/\s+/g,' ')].map(c=>{const n=c.codePointAt(0);return(n>=32&&n<127)||(n>=161&&n<=255)||X[c]?c:/\p{M}|\p{Cf}/u.test(c)?'':'?'}).join('');
export const width=(s,z,b)=>[...s].reduce((t,c)=>t+(W1[c.charCodeAt(0)-32]??600),0)*z/1000*(b?1.07:1);
export function wrap(s,w,z,b){
  const out=[];let l='';
  for(let x of plain(s).split(' ')){
    if(l){if(width(l+' '+x,z,b)<=w){l+=' '+x;continue}out.push(l);l=''}
    while(width(x,z,b)>w){let n=x.length-1;while(n>1&&width(x.slice(0,n),z,b)>w)n--;out.push(x.slice(0,n));x=x.slice(n)}
    l=x;
  }
  if(l||!out.length)out.push(l);return out;
}
const bytes=s=>Uint8Array.from([...s].map(c=>X[c]??c.charCodeAt(0))),lit=s=>'('+plain(s).replace(/[\\()]/g,'\\$&')+')';
export function doc(){
  const pages=[];let p;
  const D={W:595,H:842,page(){p=[];pages.push(p)},
    text(x,y,s,{z=10,b=false,g=0}={}){p.push(`${g} g BT /F${b?2:1} ${z} Tf ${x.toFixed(1)} ${(842-y).toFixed(1)} Td ${lit(s)} Tj ET`)},
    line(x,y,x2,g=.8){p.push(`${g} G .7 w ${x} ${(842-y).toFixed(1)} m ${x2} ${(842-y).toFixed(1)} l S`)},
    get n(){return pages.length},each(f){pages.forEach((q,i)=>{p=q;f(i+1,pages.length)})},
    out(title){
      const o=[],add=s=>o.push(s);const kids=pages.map((_,i)=>5+i*2);
      add('<< /Type /Catalog /Pages 2 0 R >>');add(`<< /Type /Pages /Kids [${kids.map(k=>k+1+' 0 R').join(' ')}] /Count ${pages.length} >>`);
      for(const f of['Helvetica','Helvetica-Bold'])add(`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`);
      for(const[i,q]of pages.entries()){const s=q.join('\n');add(`<< /Length ${bytes(s).length} >>\nstream\n${s}\nendstream`);add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${kids[i]} 0 R >>`)}
      add(`<< /Title ${lit(title)} /Producer (ADV160 Tracker) >>`);
      let s='%PDF-1.4\n';const at=[];let n=bytes(s).length;const B=[bytes(s)];
      o.forEach((x,i)=>{at.push(n);const u=bytes(`${i+1} 0 obj\n${x}\nendobj\n`);B.push(u);n+=u.length});
      B.push(bytes(`xref\n0 ${o.length+1}\n0000000000 65535 f \n${at.map(a=>String(a).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${o.length+1} /Root 1 0 R /Info ${o.length} 0 R >>\nstartxref\n${n}\n%%EOF\n`));
      const u=new Uint8Array(B.reduce((t,x)=>t+x.length,0));let k=0;for(const x of B){u.set(x,k);k+=x.length}return u;
    }};
  return D;
}
// rows: [{date, km, title, more:[…], shop, cost}] newest first. facts: [[label, value]]. open: lines about problems.
export function historyPdf({name,facts,rows,open,total,made,note}){
  const d=doc(),L=40,R=555,C={date:L,km:112,work:172,shop:356,cost:484};let y;
  const top=()=>{d.page();y=48},head=()=>{for(const[k,t]of[['date','Date'],['km','Odometer'],['work','Work done'],['shop','Shop and mechanic'],...(total!=null?[['cost','Cost']]:[])])d.text(C[k],y,t,{b:true,z:9,g:.35});y+=6;d.line(L,y,R,.4);y+=14};
  const h=t=>{if(y>730)top();y+=12;d.text(L,y,t,{b:true,z:13});y+=18};
  top();for(const l of wrap(name,515,20,true)){d.text(L,y,l,{b:true,z:20});y+=24}d.text(L,y-4,'Service history, made '+made,{z:11,g:.35});y+=18;
  for(const[k,v]of facts)wrap(v,380,10).forEach((l,i)=>{if(!i)d.text(L,y,k,{g:.35});d.text(150,y,l);y+=15});
  h('Services and repairs');
  if(!rows.length){d.text(L,y,'No services or repairs are logged.');y+=16}
  else{head();for(const r of rows){
    const w=wrap(r.title,176,10,true),m=r.more.flatMap(x=>wrap(x,176,9)),s=wrap(r.shop||'',120,9),c=total!=null&&r.cost?wrap(r.cost,71,10):[],n=Math.max(w.length*13+m.length*11.5,s.length*12,13);
    if(y+Math.min(n,700)>780){top();head()}
    d.text(C.date,y,r.date,{z:9.5});d.text(C.km,y,r.km,{z:9.5});let q=y;s.forEach((l,i)=>l&&d.text(C.shop,y+i*12,l,{z:9}));c.forEach((l,i)=>d.text(C.cost,y+i*12,l));
    for(const l of w){d.text(C.work,q,l,{b:true});q+=13}
    for(const l of m){if(q>790){top();q=y}d.text(C.work,q,l,{z:9,g:.25});q+=11.5}
    y=Math.max(q,y+s.length*12);d.line(L,y-4,R);y+=11}
    if(total!=null){if(y>770)top();d.text(C.shop,y,'Total logged',{b:true});d.text(C.cost,y,total,{b:true});y+=16}}
  if(open){h('Open problems');for(const o of open.length?open:['None in the journal.'])for(const l of wrap(o,515,10)){if(y>785)top();d.text(L,y,l);y+=14}}
  d.each((i,n)=>{d.line(L,800,R);d.text(L,813,note,{z:8,g:.35});d.text(R-width(`Page ${i} of ${n}`,8),813,`Page ${i} of ${n}`,{z:8,g:.35})});
  return d.out(name+' service history');
}
