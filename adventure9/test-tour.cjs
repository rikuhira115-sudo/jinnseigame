'use strict';
const assert=require('node:assert/strict');
const B=global.Bay=require('./rules.js'),S=require('./events.js'),T=require('./tour.js')(B,S);
// Check real player state after every event in the party simulations.
const begin=S.begin;
let changed=0,wrong=0;
S.begin=(s,...args)=>{
 const run=begin(s,...args),advance=run.advance;
 const state=()=>[s.cash,s.items.length,s.autographs.length,s.shield,s.loveCard,s.exact,s.change,s.lesson,s.trek,s.express,s.mentor,s.rank,s.house,
    ...s.stats,JSON.stringify(s.contacts),...s.children.map(c=>c.level)].join('/');
 run.advance=i=>{
   if(run.phase!=='action')return advance(i);
   const before=state(),ok=advance(i);
   if(run.event.qid!=null&&run.picked.right===false){assert.equal(state(),before);wrong++}
   else{assert.notEqual(state(),before,JSON.stringify([run.event.title,run.picked]));changed++}
   return ok
 };
 return run
};
const pads=require('./pads.js');
let seed=9667;
Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
const game=(n=6,mode='short')=>T.create(mode,Array.from({length:n},(_,id)=>({player:{name:'test'+id,preset:id,sex:id%2?'女':'男'},cpu:true})));
const copy=m=>JSON.parse(JSON.stringify(m));
for(const job of [10,11,12]){
 for(const rank of [0,1,2]){
  const labels=[];
  for(let n=1;n<=10;n++){
   const s={...B.initial('short'),job,rank};
   const label=B.prize(s,n);
   assert.equal(B.promote(s,n),label);
   assert.equal(s.job,n>=8&&!rank?6:job);
   labels.push(label)
  }
  assert.deepEqual(['昇格','維持',rank?'降格':'解雇'].map(g=>labels.filter(a=>a===g).length),[5,2,3])
 }
}
{
 const m=game(4);
 for(const n of [1,9,1,9])T.rollOrder(m,n);
 assert.deepEqual(m.next,[1,3,0,2]);
 for(const n of [1,4,8,8])T.rollOrder(m,n);
 assert.deepEqual(m.next,[0,2]);
 T.rollOrder(m,7);T.rollOrder(m,10);
 assert.deepEqual(m.order,[3,1,2,0]);assert.equal(m.stage,'orderDone');
}
for(let n=1;n<=6;n++){
 const m=game(n);m.draw=[1,2,6,7];
 const a=T.final(m);
 assert.ok(a.rows.every(r=>r.place===1&&r.award===40000/n));
 assert.equal(a.honors.length,4);assert.ok(a.honors.every(h=>h.winners.length===n));
 assert.deepEqual(T.final(copy(m)),a)
}
{
 const m=game(),[a,b,c]=m.players;
 a.contacts={0:100,2:45};b.contacts={0:60};c.contacts={0:40};
 assert.equal(T.propose(m,a,2,46),false);assert.equal(a.contacts[2],45);
 assert.equal(T.propose(m,a,0,100),true);assert.equal(b.contacts[0],60);assert.ok(!(0 in c.contacts));
 assert.throws(()=>T.propose(m,c,0,10));
 for(let i=0;i<40;i++)assert.notEqual(S.newcomer(c).id,0);
 a.cash=-500;
 assert.throws(()=>T.together(a,2));
 assert.equal(T.together(a,0),null);assert.equal(a.bond,35);
 a.cash=40000;
 const first=T.together(a,1);assert.equal(first.age,0);assert.equal(B.effective(a,'h'),'h');
 a.age=20;T.prepare(m,a);assert.equal(a.deed,1);
 assert.ok(T.buy(a,3,true));assert.equal(a.cash,28950);assert.equal(B.effective(a,'h'),'h');
 assert.equal(T.buy(a,2,false),false);assert.equal(a.deed,0);
 assert.ok(T.together(a,2));assert.equal(a.children.length,2);
 first.level=5;a.age=36;T.growFamily(a);assert.equal(first.wage,0);a.age=40;T.growFamily(a);assert.equal(first.wage,2000);
 assert.equal(a.children[1].wage,200);
 a.job=0;let prev=a.cash;let pay=T.pay(a,9);assert.equal(pay.cash,3500);assert.equal(a.cash,prev+pay.cash);
 a.age=46;T.refresh(a);assert.ok(!T.canLove(a));assert.equal(B.effective(a,'h'),'h');
 assert.throws(()=>T.together(a,0));
 a.age=65;assert.equal(T.familyPay(a).total,2400);
 const resolve=()=>{const run=S.begin(a,{k:'x'},T.accident(a,true));if(run.phase==='intro'){run.advance();run.advance(0)}assert.equal(run.advance(),true);assert.equal(run.advance(),false)};
 prev=a.cash;resolve();assert.equal(a.house,3);assert.equal(a.shield,0);resolve();
 assert.equal(a.cash-prev,8000);assert.equal(a.house,0);assert.equal(a.children.length,2);
 assert.equal(T.familyPay(a).total,2400);assert.equal(T.buy(a,2,false),false);
 a.age=65;const run=S.begin(a,{k:'g'},T.group(m,a,[b]));const v=b.cash;
 const before=a.cash;run.advance();run.advance(0);run.advance();assert.equal(b.cash-v,a.cash-before);
 b.job=12;b.rank=2;T.signature(m,a,b);
 b.age=35;B.transition(b);b.rank=0;assert.equal(T.appraisal(m,a).at(-1).value,1400);
 a.finished=true;prev=a.cash;T.waitPay(a,7);assert.equal(a.cash-prev,700);assert.equal(a.age,65)
}
{
 const m=game(2);m.stage='play';const [a,b]=m.players;
 a.pos=B.end;T.turnEnd(m,a);assert.ok(a.finished);const age=a.age;
 T.turnEnd(m,b);assert.equal(T.current(m),a);
 T.waitPay(a,8);T.turnEnd(m,a);assert.equal(a.age,age);
 b.pos=B.end;T.turnEnd(m,b);assert.equal(m.stage,'results');
}
{
 const pad={axes:[-.85,.1],buttons:[{pressed:true}]};
 const v=pads.signals(pad);
 assert.equal(pads.pressed(v,new Set()),'ok');assert.equal(pads.pressed(v,v),undefined);
 assert.equal(pads.pressed(v,new Set(),{ok:'b1',up:'-0'}),'up')
}
let total=0,turns=0,joined=0,kids=0,waiting=0,got=0,samples=0;
for(const mode of Object.keys(B.modes)){
 for(let seats=1;seats<=6;seats++)for(let i=0;i<40;i++){
   let m=game(seats,mode);
   while(m.stage==='order')T.rollOrder(m,T.roll());
   m.stage='play';const seen=new Set();
   while(m.stage==='play'){
     if(m.round%21===1&&m.cursor===0)m=copy(m);
     const p=T.current(m),age=p.age,done=p.finished;
     const output=T.auto(m);
     assert.ok(output.text&&!output.text.includes('undefined'));
     if(done){waiting++;assert.equal(p.age,age)}
     for(let k=seen.size;k<m.quizzes.length;k++){assert.ok(!seen.has(m.quizzes[k]));seen.add(m.quizzes[k])}
     assert.equal(seen.size,m.quizzes.length);
     T.turnEnd(m,p);assert.ok(m.round<450);
     assert.ok(p.cash===Math.floor(p.cash)&&p.children.length<=6);
     turns++
   }
   assert.equal(new Set(m.draw).size,4);
   const out=T.final(m);
   assert.ok(Math.abs(out.rows.reduce((a,r)=>a+r.award,0)-40000)<.0001);
   for(const p of m.players){
     assert.ok(p.finished&&p.pays===30-p.skip&&p.history.length>=p.turn);
     assert.ok(p.shield>=0&&p.loveCard>=0&&p.deed>=0);
     if(p.spouse!=null)joined++;
     kids+=p.children.length;samples++;got+=T.count(p)
   }
   total++
 }
}
assert.ok(changed>100000&&wrong>0);
console.log('PASS', {changed,wrong,games:total,players:samples,turns,marriages:joined,children:kids,waiting,treasures:got});

