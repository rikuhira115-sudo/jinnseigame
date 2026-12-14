'use strict';
// One input for every game. The move that brought the group here sets the course.
const Festival=(()=>{
  const clamp=x=>Math.max(0,Math.min(100,Math.round(x)));
  const keys=['KeyA','KeyS','KeyD','KeyJ','KeyK','KeyL'];
  function frame(g,t,seed){
    let x=0,word='',ok=false,value=0,slot=0;
    const a=1+seed%5,b=2+seed%4,correct=1+seed%3;
    switch(g){
      case 0:case 5:
        x=50+47*Math.sin(t/(g?620:440)-1.55);
        word=g?'鳥を中央で撮ろう':'金色のゾーンを狙おう';
        value=clamp(100-Math.abs(x-50)*2.25);ok=value>=75;break;
      case 1:{
        slot=Math.floor(t/850);ok=slot%4===correct;
        const m=(slot+4-correct)%4;
        word=a+' ＋ '+b+' ＝ '+(a+b+[0,2,-1,1][m])+' ？';
        x=(t%850)/8.5;value=ok?clamp(100-(t%850)/17):0;break;
      }
      case 2:
        ok=t%1860<1070;word=ok?'青！　進め！':'赤！　止まって！';value=ok?34:-24;x=t%1860/18.6;break;
      case 3:
        slot=Math.floor(t/1700);x=t%1700/17;word=['野菜を切ろう','スープに入れよう','お皿に盛ろう'][slot]||'完成！';ok=Math.abs(x-50)<19;value=slot<3?Math.max(0,34-Math.abs(x-50)*.9):0;break;
      case 4:{
        const lag=t-(1120+seed*147);
        ok=lag>=0;word=ok?'宝石だ！':'光るまで待って…';value=ok?clamp(110-lag*.075):0;x=ok?50:15+t%1500/1500*70;break;
      }
    }
    return {x,word,ok,value,slot};
  }
  function create(s,count){
    const mini=s.card.mini,humans=mini.ids.filter(id=>!s.players[id].cpu);
    const shared=humans.length>1&&(s.control==='share'||count>0&&count<s.players.filter(p=>!p.cpu).length);
    return {...mini,humans,shared,turn:0,start:null,t:0,points:{},done:{},slots:{},last:{}};
  }
  const playing=m=>m.shared?[m.humans[m.turn]]:m.humans;
  function view(m,s,esc,icon){
    const [title,hint,mark]=Journey.games[m.game],ids=playing(m);
    const msg=m.shared?esc(s.players[ids[0]].name)+' に渡してね　'+(m.turn+1)+' / '+m.humans.length:'決定ボタン・画面タップ・下のキーで参加';
    return '<div class="fest"><div class="festTitle">'+icon(mark)+title+'<small>全員参加</small></div><div class="arena"><div id="cue">'+msg+'</div><div class="runway game'+m.game+'"><i></i><b id="runner"><canvas width="176" height="176" id="sprite"></canvas></b></div><div id="timer"></div></div>'+
      '<div class="team">'+ids.map(id=>'<button data-do="hit'+id+'" style="--p:'+LifeData.colors[id]+'"><span>'+esc(s.players[id].name)+'</span><small>'+(ids.length===1?'決定':keys[m.humans.indexOf(id)].slice(-1))+'　<b id="score'+id+'">0</b> 点</small></button>').join('')+'</div></div>'+
      '<div class="dialogue"><h2>'+title+'</h2><p>'+hint+'　'+(m.humans.length< m.ids.length?'CPUも参加！':'')+'</p><div class="response"><button class="primary" data-first data-do="go" id="go">スタート</button><button data-do="pass" class="white">スキップ</button></div></div>';
  }
  function hit(m,id){
    if(m.start===null||m.t<0||m.t>=5200||!playing(m).includes(id)||m.done[id]||(m.last[id]??-500)+110>m.t)return false;
    const f=frame(m.game,m.t,m.seed);
    if(m.game===3&&m.slots[id]===f.slot)return false;
    m.slots[id]=f.slot;m.last[id]=m.t;
    m.points[id]=clamp((m.points[id]||0)+f.value);
    if(m.game!==2&&m.game!==3||m.game===2&&m.points[id]>=100||m.game===3&&f.slot>=2)m.done[id]=true;
    return true;
  }
  function update(m,elapsed,$){
    if(m.start===null){Art.sprite($('sprite'),m.game,elapsed,false,0,playing(m)[0]);return}
    m.t=elapsed-m.start;
    const t=Math.max(0,m.t),f=frame(m.game,t,m.seed),runner=$('runner');
    runner.style.left=f.x+'%';
    Art.sprite($('sprite'),m.game,t,f.ok,f.slot,playing(m)[0]);
    runner.classList.toggle('lit',f.ok&&m.game!==1);
    $('timer').style.width=Math.max(0,100-t/52)+'%';
    $('cue').textContent=m.t<0?'よーい…':f.word;
    $('cue').className=m.game===2?(f.ok?'go':'wait'):'';
    const ids=playing(m);
    for(const id of ids)$('score'+id).textContent=m.points[id]||0;
    if(t>=5200||ids.every(id=>m.done[id]&&m.t-m.last[id]>440)){
      if(m.shared&&m.turn+1<m.humans.length){m.turn++;m.start=null;return 'next'}
      return 'finish';
    }
  }
  return {keys,create,playing,frame,view,hit,update};
})();
if(typeof module!=='undefined')module.exports=Festival;
