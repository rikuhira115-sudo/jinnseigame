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
assert.equal(D.openings.length,9);
const R=require('./rules.js'),J=require('./journey.js'),Q=require('./quiz.js'),C=require('./chapters.js');
const clone=s=>L.resume(JSON.parse(JSON.stringify(s)));
Object.defineProperty(global,'crypto',{value:{getRandomValues(v){v[0]=seq(256)}}});
assert.equal(L.resume({version:6}),null);
assert.equal(D.items.length,71);
assert.equal(D.jobs.length,J.careers.length);
for(const id of [...D.openings,26]){
  assert(C.commissions[id]&&J.careers[id]&&D.jobs[id].pay.length===4);
  assert.equal(D.jobs[id].pay[0]>0,true);
}
assert.deepEqual(C.levels.map(v=>C.grade(v)),['E','D','C','B','A','S']);
for(const mode of Object.keys(R.modes))for(let i=1;i<=10;i++){
  const s=L.create(team(1),false,'share',mode);
  step(s,'draw',i);
  const copy=clone(s),p=L.player(copy);
  step(copy,'draw',11-i);step(copy,'stop');step(copy,'arrive');
  assert.equal(p.pos,Math.min(24,i*R.modes[mode].stride));
}
function worker(id=0,n=1){
  const s=L.create(team(n)),p=L.player(s);
  Object.assign(p,{age:26,pos:126,turns:14,joined:20,cash:10000,job:id,employed:true,hand:{house:1,car:1,social:1,career:1}});
  return s;
}
function task(s,...queue){
  s.queue=queue;s.phase='report';step(s,'continue');
  if(s.card?.chapter!=null)step(s,'continue');
}
function pick(s,fn){
  const i=s.card.options.findIndex(o=>fn(o.e)&&!o.disabled);
  assert.notEqual(i,-1,s.card.heading);step(s,'choose',i);
}
const ready=s=>{step(s,'continue');assert.equal(s.phase,'ready')};
// Confirmed use, non-consuming previews, cancel, reload and next turn.
for(const id of Object.keys(R.cards)){
  let s=worker();
  const before=JSON.stringify(s.players);
  step(s,'card',id);assert.equal(s.pending,id);
  s=clone(s);step(s,'cancel');
  assert.equal(s.phase,'ready');assert.equal(JSON.stringify(s.players),before);
}
{
  const s=worker(),p=L.player(s);
  assert.deepEqual(Object.keys(R.cards),['house','car','career','social']);
  step(s,'card','growth');assert.equal(s.phase,'ready');
  step(s,'startSpin');assert.equal(s.phase,'rolling');step(s,'card','bonus');assert.equal(s.phase,'rolling');
  step(s,'brake',3);const n=s.value;step(s,'brake',9);assert.equal(s.value,n);
  step(s,'stop');step(s,'arrive');while(s.phase!=='ready')L.cpuStep(s);
  assert(!p.used);
}
for(const id of ['house','car']){
  const s=worker(),p=L.player(s),data=id==='car'?J.cars:D.homes,field=id==='car'?'car':'home';
  p.cash=0;step(s,'card',id);assert.equal(s.phase,'ready');
  p.cash=data[1][1];step(s,'card',id);assert(s.card.options[1].disabled);
  step(s,'choose',1);assert.equal(p.hand[id],1);assert(!p.used);
  step(s,'choose',0);assert.equal(p.cash,0);assert.equal(p.hand[id],0);assert.equal(p[field],1);
  assert.equal(L.base(p),data[1][2]);assert(p.reel.some(e=>e.label.includes(data[1][0])));
  if(id==='house')assert.equal(p.houseAt,p.pos);
  ready(s);p.cash=50000;p.used=false;p.hand[id]=1;step(s,'card',id);assert.equal(s.phase,'ready');
}
{
  const s=worker(0,2),[a,b]=s.players;
  for(const [p,id] of [[a,3],[b,5]]){
    p.items=[id,id];p.origins=[{id,age:5},{id,age:7}];
  }
  assert(!L.trade(s,1,3,5,false));
  assert(L.trade(s,1,3,5,true));assert.deepEqual(a.items,[3,5]);assert(!a.used);
  assert(!L.trade(s,1,3,5,true));
}
// Non-overlapping board spaces and same coordinates as the renderer.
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
// High school, university, acceptance boundaries and job changes.
for(const success of [true,false]){
  const s=L.create(team(1)),p=L.player(s);
  p.age=18;p.skill[0]=9;
  task(s,'path','ready');pick(s,e=>e.track==='college');assert.equal(s.card.test.target,6);
  roll(s,success?6:7);
  if(!success){assert.equal(p.cash,50);assert(!s.card.options.some(o=>o.e.track==='college'));pick(s,e=>e.track==='part');assert.equal(p.job,24)}
  else{
    assert.equal(p.cash,50-R.tuition);task(s,'age19','age20','age21','ready');
    while(s.phase!=='ready')L.cpuStep(s);
    assert.equal(p.job,-1);assert(L.studying(p));assert.equal(p.age,21);
    task(s,'age22','ready');assert(p.degree);step(s,'continue');assert(s.card.initial);
    pick(s,e=>e.job===19);assert.equal(p.skill[0],17);assert.equal(s.card.test.target,5);roll(s,10);assert.equal(p.job,24);
  }
  assert.equal(p.hand.house,1);assert.equal(p.hand.car,1);assert.equal(p.hand.career,1);
}
for(const id of D.openings)for(let n=1;n<=10;n++){
  const s=L.create(team(1),true),p=L.player(s);
  step(s,'continue');const rate=L.applyRate(p,D.jobs[id]);
  pick(s,e=>e.job===id);
  if(rate<10){assert.equal(s.card.test.target,rate);roll(s,n)}
  assert.equal(p.job,n<=rate?id:24);assert.equal(p.hand.social,1);
  assert.equal(p.hand.house,1);assert.equal(p.hand.car,1);
}
for(const n of [1,10]){
  const s=worker(),p=L.player(s);
  p.home=2;p.hand.house=0;p.stage=1;
  step(s,'card','career');pick(s,e=>e.job===19);
  assert.equal(p.hand.career,0);assert(p.used);assert.equal(p.job,0);
  roll(s,n);assert.equal(p.job,n===1?19:0);assert.equal(p.stage,n===1?0:1);
  assert.equal(p.hand.house,0);assert.equal(p.hand.car,1);ready(s);assert(p.used);
}
for(const id of [...D.openings,26]){
  const j=D.jobs[id];
  for(let stage=0;stage<4;stage++)for(let n=1;n<=10;n++){
    const s=worker(id),p=L.player(s);p.stage=stage;
    task(s,'salary','ready');assert.equal(s.phase,j.fixed?'report':'spin');
    if(!j.fixed)roll(s,n);
    assert.equal(p.cash,10000+j.pay[stage]*(j.fixed?1:n)+(n===10?j.hit:0));
    assert.equal(p.payCount,1);const re=clone(s);ready(re);assert.equal(re.players[0].cash,p.cash);
  }
}
{
  const s=worker(),p=L.player(s);
  assert.equal(L.nextYear(p),28);task(s,'age28','ready');assert.equal(s.card.test.kind,'promotion');
  roll(s,10);assert.equal(p.stage,0);assert.equal(L.nextYear(p),30);
  task(s,'age30','ready');roll(s,1);assert.equal(p.stage,1);
  task(s,'salary');assert.equal(s.card.payroll.change,D.jobs[0].pay[1]);
  p.job=14;task(s,'age35');assert.equal(p.job,26);assert.equal(p.stage,0);
  task(s,'age65');assert(!L.working(p));assert(L.cardReason(p,'career'));
  task(s,'salary');assert.equal(s.card.payroll.change,650);
  const cook=L.player(worker(12));cook.skill[1]=15;assert.equal(L.nextYear(cook),25);
}

