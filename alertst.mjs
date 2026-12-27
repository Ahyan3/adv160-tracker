import{result,checks}from'./alerts.js';import A from'assert';
const c=t=>'t'+t/6e4,at=100*6e4,R=(x,n=130)=>result({at,fired:0,shown:false,waiting:true,...x},n*6e4,c);
A.equal(result({at:0},1,c),null);A.equal(R({},50).wait,true);A.deepEqual(R({fired:at+5200,shown:true}).ok,true);A.match(R({fired:at+42*6e4+5000,shown:true}).text,/42 minutes late/);A.match(R({fired:at+5000}).text,/did not keep it on screen/);A.match(R({fired:at+5200,shown:true,again:true}).text,/showed it again itself/);
A.equal(R({waiting:false}).stopped,true);A.match(R({}).text,/holding it back/);
A(checks({on:true,exact:true,free:true}).every(x=>x[0]));A.deepEqual(checks({on:false,exact:false,free:false,held:true,saver:true}).map(x=>x[3]),['app','app','free','app',undefined]);console.log('alerts ok');
