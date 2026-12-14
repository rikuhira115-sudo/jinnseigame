// Run with node test.cjs. Only tests use a seeded sequence.
const assert=require('node:assert/strict');
const L=require('./engine.js');
const D=require('./data.js');
const team=n=>Array.from({length:n},(_,id)=>({cpu:id>0,name:D.names[id]}));
const step=(s,key,val)=>L.act(s,key,val);
const roll=(s,n)=>{step(s,'draw',n);step(s,'stop');if(s.phase==='walking')step(s,'arrive')};
let seed=130001;
function seq(n){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
assert.throws(()=>L.create(team(7)),RangeError);
assert.equal(L.GOAL,434);
assert.equal(D.jobs.length,24);
for(let i=1;i<=10;i++){
  const s=L.create(team(1));
  step(s,'choose',0);
  step(s,'draw',i);
  const saved=JSON.parse(JSON.stringify(s));
  step(saved,'draw',11-i);step(saved,'stop');step(saved,'arrive');
  assert.equal(L.player(saved).pos,i);
  assert.equal(L.player(saved).age,1);
}
const stateAt=(pos,age=80)=>{
  const s=L.create(team(2));
  step(s,'choose',0);
  Object.assign(s.players[0],{pos,age,job:0,cash:800});
  return s;
};
{
  const s=stateAt(118,26);
  roll(s,9);
  assert.equal(s.players[0].pos,120);
  assert.equal(s.card.test.kind,'salary');
  assert.equal(s.players[0].cash,800);
  roll(s,7);
  assert.equal(s.players[0].cash,800+(320+7*22)*4-740);
  step(s,'stop');
  assert.equal(s.players[0].cash,800+(320+7*22)*4-740);
}
{
  const s=stateAt(117,24);
  roll(s,1);
  assert.equal(s.card.grid,'dates');
  step(s,'choose',0);roll(s,10);
  const p=s.players[0];
  assert.equal(p.partner,0);
  function visit(age){
    s.phase='ready';p.pos=122;p.age=age;s.queue=[];
    roll(s,1);step(s,'choose',0);
  }
  visit(31);roll(s,10);assert.equal(p.married,true);
  visit(39);assert.deepEqual(p.kids,[40]);
}
for(const route of ['port','summit'])for(const n of [1,7,8,9,10]){
  const s=stateAt(405);
  const p=s.players[0];
  roll(s,7);assert.equal(p.pos,408);roll(s,5);step(s,'continue');
  assert.equal(s.card.heading,'最後の分かれ道');
  p.items=[0,1,2,3];
  step(s,'choose',route==='port'?0:1);
  if(route==='summit'){
    assert.equal(p.items.length,4);step(s,'choose',0);assert.equal(p.route,'');
    step(s,'choose',1);step(s,'choose',1);assert.deepEqual(p.items,[]);
    assert.equal(L.trail(p,50,false).length,9);
    assert.deepEqual(L.trail({...p,pos:420}),[430,431,432,433,434]);
    assert.notEqual(L.tile(432,p.age,p.route),'pay');
  }else{assert.equal(p.items.length,4);assert.equal(L.trail(p,50,false).length,26)}
  assert.equal(p.route,route);
  s.phase='ready';p.pos=417;
  const before=L.total(p);s.players[1].cash=before+10000;
  roll(s,9);assert.equal(p.pos,420);
  if(route==='summit')roll(s,n);
  assert.equal(L.total(p)-before,route==='port'?1500:50+({8:4000,9:7000,10:10000}[n]||0));
  if(route==='summit'){const cash=p.cash;s.phase='ready';roll(s,3);assert.equal(p.pos,432);assert.equal(p.cash,cash);assert.notEqual(s.card.test?.kind,'salary')}
  s.phase='ready';p.pos=433;roll(s,10);assert.equal(p.done,true);assert.equal(p.pos,L.GOAL);
  assert.equal(s.phase,'report');assert.equal(s.card.scene,'sunset');
}
// Forks, shared squares, duplicate cards and split prizes.
assert.equal(L.awards.length,10);
for(let lane=0;lane<3;lane++){
  const s=L.create(team(1),true);step(s,'choose',0);step(s,'continue');
  assert.equal(s.card.grid,'roads');step(s,'choose',lane);
  const p=L.player(s);
  assert.equal(L.tileFor(p,97),['heart','work','learn'][lane]);
  assert.equal(L.activePath(p,143).lane,lane);
  assert(!L.activePath(p,144));
}
{
  const s=stateAt(106,26);
  for(const q of s.players)q.items.push(1);
  roll(s,1);assert(s.card.shared);
  for(const q of s.players){
    assert.deepEqual(q.items,[1,1]);assert.equal(L.collection(q),2*D.items[1].value);
  }
}
{
  const s=L.create(team(3));
  for(const p of s.players){p.age=91;p.skill=[5,7,8];p.items=[2,2,3];p.done=true;p.pos=434;p.effort=5}
  s.queue=[];s.phase='report';step(s,'continue');
  for(const i of [1,2,5,6]){
    assert.equal(s.card.test.kind,'honor');
    const prev=s.honors[0];if(prev){step(s,'draw',prev.id+1);assert.equal(s.phase,'spin')}
    roll(s,i);assert.equal(s.card.honor.winners.length,3);step(s,'continue');
  }
  assert.equal(s.phase,'results');
  for(const p of s.players)assert.equal(p.prize,800000);
}
// A zero record still participates, even for all six players. An award
// interrupting the save must not pay twice when reloaded.
for(let size=1;size<=6;size++){
  let s=L.create(team(size));
  for(const p of s.players)Object.assign(p,{done:true,pos:L.GOAL,age:88});
  s.queue=[];s.phase='report';step(s,'continue');
  for(const n of [3,4,5,9]){
    assert.equal(s.card.test.eligible.length,10-s.honors.length);
    assert(s.card.test.eligible.includes(n));
    roll(s,n);
    assert.equal(s.card.honor.score,0);
    assert.equal(s.card.honor.winners.length,size);
    assert.equal(s.card.honor.share,10000/size);
    s=JSON.parse(JSON.stringify(s));
    step(s,'continue');
  }
  assert.equal(s.phase,'results');
  for(const p of s.players)assert.equal(p.prize,2400000/size);
}
{
  const s=stateAt(106,24);
  roll(s,1);assert.equal(s.card.grid,'dates');
  step(s,'choose',s.card.options.length-1);
  assert.equal(s.card.scene,'sea');assert.equal(s.vignette,'camera');
  step(s,'continue');assert.equal(s.card.shared,true);
  assert.equal(s.card.cast.length,2);
}
// Simulate six raw devices, including opposing stick orientations.
const pads=require('./controls.js');
const all=Array.from({length:6},(_,i)=>({index:i,id:i%2?'Joy-Con (R)':'Joy-Con (L)',axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false}))}));
assert.equal(new Set(all.map((_,i)=>pads.key(all,i))).size,6);
const session=L.create(team(6),false,'personal');
for(let i=0;i<6;i++){
  const g=all[i],map={ok:'b0',back:'b1',up:i%2?'+0':'-0',right:'+1',down:i%2?'-0':'+0',left:'-1'};
  session.players[i].cpu=false;session.turn=i;
  assert.equal(pads.assignment(session,6),i);
  assert.equal(pads.assignment(session,2),i%2);
  for(const [k,v] of Object.entries(map)){
    const prev=pads.signals(g);
    if(v[0]==='b')g.buttons[+v[1]].pressed=true;else g.axes[+v[1]]=v[0]==='+'?1:-1;
    const now=pads.signals(g);
    assert.equal(pads.pressed(now,prev,map),k);
    assert.equal(pads.pressed(now,now,map),undefined);
    g.axes.fill(0);g.buttons.forEach(b=>b.pressed=false);
  }
}
session.players[1].cpu=true;
assert.equal(pads.assignment(session,6),4);
session.control='share';assert.equal(pads.assignment(session,6),0);
let hand=0,completed=0;
for(const adult of [false,true]){
  let years=0,normal=0;
  for(let trial=0;trial<20000;trial++){
    const p={pos:adult?L.ADULT:0};
    let age=adult?20:0;
    while(p.pos<L.GOAL){p.pos=L.destination(p,seq(10)+1);age++}
    if(age>=80&&age<=100)normal++;
    years+=age;
  }
  console.log(adult?'adult':'child',years/20000,normal/200+'% in 80–100');
  assert(normal>18500);
  for(let test=0;test<120;test++){
    let s=L.create(team(test%6+1),adult),moves=0;
    while(s.phase!=='results'){
      assert(++moves<20000);
      if(test<2||seq(90)===1)s=JSON.parse(JSON.stringify(s));
      const p=L.player(s);
      assert.equal(p.age,(adult?20:0)+p.turns);
      assert(Number.isFinite(L.total(p)));
      if(s.phase==='choice'){
        const enabled=s.card.options.map((o,i)=>o.disabled?-1:i).filter(i=>i>=0);
        const idx=test%2===0?L.cpu(s):enabled[seq(enabled.length)];
        assert(enabled.includes(idx));step(s,'choose',idx);
      }else if(['ready','spin'].includes(s.phase)){
        if(s.phase==='ready')hand++;
        const allowed=s.card?.test?.eligible;
        step(s,'draw',allowed?allowed[seq(allowed.length)]:test===1?10:seq(10)+1);
      }else step(s,({rolling:'stop',walking:'arrive',report:'continue'})[s.phase]);
    }
    completed++;
    assert.equal(s.honors.length,4);
    assert.equal(new Set(s.honors.map(h=>h.id)).size,4);
    assert.equal(s.players.reduce((x,p)=>x+p.prize,0),2400000);
    for(const p of s.players){
      assert.equal(Object.keys(p.paths).length,adult?6:8);
      assert(!Object.hasOwn(p,'pass'));
    }
    for(const h of s.honors){
      const a=L.awards[h.id];
      assert.equal(Math.max(...s.players.map(a.score)),h.score);
      assert.deepEqual(s.players.filter(p=>a.score(p)===h.score).map(p=>p.id),h.winners);
    }
    assert(s.players.every(p=>p.done&&p.pos===434&&p.route&&p.age>0&&Number.isFinite(L.total(p))));
    const ranks=L.ranking(s);
    assert(ranks.every((p,i)=>!i||L.total(p)<=L.total(ranks[i-1])));
  }
}
console.log('OK',completed,'games,',hand,'turns');
