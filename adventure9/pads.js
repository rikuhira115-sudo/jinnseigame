'use strict';
// Work with physical button and axis indices so the two Joy-Con halves
// can be calibrated horizontally even when they use different mappings.
const LifePads=(()=>{
  const actions=['ok','back','up','right','down','left'];
  const standard={ok:['b0','b1'],back:['b2','b3','b9'],up:['b12','-1'],down:['b13','+1'],left:['b14','-0'],right:['b15','+0']};
  function assignment(s,count){
    if(!s||!count||s.control==='share')return 0;
    return s.players.slice(0,s.turn).filter(p=>!p.cpu).length%count;
  }
  function signals(g){
    const set=new Set();
    g.buttons.forEach((b,i)=>{if(b.pressed)set.add('b'+i)});
    g.axes.forEach((v,i)=>{if(Math.abs(v)>.56&&Math.abs(v)<=1)set.add((v>0?'+':'-')+i)});
    return set;
  }
  function pressed(now,prev,mapping=standard){
    return actions.find(k=>[mapping[k]].flat().some(a=>now.has(a)&&!prev.has(a)));
  }
  function key(pads,index){
    const id=pads[index].id;
    const same=pads.slice(0,index).filter(g=>g.id===id).length;
    return id+'#'+same;
  }
  return {actions,assignment,signals,pressed,key};
})();
if(typeof module!=='undefined')module.exports=LifePads;
