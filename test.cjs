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
assert.equal(D.openings.length,8);
for(let i=1;i<=10;i++){
  const s=L.create(team(1));
  assert.equal(s.phase,'ready');
  step(s,'draw',i);
  const saved=JSON.parse(JSON.stringify(s));
  step(saved,'draw',11-i);step(saved,'stop');step(saved,'arrive');
  assert.equal(L.player(saved).pos,i);
  assert.equal(L.player(saved).age,1);
}
const stateAt=(pos,age=80)=>{
  const s=L.create(team(2));
  assert.equal(s.phase,'ready');
  Object.assign(s.players[0],{pos,age,job:0,cash:800});
  return s;
};
{
  const s=stateAt(118,26);
  roll(s,9);
  assert.equal(s.players[0].pos,120);
  assert.equal(s.card.payroll.fixed,true);
  assert.equal(s.players[0].cash,800+450*4-740);
  step(s,'stop');
  assert.equal(s.players[0].cash,800+450*4-740);
}
{
  const s=stateAt(120,24),p=s.players[0];p.paths[120]={lane:1};
  function visit(age,choice=0){
    s.phase='ready';p.pos=120;p.age=age;s.queue=[];
    roll(s,1);step(s,'choose',choice);
  }
  visit(24);roll(s,10);assert.equal(p.partner,0);
  visit(25);assert.equal(p.dates,1);
  visit(26);step(s,'choose',0);roll(s,10);step(s,'choose',0);assert.equal(p.married,true);
  visit(27);step(s,'choose',0);assert.deepEqual(p.kids,[28]);assert.equal(s.card.child.age,0);
  s.turn=1;Object.assign(L.player(s),{age:24,pos:120,job:1,paths:{120:{lane:1}}});
  s.phase='ready';s.queue=[];roll(s,1);
  assert(!s.card.options.some(o=>o.e.date===0));
}
{
 const s=stateAt(95,19);s.players[0].job=-1;roll(s,1);
 assert.equal(s.card.grid,'jobs');step(s,'choose',0);step(s,'continue');
 assert(s.card.payroll.fixed);assert(s.card.heading.includes('固定給'));
 const r=stateAt(311,64);roll(r,1);assert(r.card.notice);step(r,'continue');
 assert.equal(r.card.heading,'年金の日');
 const u=stateAt(95,19);Object.assign(L.player(u),{job:-1,track:'college'});roll(u,1);
 assert.equal(u.card.heading,'学生の生活費');
}
{
 const s=stateAt(147,29);roll(s,1);assert.equal(s.card.test.kind,'treasure');
 roll(s,10);assert.equal(L.player(s).items.length,1);step(s,'continue');
 assert.equal(s.card.heading,'転職フェア');
 const t=stateAt(2,1);roll(t,2);roll(t,10);assert.notEqual(t.card.item,7);
}
{
 const s=stateAt(135,31);step(s,'startSpin');assert.equal(s.value,null);
 step(s,'brake',7);const n=s.value;assert(n>=1&&n<=10);
 step(s,'brake',8);assert.equal(s.value,n);step(s,'stop');assert.equal(s.last,n);
}
for(const route of ['port','summit'])for(const n of [1,2,3,4,5,6,7,8,9,10]){
  const s=stateAt(405);
  const p=s.players[0];
  roll(s,7);assert.equal(p.pos,408);roll(s,5);step(s,'continue');
  assert.equal(s.card.heading,'最後の分かれ道');
  p.items=[0,1,2,3];
  step(s,'choose',route==='port'?0:1);
  if(route==='summit'){
    assert.equal(p.items.length,4);step(s,'choose',0);assert.equal(p.route,'');
    step(s,'choose',1);step(s,'choose',1);assert.deepEqual(p.items,[]);
    assert.deepEqual(L.trail(p,50,false),[417,420,432,434]);
    assert.deepEqual(L.trail({...p,pos:420}),[432]);
    assert.notEqual(L.tile(432,p.age,p.route),'pay');
  }else{assert.equal(p.items.length,4);assert.equal(L.trail(p,50,false).length,26)}
  assert.equal(p.route,route);
  const before=L.total(p);
  if(route==='summit'){
    for(const [i,pos] of [417,420,432].entries()){
      s.phase='ready';step(s,'startSpin');assert.equal(s.phase,'walking');step(s,'arrive');
      assert.equal(p.pos,pos);assert.equal(s.card.test.target,6);assert.equal(s.card.test.kind,'summit');
      roll(s,n);assert.equal(p.attempts,i+1);
      assert.equal(L.total(p)-before,n>=6?10000*(i+1):0);
      assert.deepEqual(s.queue,[]);assert.deepEqual(p.items,[]);
    }
  }else{
    s.phase='ready';p.pos=417;roll(s,9);assert.equal(p.pos,420);
    assert.equal(L.total(p)-before,1500);p.pos=433;
  }
  s.phase='ready';roll(s,10);assert(p.done);assert.equal(p.pos,L.GOAL);
  assert.equal(s.phase,'report');assert.equal(s.card.scene,'sunset');
}
// Forks, shared squares, duplicate cards and split prizes.
assert.equal(L.awards.length,10);
assert.equal(L.forks.length,6);assert.equal(L.SPAN,12);
for(const v of L.forks){
  assert.equal(v%24,0);
  const p={age:30,paths:{[v]:{lane:1}}};
  const path=Array.from({length:11},(_,k)=>v+1+k);
  assert(path.filter(i=>L.tileFor(p,i)==='heart').length>=6);
  assert(path.filter(i=>L.tileFor({age:30},i)==='heart').length<=3);
  assert.equal(L.tileFor(p,v+12),L.tileFor({age:30},v+12));
}
for(let lane=0;lane<2;lane++){
  const s=stateAt(119,24);roll(s,3);step(s,'continue');
  if(s.card.grid==='dates'){step(s,'choose',s.card.options.length-1);step(s,'continue')}
  assert.equal(s.card.grid,'roads');step(s,'choose',lane);
  const p=s.players[0];
  if(lane)assert.equal(L.tileFor(p,121),'heart');
  assert.equal(L.activePath(p,131).lane,lane);assert(!L.activePath(p,132));
  assert.equal(L.destination({...p,pos:131},8),139);
}
{
  const s=stateAt(106,26);
  for(const q of s.players)q.items.push(22);
  roll(s,1);assert(s.card.shared);
  for(const q of s.players){
    assert.deepEqual(q.items,[22,22]);assert.equal(L.collection(q),2*D.items[22].value);
  }
  const t=stateAt(106,26);t.players[1].done=true;
  const before=JSON.stringify(t.players[1]);roll(t,1);
  assert.equal(JSON.stringify(t.players[1]),before);
  assert.equal(t.card.cast.length,1);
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
  const s=stateAt(106,24);roll(s,1);
  assert(s.card.shared);assert.equal(s.card.cast.length,2);
  step(s,'continue');assert.equal(s.card.grid,'dates');
  step(s,'choose',s.card.options.length-1);
  assert.equal(s.card.scene,'sea');assert.equal(s.vignette,'camera');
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
const J=require('./journey.js'), Q=require('./quiz.js');
assert.equal(D.items.length,70);
assert.equal(J.careers.length,D.jobs.length);
for(const gender of [0,1]){
  const team6=team(6).map(p=>({...p,gender}));
  const s=L.create(team6);
  const p=s.players[0];
  Object.assign(p,{age:24,pos:120,job:0,paths:{120:{lane:1}}});
  roll(s,1);
  const pool=s.card.options.filter(o=>o.e.date!==undefined);
  assert.equal(pool.length,6);
  assert(pool.every(o=>D.partners[o.e.date][4]!==p.gender));
  assert.deepEqual(pool.map(o=>D.partners[o.e.date][2]).sort(),[0,0,1,1,2,2]);
}
for(let n=0;n<D.jobs.length;n++){
  const s=stateAt(120,23),p=L.player(s);p.job=n;p.joined=20;
  for(let i=0;i<3;i++){
    s.phase='report';p.age=29+i*9;s.queue=['milestone'];step(s,'continue');
    assert.equal(L.role(p),J.careers[n][i]);assert.equal(p.rank,i+1);
    if(i===2)assert.equal(s.card.item,n<24?32+n:67+n-24);
  }
}
for(const [k,v] of L.forks.entries()){
  const s=stateAt(v,30),p=L.player(s);p.paths[v]={lane:2};
  assert.equal(L.tileFor(p,v+1),'detour');assert.equal(L.tileFor(p,v+12),L.tileFor({...p,paths:{}},v+12));
  roll(s,1);step(s,'choose',0);assert.equal(s.card.item,undefined);
}
{
  const s=L.create([{name:'a'},{name:'b'}]);
  s.players.forEach((p,i)=>{p.items=[i,i];p.origins=p.items.map(id=>({id,age:0,source:'test'}))});
  const sum=s.players.reduce((v,p)=>v+L.total(p),0);
  assert(!L.trade(s,1,0,1,false));assert(L.trade(s,1,0,1,true));assert(!L.trade(s,1,0,1,true));
  assert.deepEqual(s.players[0].items,[0,1]);assert.deepEqual(s.players[1].items,[1,0]);
  assert.equal(sum,s.players.reduce((v,p)=>v+L.total(p),0));
}
for(const correct of [true,false]){
  const s=stateAt(135,23),p=L.player(s);
  roll(s,1);assert.equal(s.phase,'choice');assert.equal(s.card.options.length,2);
  assert(s.card.quiz);assert(!s.card.brief);
  const pick=s.card.options.findIndex(o=>(o.label===s.card.quiz.answer)===correct);
  step(s,'choose',pick);assert(s.card.explanation);assert.equal(s.card.positive,correct);
  assert.equal(p.cash,correct?880:800);assert.equal(p.skill[0],correct?2:0);
}
assert(Q.bank.length>=30);
for(const id of [0,3,19,26]){
  const s=stateAt(143,54),p=L.player(s);
  p.job=id;p.joined=54;p.kids=[30,28,41];
  p.children=['料理人','絵本作家','音楽家'].map((dream,i)=>({name:'子'+i,dream}));
  roll(s,2);assert.equal(s.card.child.age,25);step(s,'continue');
  assert.equal(s.card.payroll.fixed,true);
  assert.equal(s.card.payroll.kids,4*(410+325));
  assert.equal(p.cash,800+4*(D.jobs[id].pay+410+325)-740);
  const saved=L.resume(JSON.parse(JSON.stringify(s)));step(saved,'continue');
  assert.equal(L.player(s).cash,p.cash);assert.equal(saved.players[0].cash,p.cash);
}
{
  const s=stateAt(167,34),p=L.player(s);
  p.job=14;p.joined=20;p.rank=2;roll(s,9);
  assert.equal(p.job,26);assert.equal(p.rank,0);assert(s.card.notice);
  step(s,'continue');assert(s.card.payroll.fixed);assert.equal(p.cash,800+425*4-740);
}
for(const id of [9,12,14,24,25])for(const n of [1,5,9,10]){
  const s=stateAt(143,24),p=L.player(s);p.job=id;p.joined=20;
  roll(s,3);assert.equal(s.card.test.kind,'salary');roll(s,n);
  const j=D.jobs[id];assert.equal(p.cash,800+4*(j.pay+n*j.unit+(n===10?j.hit||0:0))-740+(n===10?120:0));
}
for(const pos of L.forks){
  const s=stateAt(pos-1,27);roll(s,1);step(s,'continue');
  assert.equal(s.card.grid,'roads');assert.deepEqual(s.card.options.map(o=>o.e.lane),L.lanes(pos));
}
assert.equal(L.forks.filter(v=>L.lanes(v).length===2).length,4);
const C=require('./chapters.js');
assert.deepEqual(C.marks,['E','D','C','B','A','S']);
assert.equal(C.commissions.length,D.jobs.length);
assert.equal(C.tournaments.length,D.projects.length);
assert.equal(C.detours.length,L.forks.length);
for(const [g,start] of C.levels.entries()){
  const p=L.player(stateAt(100,30));
  p.job=1;p.skill=[start,start,start];
  assert.equal(C.grade(start),C.marks[g]);
  assert.equal(C.nextLevel(start),g===5?0:C.levels[g+1]-start);
  if(g)assert.equal(C.grade(start-1),C.marks[g-1]);
  for(const stat of [0,1,2])for(const kind of ['contest','promotion','salary','love']){
    const chance=L.chance(p,kind,stat,{id:0});
    const wanted=({contest:30,promotion:30,salary:10,love:20})[kind]+10*g;
    assert.equal(chance.percent,wanted);
    assert.equal(chance.base+chance.factors.reduce((a,[,n])=>a+n*10,0),wanted);
    assert.equal(Array.from({length:10},(_,i)=>i+1).filter(k=>k>=chance.target).length*10,wanted);
  }
  for(let n=1;n<=10;n++){
    const s=stateAt(119,24),q=L.player(s);
    q.job=9;q.skill=[start,0,0];q.joined=20;roll(s,1);
    assert.equal(s.card.test.target,10-g);
    roll(s,n);
    assert.equal(q.cash,800+4*(240+72*n+(n===10?900:0))-740+(n>=10-g?120:0));
  }
}
for(let dates=1;dates<=6;dates++){
  const s=stateAt(120,26),p=L.player(s);
  Object.assign(p,{job:1,partner:0,dates,skill:[9,40,40],bond:1+2*dates,togetherSince:23,paths:{120:{lane:1}}});
  roll(s,1);
  step(s,'choose',0);
  assert(s.card.parent);
  step(s,'reselect');
  assert(!s.card.parent);
  step(s,'choose',0);step(s,'choose',0);
  assert(s.card.test.propose);
  const target=8-Math.min(4,dates);
  assert.equal(s.card.test.target,target);
  const saved=JSON.parse(JSON.stringify(s));
  roll(saved,target-1);
  assert.equal(saved.phase,'report');assert(!saved.card.positive);
  roll(s,target);
  assert(s.card.options.every(o=>o.e.wedding));
}
for(let club=0;club<3;club++)for(const pick of [0,1]){
  const s=stateAt(46,12),p=L.player(s);p.job=-1;
  roll(s,1);step(s,'choose',club);
  assert.equal(p.club,club);
  assert(s.card.text.includes(['発電機','仲間','せりふ'][club]));
  Object.assign(p,{age:17,pos:86});s.phase='ready';s.queue=[];
  roll(s,1);assert.equal(s.card.heading,C.classes[club][3]);
  assert.equal(s.vignette,C.classes[club][9]);
  const stat=C.classes[club][10+pick],before=p.skill[stat];
  step(s,'choose',pick);
  assert.equal(p.skill[stat],before+2);
  assert.equal(s.card.text,C.classes[club][6+2*pick]);
}
for(const [i,v] of L.forks.entries())for(const b of [0,1]){
  const s=stateAt(v,34),p=L.player(s);
  p.paths[v]={lane:2};p.car=3;
  roll(s,2);step(s,'choose',b);assert.equal(p.promises.length,1);
  const old=p.cash;
  s.queue=[];s.phase='ready';roll(s,10);
  assert.equal(s.card.heading,C.detours[i][b][0]);
  assert.equal(p.promises.length,0);
  assert(p.cash-old>=160);assert(s.card.cause.includes('35歳'));
}
for(const j of D.jobs)for(const b of [0,1]){
  const s=stateAt(120,20),p=L.player(s);p.job=j.id;p.joined=20;
  p.pos=Array.from({length:22},(_,i)=>i+121).find(n=>L.tile(n,21)==='work')-1;
  roll(s,1);step(s,'choose',b);
  const old=p.cash;assert(p.project);
  s.queue=[];s.phase='ready';p.pos=143;roll(s,1);
  assert(s.card.cause.includes('21歳'));assert(!p.project);
  if(b===0)assert.equal(p.rank,1);else assert.equal(p.cash-old,460);
  step(s,'continue');if(j.unit)assert.equal(s.card.test.kind,'salary');else assert(s.card.payroll.fixed);
}
// The map, forecasts and actual movement all use the same coordinates and stop rule.
{
  const A=require('./island.js');
  assert.equal(A.main.length,L.GOAL+1);
  assert.equal(A.tiles.length,526);
  for(const [i,{pt,v,lane}] of A.tiles.entries()){
    const p={paths:{},route:lane===3?'summit':'',age:35};
    if(lane===1||lane===2)p.paths[L.forkAt(v)]={lane};
    assert.deepEqual(A.point(p,v),pt);
    const type=L.tileFor(p,v);
    assert.equal(L.mandatory(type),lane===3||v===L.GOAL||v===420||(v>0&&v%24===0&&lane!==3));
    for(const other of A.tiles.slice(i+1)){
      assert(A.distance(pt,other.pt)>1.24,'Overlapping spaces '+v+' and '+other.v);
    }
    for(const [x,z,w,h] of A.lakes)assert(Math.hypot((pt[0]-x)/w,(pt[1]-z)/h)>1.13);
    for(const [x,z,r] of A.hills)assert(A.distance(pt,[x,z])>r+.45);
    if(v<L.GOAL)for(const n of [1,5,10]){
      const path=L.trail({...p,pos:v},n);
      assert(path.length&&path.length<=n);
      assert(path.every(k=>A.point(p,k)));
      assert(!path.slice(0,-1).some(k=>L.mandatory(L.tileFor(p,k))));
    }
  }
  for(const i of L.forks)for(const lane of L.lanes(i).slice(1)){
    const p={paths:{[i]:{lane}}};
    assert.deepEqual(A.point(p,i),A.main[i]);
    assert.deepEqual(A.point(p,i+L.SPAN),A.main[i+L.SPAN]);
    for(let k=1;k<L.SPAN;k++)assert.notDeepEqual(A.point(p,i+k),A.main[i+k]);
  }
  for(let i=0;i<17;i++){
    const types=Array.from({length:24},(_,k)=>L.tile(i*24+k,28));
    assert.equal(types.filter(t=>t==='cash').length,2);
    assert.equal(types.filter(t=>t==='find').length,1);
    assert.equal(types.filter(t=>t==='quiz').length,1);
  }
  for(const [age,gain] of [[3,1],[9,3],[23,30],[66,30]]){
    const s=stateAt(7,age),p=L.player(s),prior=p.cash;
    assert.equal(L.destination(p,2),9);
    roll(s,1);assert(s.card.windfall);assert.equal(p.cash,prior+gain);
    const loaded=JSON.parse(JSON.stringify(s));step(loaded,'continue');assert.equal(loaded.players[0].cash,prior+gain);
  }
}
// A normal birthday does not silently give out a card or train a stat.
{
  const s=stateAt(0,0),p=L.player(s);
  roll(s,1);assert(s.card.brief);assert.deepEqual(p.skill,[0,0,0]);assert.deepEqual(p.items,[]);
  for(const job of [0,24]){
    const u=stateAt(100,24),q=L.player(u);q.job=job;
    u.queue=['memory'];u.phase='report';step(u,'continue');step(u,'choose',1);
    assert.equal(q.skill[0],job===24?3:2);
  }
}
{
  const s=stateAt(383,79),p=L.player(s);
  p.kids=[38];p.children=[{name:'なつ',dream:'音楽家'}];
  roll(s,1);assert.equal(s.card.test.kind,'salary');roll(s,4);
  assert.equal(p.cash,800+580+32*4-480+350*4);
  assert.equal(p.childEarnings,1400);
}
// V8 saves resume at a valid decision, never at the removed timed activity.
{
  const s=stateAt(135,30);delete s.rules;s.phase='report';s.card={mini:{}};s.queue=['festival','career'];
  L.resume(s);assert.equal(s.card.grid,'jobs');
  assert.deepEqual(s.card.options.filter(o=>o.e.job!=null).map(o=>o.e.job),D.openings);
  const before=JSON.stringify(s);assert.equal(JSON.stringify(L.resume(s)),before);
}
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
    const frozen=new Map();
    while(s.phase!=='results'){
      assert(++moves<20000);
      if(test<2||seq(90)===1)s=JSON.parse(JSON.stringify(s));
      const p=L.player(s);
      assert.equal(p.age,(adult?20:0)+p.turns);
      assert(Number.isFinite(L.total(p)));
      if(p.done&&!frozen.has(p.id))frozen.set(p.id,L.base(p));
      if(s.card?.test?.kind==='salary')assert.equal(s.card.test.age,p.age);
      if(s.card?.item!=null)assert(D.items[s.card.item]);
      if(s.card)assert(!/undefined|NaN/.test(s.card.heading+' '+s.card.text+' '+(s.card.odds||'')));
      if(s.card?.test?.target)assert(s.card.test.target>=2&&s.card.test.target<=10);
      if(s.phase==='choice'&&s.card.grid==='jobs'&&!s.card.initial)assert(p.age<65&&p.job>=0);
      if(s.phase==='choice'){
        for(const o of s.card.options)assert(o.label&&!/undefined|NaN/.test(o.label+' '+o.detail)&&(o.e.stat===undefined||[0,1,2].includes(o.e.stat)));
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
      assert.equal(Object.keys(p.paths).length,L.forks.length);
      if(p.partner>=0)assert.notEqual(D.partners[p.partner][4],p.gender);
      assert.deepEqual(p.items.slice().sort(),p.origins.map(o=>o.id).sort());
      assert(p.origins.every(o=>o.source&&o.age<=p.age));
      assert(p.reel.at(-1).scene==='sunset');
      assert(p.reel.every((r,i)=>!i||r.age>=p.reel[i-1].age));
      assert(!p.discovered);
      if(p.route==='summit'){assert.equal(p.attempts,3);assert.equal(p.items.length,0);assert([0,1,2,3].includes(p.award/10000))}
      assert.equal(frozen.get(p.id),L.base(p));
      assert.equal(p.kids.length,p.children.length);
      assert.equal(p.turns,p.age-(adult?20:0));
      if(p.partner>=0)assert.equal(s.players.filter(q=>q.partner===p.partner).length,1);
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
