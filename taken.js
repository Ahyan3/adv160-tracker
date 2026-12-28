// The day a photo was taken, from the camera's own note inside a JPEG. Null when there is none.
export function taken(buf){
  try{
    const d=new DataView(buf),n=d.byteLength;if(d.getUint16(0)!==0xFFD8)return null;
    for(let p=2;p+4<n;){
      const m=d.getUint16(p),len=d.getUint16(p+2);if(m>>8!==0xFF||m===0xFFDA)return null;
      if(m===0xFFE1&&d.getUint32(p+4)===0x45786966){
        const t=p+10,le=d.getUint16(t)===0x4949,u2=o=>d.getUint16(t+o,le),u4=o=>d.getUint32(t+o,le);
        const find=(o,tag)=>{for(let i=0,k=u2(o);i<k;i++)if(u2(o+2+i*12)===tag)return u4(o+2+i*12+8);return null};
        const sub=find(u4(4),0x8769),at=sub&&find(sub,0x9003);if(!at)return null;
        let s='';for(let i=0;i<10;i++)s+=String.fromCharCode(d.getUint8(t+at+i));
        const r=/^(20\d\d):(0[1-9]|1[0-2]):(0[1-9]|[12]\d|3[01])$/.exec(s);return r?r.slice(1).join('-'):null;
      }
      p+=2+len;
    }
  }catch{}
  return null;
}