// Contacts survive graduation. Dates never charge a declined invitation.
for(const gender of [0,1]){
  const s=worker(0,3),p=L.player(s);
  p.age=7;p.gender=gender;task(s,'meet','ready');
  assert(L.cardReason(p,'social'));const f=p.friends[0];
  assert.equal(f.age,7);assert.equal(f.affinity,L.affection(f.id,20));assert.notEqual(D.partners[f.id][4],gender);
  p.age=28;task(s,'reunion','ready');const prior=L.affection(f.id,20)+L.affection(f.id,15);assert.equal(f.affinity,prior);ready(s);
  const person=()=>{step(s,'card','social');if(p.partner===-1)pick(s,e=>e.person===f.id)};
  person();pick(s,e=>e.plan!=null);step(s,'cancel');step(s,'cancel');step(s,'cancel');
  assert(!p.used&&s.phase==='ready');
  for(const n of [10,1]){
    person();pick(s,e=>e.plan!=null);pick(s,e=>e.place===3);
    roll(s,n);assert.equal(p.cash,n===10?10000:9985);assert.equal(f.affinity,n===10?prior:prior+L.affection(f.id,25));
    assert.deepEqual(clone(s).players[0].friends,p.friends);ready(s);
    assert(p.used&&p.hand.social===1);p.used=false;p.age++;
  }
  assert(L.loveRate(p,f,'confess')>L.loveRate(p,{...f,dates:0},'confess'));
  person();pick(s,e=>e.romance==='confess');roll(s,10);
  assert.equal(p.partner,-1);assert.equal(f.retry,p.age+2);
  ready(s);p.age++;p.used=false;person();
  assert(s.card.options.find(o=>o.e.romance==='confess').disabled);
  step(s,'cancel');step(s,'cancel');p.age++;
  person();pick(s,e=>e.romance==='confess');roll(s,1);
  assert.equal(p.partner,f.id);ready(s);p.used=false;p.age++;
  s.players[1].cash=2;s.players[2].cash=100;
  const totalCash=()=>s.players.reduce((a,b)=>a+b.cash,0),old=totalCash();
  person();pick(s,e=>e.romance==='marry');roll(s,1);assert(p.married);
  step(s,'continue');assert.equal(s.card.test.kind,'gift');roll(s,6);
  assert.equal(s.card.transfer.amount,62);assert.equal(totalCash(),old);assert.equal(s.players[1].cash,0);
  const saved=clone(s);task(saved,'gift:wedding','ready');
  assert.equal(saved.phase,'ready');assert.equal(saved.players[0].cash,p.cash);
  ready(s);p.age++;p.used=false;
  person();pick(s,e=>e.birth);assert.equal(p.kids.length,1);step(s,'continue');roll(s,5);
  assert.equal(s.card.transfer.amount,25);assert.equal(totalCash(),old);
  const now=p.cash;task(s,'age'+(p.kids[0]+6),'ready');while(s.phase!=='ready')L.cpuStep(s);assert.equal(now-p.cash,R.family.education);
  p.age=p.kids[0]+25;task(s,'salary');
  assert.equal(s.card.payroll.change,D.jobs[0].pay[p.stage]+p.children[0].wage+D.partnerJobs[p.partner].wage);
  assert.equal(p.childEarnings,p.children[0].wage);
  assert(L.loveRate(p,{...f,affinity:100,dates:20},'confess')<10);
}
// Isolated landing checks (without other birthdays in the same move).
{
 const s=worker(0,3),p=L.player(s);
 for(const t of ['quiz','all','bad','cash','work','show']){
   s.landing=t;s.last=3;task(s,'landing','ready');
   if(t==='quiz'){assert.equal(s.card.options.length,2);const q=s.card.quiz;pick(s,e=>e.answer===q.answer);assert.equal(p.correct,1)}
   if(t==='all')assert.equal(s.card.cast.length,3);
   if(t==='cash')assert(s.card.windfall);
   if(t==='work')assert(s.card.options.every(o=>o.e.project));
   if(t==='show')assert(s.card.options.some(o=>o.e.contest));
 }
 const loss=new Set();
 for(let i=0;i<30;i++){
   p.skill=[1,1,1];p.pos=120+i;p.turns+=3;
   s.landing='bad';task(s,'landing');assert(s.card.trouble);
   assert(!/車を修理|屋根の修理/.test(s.card.heading));assert(p.skill.every(v=>v>=0));
   for(const [k,,minus] of s.card.receipt)if(minus)loss.add(k);
   task(s,'landing');assert(!s.card.trouble);
 }
 assert(loss.has('coin')&&loss.size>=2);
}
for(const goal of ['summit','port']){
  const s=worker(),p=L.player(s);
  Object.assign(p,{pos:408,age:84,items:[1,3]});task(s,'fork');
  pick(s,e=>e.route===goal);
  if(goal==='summit'){
    assert.equal(p.items.length,2);pick(s,e=>e.confirm);assert.equal(p.items.length,0);assert.deepEqual(p.hand,{});
    for(const n of [1,5,6]){
      ready(s);roll(s,1);assert.equal(s.card.test.kind,'summit');roll(s,n);
    }
    assert.equal(p.award,20000);assert.equal(p.attempts,3);ready(s);roll(s,1);
    assert.equal(p.pos,L.GOAL);assert.equal(p.age,88);assert.equal(p.payCount,undefined);
  }else{
    let k=0;while(!p.done){assert(++k<2000);L.cpuStep(s)}
    assert.equal(p.payCount,1);assert(p.items.includes(20));
  }
}
// A zero record still participates, even for all six players. An award
// interrupting the save must not pay twice when reloaded.
for(let size=1;size<=6;size++){
  let s=L.create(team(size));
  for(const p of s.players)Object.assign(p,{done:true,pos:L.GOAL,age:88});
  s.queue=['raffle'];s.phase='report';step(s,'continue');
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
for(const mode of Object.keys(R.modes))for(const adult of [false,true])for(let n=1;n<=6;n++){
  let s=L.create(team(n),adult,'share',mode),i=0;
  const seen=[];
  while(s.phase!=='results'){
    assert(++i<16000);
    if(s.card?.chapter!=null){
      const age=s.card.chapter;assert(!seen.includes(age));seen.push(age);
      assert(s.players.every(p=>age?p.age>=age:p.done));
    }
    if(i%47===0)s=clone(s);
    L.cpuStep(s);
  }
  assert.deepEqual(seen,adult?[20,35,65,0]:[6,12,15,18,20,35,65,0]);
  assert.equal(s.players.reduce((a,p)=>a+p.prize,0),2400000);assert.equal(new Set(s.honors.map(h=>h.id)).size,4);
  for(const p of s.players){
    assert.equal(p.pos,434);assert(p.done&&p.skill.every(v=>v>=0));
    assert(p.reel.some(e=>e.label.includes('就職')));
    assert(p.reel.every((e,i)=>i===0||p.reel[i-1].age<=e.age));
    if(!adult)assert(p.friends.some(f=>f.age>=6&&f.age<=7)&&p.club!=null);
    assert.equal(p.payCount,(adult?14:18)-(p.route==='summit'?1:0));
    const sum=p.cash+D.homes[p.home][2]+J.cars[p.car][2]+p.items.reduce((a,k)=>a+D.items[k].value,0)+p.prize/60;
    assert(Math.abs(sum-L.total(p))<.0001);
  }
}
console.log('OK: cards, job tables, pay, birthdays, friends, gifts, six controllers, island, saves, awards and 36 full games');
