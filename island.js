'use strict';
// All coordinates are in one world. Sample at equal arc lengths, with extra clearance at stops.
const Island=(()=>{
  const L=typeof Life!=='undefined'?Life:require('./engine.js');
  function round(points,closed=false,steps=22){
    const out=[],n=points.length,at=i=>points[closed?(i+n)%n:Math.max(0,Math.min(i,n-1))];
    for(let i=0;i<(closed?n:n-1);i++)for(let j=0;j<steps;j++){
      const t=j/steps;
      out.push([0,1].map(k=>{
        const a=at(i-1)[k],b=at(i)[k],c=at(i+1)[k],d=at(i+2)[k];
        return b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-a-3*c+d)));
      }));
    }
    if(!closed)out.push(points[n-1].slice());
    return out;
  }
  const distance=([x,z],[a,b])=>Math.hypot(x-a,z-b);
  function sample(knots,count,start=1.18,end=1.18){
    const dense=round(knots),arc=[0];
    for(let i=1;i<dense.length;i++)arc.push(arc[i-1]+distance(dense[i-1],dense[i]));
    const spacing=arc.at(-1)/(count-2+start+end);
    let i=1;
    return Array.from({length:count+1},(_,k)=>{
      if(!k)return knots[0];
      if(k===count)return knots.at(-1);
      const d=(k-1+start)*spacing;
      while(arc[i]<d)i++;
      return dense[i-1].map((v,j)=>v+(dense[i][j]-v)*(d-arc[i-1])/(arc[i]-arc[i-1]));
    });
  }
  const main=[],sides=[[],[],[]],cape=[],lakes=[],hills=[],sites=[],places=[],paths=[];
  const zone=(x,z,dx=1,dz=1)=>(a,b)=>[x+dx*a,z+dz*b];
  // Four sweeps of the island. Some districts turn north, others start at the southern pass.
  const frames=[zone(29,78),zone(58,78),zone(87,78),zone(116,78),zone(116,52),
    zone(116,52,-1),zone(87,52,-1),zone(58,52,-1),zone(29,52,-1),zone(29,26,-1),
    zone(29,26),zone(58,26),zone(87,26),zone(116,26),zone(116,0),
    zone(116,0,-1),zone(87,0,-1),zone(58,0,-1)];
  const block=(i,knots)=>{
    const start=24*i,frame=frames[i],path=sample(knots.map(p=>frame(...p)),24);
    path.forEach((pt,j)=>main[start+j]=pt);
  };
  const lake=(i,x,z,rx,rz)=>lakes.push([...frames[i](x,z),rx,rz,i]);
  const peak=(i,x,z,r)=>hills.push([...frames[i](x,z),r,i]);
  const site=(i,x,z,type='local')=>sites.push([...frames[i](x,z),type,i]);
  block(0,[[0,0],[3,-1],[5,-5],[9,-7],[14,-5],[14,-1],[11,3],[13,7],[20,7],[24,3],[26,0],[29,0]]);
  lake(0,8,-2,3,2.45);site(0,4.7,3);peak(0,20,1,2.65);
  block(1,[[0,0],[4,1],[8,6],[14,8],[19,5],[18,1],[14,-3],[15,-8],[21,-9],[26,-5],[29,0]]);
  peak(1,12,1,3.05);site(1,22,-3);lake(1,6,-5,4.2,2.8);
  block(2,[[0,0],[3,3],[7,2],[9,-4],[15,-7],[22,-4],[23,1],[19,5],[17,9],[24,9],[27,4],[29,0]]);
  site(2,15,-1);lake(2,10,7,3.6,2.5);peak(2,4,-6,2.1);
  block(3,[[0,0],[4,1],[8,6],[14,8],[21,6],[24,0],[21,-6],[15,-8],[14.5,-13]]);
  lake(3,14.5,0,6.5,4.85);site(3,6,-4);peak(3,24,-9,1.7);
  block(4,[[14.5,13],[16,8],[22,5],[23,-1],[19,-7],[13,-8],[8,-4],[7,2],[3,3],[0,0]]);
  peak(4,14.5,0,4.1);site(4,10,6);lake(4,4,-8,3.1,2.1);
  function fork(i,spine,upper,lower,join){
    const f=frames[i],world=points=>points.map(p=>f(...p));
    const base=24*i,split=spine.at(-1);
    const lanes=[spine,[spine[0],...upper,split],[spine[0],...lower,split]];
    lanes.forEach((knots,lane)=>{
      if(!L.lanes(base).includes(lane))return;
      sample(world(knots),12,1.21,1.09).forEach((pt,k)=>{
        if(!lane)main[base+k]=pt;
        else if(k&&k<12)sides[lane][base+k]=pt;
      });
    });
    sample(world([split,...join]),12,1.09,1.18).forEach((pt,k)=>main[base+12+k]=pt);
  }
  fork(5,[[0,0],[4,1],[9,-1],[14,0],[20,0]],[[3,-4],[8,-6],[15,-5],[18,-3]],[[3,5],[9,7],[16,6],[18,3]],[[23,-4],[21,-8],[25,-10],[28,-6],[29,0]]);
  site(5,10,10,'theme');site(5,10,-9,'wheel');
  block(6,[[0,0],[4,4],[7,8],[12,7],[14,2],[11,-4],[15,-9],[21,-8],[24,-2],[29,0]]);
  lake(6,7,0,3,3.4);peak(6,18,-3,2.4);site(6,21,5,'wheel');
  fork(7,[[0,0],[5,-1],[9,1],[15,-1],[20,0]],[[3,-5],[9,-6],[15,-7],[18,-4]],[[3,3],[7,6],[13,6],[18,4]],[[23,4],[21,8],[25,10],[28,6],[29,0]]);
  site(7,10,-10,'theme');lake(7,23,-7,3.8,3.2);site(7,10,10);
  block(8,[[0,0],[4,-3],[8,-1],[8,5],[14,8],[21,6],[24,0],[22,-7],[16,-8],[14.5,-13]]);
  peak(8,15,0,4.1);lake(8,6,-8,3.4,2.2);site(8,22,9);
  fork(9,[[14.5,13],[16,9],[14,4],[16,0],[15,-5]],[[10,10],[8,4],[10,0],[11,-3]],[[20,10],[22,4],[21,0],[19,-4]],[[13,-9],[7,-9],[5,-4],[4,-1],[0,0]]);
  site(9,24,3,'theme');lake(9,3,6,3.6,3.9);
  block(10,[[0,0],[5,1],[7,6],[12,9],[19,7],[23,1],[22,-5],[17,-6],[13,-5],[10,-7],[14,-9],[23,-8],[27,-5],[29,0]]);
  lake(10,15,1,5.2,4.3);site(10,5,-5);peak(10,26,6,1.85);
  fork(11,[[0,0],[4,1],[10,-1],[16,-2],[20,0]],[[3,-4],[9,-6],[14,-8],[18,-5]],[[4,5],[10,6],[15,4],[18,3]],[[21,6],[24,9],[28,7],[27,3],[29,0]]);
  site(11,10,9,'theme');peak(11,24,-6,3);
  block(12,[[0,0],[3,-6],[9,-8],[15,-6],[16,0],[12,5],[14,9],[21,9],[25,5],[25,1],[29,0]]);
  site(12,9,-2);lake(12,20,3,2.4,3.3);peak(12,23,-6,2.8);
  fork(13,[[0,0],[5,-1],[10,1],[15,1],[20,0]],[[2,-4],[8,-6.8],[15,-5.3],[18,-3.3]],[[3,4],[9,7],[16,6],[19,3]],[[24,-3],[24,-8],[20,-10],[16,-10],[14.5,-13]]);
  site(13,9,-10,'theme');peak(13,9,10,1.9);
  block(14,[[14.5,13],[12,8],[7,6],[6,1],[11,-2],[17,0],[21,-4],[18,-8],[10,-9],[4,-6],[0,0]]);
  lake(14,18,6,3.8,3.8);peak(14,4,9,2.15);site(14,12,-6);
  fork(15,[[0,0],[5,1],[11,-1],[16,1],[20,0]],[[4,-3],[9,-6],[15,-5],[18,-3]],[[4,5],[10,6],[14,7],[18,5]],[[24,-4],[22,-8],[26,-10],[29,-5],[29,0]]);
  site(15,9,-9,'theme');lake(15,24,7,3.6,2.25);
  block(16,[[0,0],[3,5],[9,8],[15,7],[18,2],[16,-3],[19,-8],[24,-8],[26,-4],[29,0]]);
  lake(16,10,0,4.75,4.6);site(16,4,-5);peak(16,23,5,2.9);
  const end=frames[17];
  const finish=(base,n,knots)=>sample(knots.map(p=>end(...p)),n).forEach((pt,j)=>main[base+j]=pt);
  finish(408,12,[[0,0],[2,4],[5,7],[2.5,10],[6,12.4],[10,12.5],[14,11]]);
  finish(420,12,[[14,11],[19,13.4],[24,13.2],[27,10],[26,5],[23,3],[20,3]]);
  finish(432,2,[[20,3],[18,2],[16,0]]);
  const capePath=sample([[0,0],[4,-4.7],[8,-6],[13,-5],[16,0]].map(p=>end(...p)),L.cape.length-L.cape.indexOf(408)-1);
  L.cape.filter(v=>v>=408).forEach((v,k)=>cape[v]=capePath[k]);
  lake(17,12,5,5,3.5);site(17,22,9);peak(17,25,-4,3.15);
  const coast=round([[19,77],[22,65],[8,63],[-1,54],[0,40],[-2,29],[2,17],[18,9],[33,2],[43,-11],[63,-13],[77,-17],[99,-15],[123,-16],[141,-12],[146,0],[144,16],[148,33],[139,41],[144,53],[143,69],[147,81],[135,91],[119,89],[105,94],[91,92],[77,94],[61,91],[43,93],[29,89]],true,8);
  const point=(p,v)=>p.route==='summit'&&cape[v]?cape[v]:sides[L.activePath(p,v)?.lane]?.[v]||main[v];
  const tiles=[];
  main.forEach((pt,v)=>tiles.push({pt,v,lane:0}));
  for(const lane of [1,2])sides[lane].forEach((pt,v)=>tiles.push({pt,v,lane}));
  cape.forEach((pt,v)=>{if(v!==408&&v!==434)tiles.push({pt,v,lane:3})});
  paths.push([main,'#ffc145']);
  for(const start of L.forks)for(const lane of L.lanes(start).slice(1))paths.push([Array.from({length:13},(_,i)=>sides[lane][start+i]||main[start+i]),lane===1?'#ff719d':'#12b899']);
  paths.push([cape.filter(Boolean),'#9865e5']);
  for(let i=0;i<18;i++)places.push(main[24*i+10]);
  return {point,main,tiles,sides,cape,paths,coast,round,lakes,hills,sites,places,distance};
})();
if(typeof module!=='undefined')module.exports=Island;
