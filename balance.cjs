// Reproducible CPU audit. node balance.cjs [games per mode/start]
const L=require('./engine.js'),D=require('./data.js'),R=require('./rules.js');
const assert=require('node:assert/strict');
let seed=10001;
Object.defineProperty(global,'crypto',{value:{getRandomValues(buf){seed=(Math.imul(seed,1664525)+1013904223)>>>0;buf[0]=seed>>>24}}});
const count=+process.argv[2]||60;
const C=require('./chapters.js');
const data=[],games=[],seen=new Set(),payroll={},bySize={};
let reversals=0;
const record=(name,value)=>{
  const r=payroll[name]??={count:0,sum:0,square:0};
  r.count++;r.sum+=value;r.square+=value*value;
};
for(const mode of Object.keys(R.modes))for(const adult of [false,true]){
 const start=data.length;
 for(let i=0;i<count;i++){
  const n=i%6+1;
  const s=L.create(D.names.slice(0,n).map(name=>({name,cpu:true})),adult,'share',mode);
  const units=s.players.map(p=>({n,mode,adult,spent:0,plays:0,pay:0,wages:0,bad:0,rolls:0,choices:0,events:0}));
  let steps=0;
  while(s.phase!=='results'){
   assert(++steps<18000);const p=L.player(s),q=units[p.id];
   if(s.phase==='choice'){assert(s.card.options.some(o=>!o.disabled),s.card.heading);q.choices++}
   if(s.phase==='report'){q.events++;if(s.card.trouble)q.bad++}
   if(s.phase==='spin'){q.rolls++;seen.add(s.card.test.kind)}
   if(s.card?.payroll&&L.working(p)){q.pay++;const amount=s.card.payroll.lines[0][1]+(s.card.feature?D.jobs[p.job].hit:0);q.wages+=amount;record(D.jobs[p.job].name,amount)}
   if(s.phase==='ready'&&L.cpuCard(p))q.plays++;
   if(s.card)assert(!/undefined|NaN/.test(s.card.heading+' '+s.card.text),s.card.heading);
   L.cpuStep(s);
  }
  const winner=L.ranking(s)[0];games.push(winner.route);
  const overtook=L.base(winner)<Math.max(...s.players.map(L.base));
  if(overtook)reversals++;
  (bySize[n]??=[]).push(overtook);
  for(const p of s.players){
   assert(p.done&&Number.isFinite(L.total(p))&&p.skill.every(v=>v>=0));
   assert.deepEqual(s.chapters,adult?[20,35,65,0]:[6,12,15,18,20,35,65,0]);
   assert.equal(p.payCount,(adult?14:18)-(p.route==='summit'?1:0));
   assert(p.employed&&p.age>=65&&p.firstJob!=null);
   data.push({...units[p.id],age:p.age,turns:p.turns,win:Number(p===winner),before:L.base(p),value:L.total(p),key:D.jobs[p.firstJob].name,job:D.jobs[p.job].name,degree:+!!p.degree,married:+p.married,kids:p.kids.length,route:p.route,changes:p.history.filter(x=>x.includes('に転職！')).length,cards:p.items.length+(p.lostItems||0),levels:p.skill.filter(v=>v>=C.levels[5]).length,sRank:+p.skill.some(v=>C.level(v)===5),transfers:Object.values(p.gifts).reduce((a,g)=>a+g.amount,0)});
  }
 }
 const g=data.slice(start),avg=k=>+(g.reduce((a,p)=>a+p[k],0)/g.length).toFixed(1);
 console.log(mode,adult?'adult':'child',Object.fromEntries(['turns','age','value','bad','plays','cards','choices','rolls','events','levels','transfers'].map(k=>[k,avg(k)])));
}
const group=(key,g=data.filter(x=>x.n>=2))=>[...new Set(g.map(q=>q[key]))].map(k=>{
 const u=g.filter(x=>x[key]===k),avg=a=>Math.round(u.reduce((t,x)=>t+x[a],0)/u.length);
 return [k,u.length,avg('before'),avg('value'),+(100*u.filter(q=>q.win).length/u.length).toFixed(1)];
});
for(const [name,r] of Object.entries(payroll)){
 const mean=r.sum/r.count,sd=Math.sqrt(Math.max(0,r.square/r.count-mean**2));
 console.log('income',name,r.count,Math.round(mean),Math.round(sd));
}
console.log('4 players only',JSON.stringify(group('key',data.filter(x=>x.n===4))));
console.log('4p final jobs',JSON.stringify(group('job',data.filter(x=>x.n===4))));
console.log('4p marriage',JSON.stringify(group('married',data.filter(x=>x.n===4))));
console.log('4p courses',JSON.stringify(group('degree',data.filter(x=>x.n===4))));
console.log('4p reversal',bySize[4]?.filter(Boolean).length,bySize[4]?.length);
console.log('2-6 reversal',reversals,games.length-bySize[1].length);
for(const mode of Object.keys(R.modes)){
 const g=data.filter(q=>q.mode===mode);
 console.log(mode,'S rank %',Math.round(100*g.filter(q=>q.sRank).length/g.length),'age range',Math.min(...g.map(q=>q.age)),Math.max(...g.map(q=>q.age)));
}
console.log('group, count, before prizes, total, win %');
for(const key of ['key','job','degree','married','route'])console.log(key,JSON.stringify(group(key)));
console.log('players',JSON.stringify(group('n',data)));
console.log('games',games.length,'rolls',[...seen]);
