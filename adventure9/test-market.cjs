'use strict';
const assert=require('node:assert/strict');
const B=global.Bay=require('./rules.js'),S=require('./events.js'),T=require('./tour.js')(B,S);
const player={name:'なぎ',sex:'女',preset:8};
const state=(age=30)=>Object.assign(B.initial(),{age,player,pays:2,job:age>=18?0:null,turn:40,cash:2000});
let seed=456731;
Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
const visits={};
for(const [mode,count] of [['full',10],['short',7],['quick',3]]){
  const s=B.initial(mode);
  const days=visits[mode]=[];
  for(let day=1;day<=30-s.skip;day++){
    s.pays=day;
    if(T.shopDue(s))days.push(day);
    else assert.deepEqual(T.offers(s),[]);
  }
  assert.deepEqual(days,Array.from({length:count},(_,i)=>2+i*3));
}
for(const [k,[name]] of Object.entries(T.catalog))assert.equal(name,S.cardNames[k]);
assert.equal(Object.keys(T.catalog).length,9);
const stock=o=>T.offers(o).map(r=>r.key);
assert.equal(stock(state()).length,7);
assert.equal(stock({...state(),pays:5}).length,8);
assert.ok(!stock(state(7)).some(k=>['change','mentor','loveCard','trek'].includes(k)));
assert.ok(!stock({...state(),student:true,job:null}).includes('mentor'));
assert.ok(!stock({...state(),rank:3}).includes('mentor'));
assert.ok(!stock({...state(),job:6}).includes('mentor'));
assert.ok(!stock({...state(46),spouse:2}).includes('loveCard'));
assert.ok(!stock(state(65)).includes('change'));
for(const age of [4,11,16,24,66]){
  for(const {key,price} of T.offers(state(age))){
    const s=state(age),qty=s[key];
    assert.ok(qty>=0&&price>0);
    s.cash=price-1;
    assert.ok(!T.purchase(s,key));
    assert.equal(s.cash,price-1);assert.equal(s[key],qty);
    s.cash=price+5000;
    assert.ok(T.purchase(s,key));assert.equal(s.cash,5000);assert.equal(s[key],qty+1);
    assert.ok(!T.shopDue(s));assert.ok(!T.purchase(s,key));
    const back=JSON.parse(JSON.stringify(s));
    assert.ok(!T.shopDue(back));assert.equal(back[key],qty+1);
    back.pays+=3;assert.ok(T.shopDue(back));
  }
}
for(const c of B.cells){
  const path=B.paydayPath(c.id);
  if(path.length){
    assert.equal(B.cells[path.at(-1)].k,'p');
    assert.ok(path.slice(0,-1).every(i=>B.cells[i].k!=='p'));
    let id=c.id;for(const n of path){assert.equal(B.cells[id].next[0],n);id=n}
  }else assert.equal(B.track(c.id,B.cells.length,0).at(-1)??c.id,B.end);
  for(const p of B.options(c.id)){
    assert.ok(p.length<=10);assert.ok(p.slice(0,-1).every(i=>B.cells[i].k!=='p'));
  }
}
const newGrowth=Object.values(S.lessons).flat();
assert.equal(newGrowth.length,19);
for(const e of newGrowth){
  assert.equal(e.options.length,3);
  assert.deepEqual(e.options.map(o=>o.stat).sort(),[0,1,2]);
  for(let i=0;i<3;i++){
    const s=state(),flow=S.begin(s,{k:'g'},{...e,cardVisit:true});
    flow.advance();flow.advance(i);flow.advance();
    assert.ok(s.stats[e.options[i].stat]>0);
    assert.equal(s.history.length,0);
  }
}
const gift=state();S.begin(gift,{k:'g'},S.mapGift(gift)).advance();
assert.equal(gift.items.length,1);assert.equal(gift.history.length,0);
let amounts={};
for(const k of ['l','r','x']){
  const rows=new Set();
  for(let i=0;i<1500;i++){
    const s=state();s.shield=0;
    const e=S.begin(s,{k}).event;
    if(e.outcome?.cash)rows.add(e.outcome.cash);
  }
  amounts[k]=[...rows].sort((a,b)=>a-b);
  assert.ok(rows.size>=5);assert.ok([...rows].every(n=>Number.isFinite(n)&&(k==='l'?n>0:n<0)));
}
for(const job of [0,10])for(const rank of [0,1,2]){
  const s={...state(),rank,job};
  const list=Array.from({length:10},(_,i)=>B.prize(s,i+1));
  assert.equal(list.filter(x=>x==='昇格').length,job?5:3);
  assert.equal(list.filter(x=>x===(rank?'降格':'解雇')).length,job?3:1);
}
console.log('PASS', {visits,amounts,training:newGrowth.length});

