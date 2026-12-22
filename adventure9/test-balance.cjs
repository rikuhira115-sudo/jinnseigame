'use strict';
const assert=require('node:assert/strict');
const B=global.Bay=require('./rules.js'), S=require('./events.js'), T=require('./tour.js')(B,S);
const player={name:'テスト',sex:'男',preset:0};
function choose(s,n,c){
  const flow=S.begin(s,{k:'l'},T.raiseOffer(s));
  assert(flow.event.exam);
  assert(flow.advance());assert(flow.advance(c));assert(flow.advance(n));
  const shot=[s.rank,s.cash];flow.advance(n);assert.deepEqual([s.rank,s.cash],shot);
  return flow.picked
}
let exams=0;
for(const j of B.jobs.filter(j=>j.id!==6))for(let rank=0;rank<3;rank++){
  for(let n=1;n<=10;n++)for(const c of [0,1]){
    const s={...B.initial(),age:25,job:j.id,player,rank};
    const cash=s.cash,pass=c===1&&n<=6;
    const r=choose(s,n,c);
    assert.equal(s.rank,rank+Number(pass));assert.equal(!!r.promoted,pass);
    assert.equal(s.cash-cash,c===0?1800:pass?0:300);
    const pay=T.pay(s,5);
    assert.equal(pay.own,j.rates[s.rank]*(j.variable?5:1));
    assert.equal(pay.trial,s.rank<3);exams++
  }
}
for(const mod of [{job:null},{job:6},{rank:3},{age:64.5},{age:65},{age:17},{student:true},{pays:30},{mode:'quick',age:64}]){
  assert.equal(T.raiseOffer({...B.initial(),age:29,job:0,...mod}),null)
}
for(let i=0;i<B.paydays.length;i++){
  const ids=B.track(i?B.paydays[i-1]:0,100,0);
  assert.equal(ids.pop(),B.paydays[i]);
  const seq=ids.map(i=>B.cells[i].k).join('');
  assert(seq.split('l').length>=3,seq);
  assert(!/(.)\1\1\1|[rx]{2}/.test(seq),seq);
}
for(const id of B.forks)assert.equal(B.track(id,100,1).at(-1),B.track(id,100,0).at(-1));
const m=T.create('full',[{player},{player}]);const [a,b]=m.players;
for(const p of m.players){p.age=25;p.contacts={0:100,2:10}}
assert.equal(T.partnerPlan(a),0);T.propose(m,a,T.partnerPlan(a),50);assert.equal(T.partnerPlan(b),2);
assert(b.blocked.includes(0));assert(!(0 in b.contacts));

// Paired, first 36 half-years. The two journeys use identical movement,
// allowance and club choices, no item use and no shortcuts.
const rng=seed=>()=>((seed=seed*16807%2147483647)/2147483647);
const sims=1000;
function travel(path){
 let growth=0,meet=0,dates=0,turns=0,decisions=0;
 for(let seed=1;seed<=sims;seed++){
   const dice=rng(29011*seed+4157);Math.random=rng(18827*seed+1723);
   const m=T.create('full',[{player}]),s=m.players[0];m.stage='play';
   while(s.age<18){
     T.prepare(m,s);if(s.age===12||s.age===15)s.club=0;
     const n=1+Math.floor(dice()*10),pay=1+Math.floor(dice()*10);
     const at=B.track(s.pos,n).at(-1)??s.pos,turn=B.cells[at].roads?.[1]==='恋愛通り'&&at!==(B.track(s.pos,n,0).at(-1));
     if(turn)decisions++;
     s.pos=B.track(s.pos,n,Number(path&&turn)).at(-1);
     const k=B.effective(s,B.cells[s.pos].k);
     if(k==='p')T.pay(s,pay);
     else{
       const id=T.partnerPlan(s);
       const e=k==='h'?(id===undefined?S.introduction(s,S.newcomer(s)):S.date(s,S.contact(s,id))):T.special(m,s,{k});
       const run=S.begin(s,{k},e);
       if(run.phase==='intro'){run.advance();assert(run.advance(0))}
       assert(run.advance());
       growth+=Number((run.picked.delta||0)>0);
       meet+=Number(!!run.event.meet);
       dates+=Number(!!run.picked.love)
     }
     T.turnEnd(m,s);turns++
   }
 }
 assert.equal(turns,36*sims);
 const mean=v=>Number((v/sims).toFixed(2));
 return {growth:mean(growth),meet:mean(meet),dates:mean(dates),decisions:mean(decisions)}
}
const main=travel(0),side=travel(1);
console.log({exams,sims,main,side});
assert(main.growth>side.growth+1.5);
assert(side.meet>main.meet+1);assert(side.dates>main.dates+1);
if(process.argv[2])require('node:fs').writeFileSync(process.argv[2],JSON.stringify({sims,main,side},null,2));
