// The Filipino words: how phrases are matched, and what is never touched.
import A from'assert';import{buildSync}from'esbuild';import fs from'fs';import os from'os';
const o=os.tmpdir()+'/fil-'+process.pid+'.mjs';buildSync({entryPoints:['fil.js'],bundle:true,format:'esm',outfile:o,logLevel:'error'});const{tr,own,mark,known,DICT}=await import(o);fs.unlinkSync(o);
for(const[i,l]of DICT.entries())A(l.length===2&&l[0]&&l[1],'line '+i+' '+l);
// Every number and every {} in the English comes back in the Filipino.
const H=/#|\{\}|\{\d\}/g;for(const[e,f]of DICT){const a=(e.match(H)||[]).length,b=new Set((f.match(H)||[]).map((x,i)=>/\d/.test(x)?x:x+i)).size;A(b>=a,'lost a value: '+e+' | '+f);const n=s=>(s.replace(H,'').match(/\d[\d,.]*\d|\d/g)||[]).sort().join(' ');if(/₱/.test(e))A.equal(n(f),n(e),e)}
A.equal(tr('Engine oil'),'Engine oil');A.equal(tr('Schedule'),'Iskedyul');A.match(tr('Mon, Dec 28'),/Lun, Dis 28/);A.equal(tr('  Schedule\n'),'  Iskedyul\n');A.equal(tr(''),'');A.equal(tr('1,788 km'),'1,788 km');
A.equal(tr(mark('Schedule')),'Schedule');A.equal(mark(''),'');A(known('First change at 1,000 km. 10W-30, JASO MB.'));A(!known('My own note'));
own(['Rain','Tire','Goldie']);A.match(tr('Update the odometer of Goldie'),/Goldie$/);A.equal(tr('Zebra crossing'),'Zebra crossing');
A.equal(tr('Engine oil is overdue'),'Lampas na: Engine oil');A.match(tr('The fine starts at ₱3,000.'),/₱3,000|The fine/);
const t=Date.now();for(let i=0;i<3000;i++)tr('Unknown words number '+i+' in a long sentence, with a comma and more.');A(Date.now()-t<3000,'slow '+(Date.now()-t));
console.log('filipino OK',DICT.length);
