'use strict';
const assert=require('node:assert/strict');
const B=global.Bay=require('./rules.js'),S=require('./events.js'),T=require('./tour.js')(B,S);
const game=n=>T.create('short',Array.from({length:n},(_,id)=>({player:{name:'参加者'+id,preset:id,sex:'男'},cpu:id!==0})));
let seed=123456;Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
let moves=0;
for(let count=1;count<=6;count++)for(let owner=0;owner<count;owner++)for(const birth of [false,true])for(let n=1;n<=10;n++){
  const m=game(count),s=m.players[owner];s.children=[{name:'ひな'}];
  m.players.forEach((p,i)=>p.cash=i%2?-73:0);
  const funds=()=>m.players.reduce((sum,p)=>sum+p.cash,0);
  const prev=funds(),money=m.players.map(p=>p.cash),each=n*(birth?50:100);
  const r=T.congratulate(m,s,birth,n);
  assert.equal(prev,funds());assert.equal(r.total,each*(count-1));assert.equal(r.others.length,count-1);
  m.players.forEach((p,i)=>assert.equal(p.cash-money[i],p===s?r.total:-each));
  moves++
}
const gifts=new Set();
for(const age of [20,45.5,46,65,90])for(const full of [true,false]){
  const m=game(2),s=m.players[0];
  Object.assign(s,{age,spouse:0,job:0,children:full?[{name:'りお',age:0,preset:0}]:[]});
  T.refresh(s);
  assert.equal(T.canLove(s),!full&&age<46);assert.equal(B.effective(s,'h'),'h');
  if(T.canLove(s)){assert.equal(T.special(m,s,{k:'h'}),undefined);continue}
  for(let n=0;n<50;n++){
    const special=T.special(m,s,{k:'h'});assert.ok(special.family);
    const cells=()=>s.items.length+s.exact+s.shield;
    const before=cells(),run=S.begin(s,{k:'h'},special);
    assert.ok(run.advance());assert.ok(!run.advance());assert.equal(cells(),before+1);
    assert.equal(s.children.length,full?1:0);assert.deepEqual(s.stats,[10,10,10]);gifts.add(special.title);s.turn++
  }
  s.cash=6000;s.deed=1;assert.ok(T.buy(s,1,true));assert.equal(T.canLove(s),age<46);
  if(age<46&&full){T.damage(s);assert.ok(!T.canLove(s))}
}
assert.equal(gifts.size,4);
const cardTypes=new Set();
let ordinary=0,choice=0;
for(const age of [0,3,9,16,21,33,67]){
 const m=game(1),s=m.players[0];
 Object.assign(s,{age,job:age>=18?0:null,stats:[0,0,0]});T.refresh(s);
 for(let i=0;i<450;i++){
   s.turn=i;s.stats=[0,0,0];
   const run=S.begin(s,{k:'g'}),e=run.event;
   if(e.options){run.advance();run.advance(0)}
   assert.equal(run.advance(),true);
   if(!e.options){
     ordinary++;assert.deepEqual(s.stats,[0,0,0]);if(run.picked.card)cardTypes.add(run.picked.card)
   }else if(run.picked.stat!=null){choice++;assert.ok(s.stats[run.picked.stat]>0);assert.equal(e.options.length,3)}
 }
}
assert.deepEqual([...cardTypes].sort(),['change','exact','express','lesson','loveCard','mentor','shield','trek']);
let all=0;
for(let i=0;i<100;i++){
 const m=game(6);for(const p of m.players)p.age=13;
 const s=m.players[0],e=T.group(m,s,m.players.slice(1)),run=S.begin(s,{k:'g'},e);
 run.advance();run.advance(0);run.advance();
 if(run.picked.stat!=null){
   const ids=[0,...e.peers.map(p=>p.id)];assert.deepEqual(run.picked.gains.map(v=>v.id),ids);
   if(ids.length===6)all++
 }
}
assert.ok(all>0);
// Exercise caps, no-cost choices and the card earned on a postponed proposal.
{
 const m=game(2),[s,q]=m.players;
 const play=(e,i=0)=>{
   const r=S.begin(s,{k:'g'},e);
   if(e.options){assert.ok(r.advance());assert.ok(r.advance(i))}
   assert.ok(r.advance());assert.equal(r.phase,'result');assert.equal(r.advance(),false);
   return r.picked
 };
 const cash=s.cash;
 s.stats=[55,55,55];s.contacts={0:100,1:1};
 let exact=s.exact,shield=s.shield;
 play({title:'上限',options:[{stat:0,text:'達成'}]});
 assert.equal(s.exact,exact+1);assert.deepEqual(s.stats,[55,55,55]);
 play(S.date(s,S.contact(s,0)));
 assert.equal(s.shield,shield+1);assert.equal(s.contacts[0],100);
 exact=s.exact;assert.equal(T.propose(m,s,1,2),false);assert.equal(s.exact,exact+1);
 s.children=[{age:8,level:0,name:'そら'}];
 const family=new Set();
 for(let i=0;i<5;i++){
   const e=T.outing(s);family.add(e.title);
   const before=s.shield+s.exact;
   play(e);assert.equal(s.shield+s.exact,before+1);
 }
 assert.equal(family.size,5);assert.equal(s.cash,cash);assert.equal(s.children[0].level,0);
 s.age=13;
 let groupCard=false;
 for(let i=0;i<30&&!groupCard;i++){
   const p0=s.exact,p1=q.exact;
   const r=play(T.group(m,s,[q]));
   if(r.card){assert.equal(s.exact,p0+1);assert.equal(q.exact,p1+1);groupCard=true}
 }
 assert.ok(groupCard)
}
const hearts=rows=>rows.filter(t=>t.k==='h').length/rows.length;
const main=hearts(B.cells.filter(t=>!t.side||t.side==='本線')),detour=hearts(B.cells.filter(t=>t.side==='恋愛通り'));
assert.ok(main<.1&&detour>.55);
console.log('PASS',{moves,ordinary,choice,all,cardTypes:[...cardTypes],familyEvents:gifts.size,main,detour});

