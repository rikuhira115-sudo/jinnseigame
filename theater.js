'use strict';
const Theater=(()=>{
  function reel(p){
    const important=e=>/結婚！|交際開始|家族に！|大舞台|プロポーズ|就職|学級新聞|保護犬|美術館|飼い主|近道|映画化/.test(e.label);
    const film=p.reel;
    if(film.length<=10)return film;
    const choose=new Set([0,film.length-1]);
    for(let i=1;i<film.length-1&&choose.size<9;i++)if(important(film[i]))choose.add(i);
    while(choose.size<10){
      let max=0,at=0;
      for(let i=1;i<film.length-1;i++){
        const gap=Math.min(...[...choose].map(k=>Math.abs(k-i)));
        if(gap>max){max=gap;at=i}
      }
      choose.add(at);
    }
    return [...choose].sort((a,b)=>a-b).map(i=>film[i]);
  }
  function title(p){
    return p.route==='summit'&&p.award>500?'星をつかんだ挑戦者':p.kids.length>1?'にぎやかな家族の物語':p.wins>4?'島のチャンピオン':p.married?'ふたりで歩いた海辺の道':p.stage===3?Life.role(p)+'への道':p.items.length>=9?'思い出のコレクター':'海風と歩いた人生';
  }
  function filmView(p,esc){
    return '<article class="film"><small>人生のアルバム　／　'+esc(p.name)+'</small><h2>'+esc(title(p))+'</h2><div class="print"><canvas width="1050" height="420" id="movie"></canvas><b id="subtitle"></b></div><div id="frames"></div><button data-do="endfilm" data-first class="white">スキップ</button></article>';
  }
  function play(m,$,tone){
    const i=Math.floor(m.time/2050),e=m.scenes[i],t=m.time%2050;
    if(!e)return true;
    const el=$('movie');
    if(i!==m.index){
      m.index=i;
      $('subtitle').textContent=e.age+'歳　'+e.label;
      $('frames').innerHTML=m.scenes.map((_,n)=>'<i class="'+(n<=i?'on':'')+'"></i>').join('');
      const note=[392,494,587,659,587,523,440,494,392,523][i];
      tone(note,.95,'sine',.074);tone(note*1.5,.8,'sine',.04,.42);tone(note/2,1.6,'triangle',.06);
      el.parentNode.animate?.([{transform:'translateX(70px) rotate(4deg)',opacity:0},{transform:'rotate(-1deg)',opacity:1}],{duration:370});
    }
    Art.vignette(el,e.scene,{...m.p,age:e.age,job:e.job,partner:e.partner},t,{child:e.child,cast:e.group,shared:!!e.group,house:e.label.includes('購入')&&e.scene==='home'?e.house:undefined,car:e.label.includes('購入')&&e.scene==='city'?e.car:undefined},e.prop);
  }
  function stage(s,portrait,esc,fmt){
    const list=Life.ranking(s),r=s.card.honor;
    return '<div class="podium">'+list.map((p,i)=>{
      const old=r.prior.indexOf(p.id);
      return '<div class="nominee '+(r.winners.includes(p.id)?'winner':'')+'" style="--before:'+(old-i)+';--p:'+LifeData.colors[p.id]+'"><small>'+(1+list.findIndex(q=>Life.total(q)===Life.total(p)))+'位</small>'+portrait(p.id,p.age)+'<b>'+esc(p.name)+'</b><strong>'+fmt(Life.total(p))+'</strong></div>';
    }).join('')+'</div>';
  }
  function ranking(s,esc,portrait,fmt){
    const list=Life.ranking(s);
    return '<div class="finale"><h2>最終順位発表</h2>'+list.map((p,i)=>{
      const place=list.findIndex(q=>Life.total(p)===Life.total(q));
      return '<div style="--delay:'+((list.length-1-place)*.61+(place===0?.94:0))+'s;--p:'+LifeData.colors[p.id]+'" class="place '+(place===0?'gold':'')+'"><em>'+(place+1)+'位</em>'+portrait(p.id,p.age)+'<b>'+esc(p.name)+'</b><strong>'+fmt(Life.total(p))+'</strong></div>';
    }).join('')+'<button class="white" data-do="showfinal" data-first>決算へ</button></div>';
  }
  return {reel,title,filmView,play,stage,ranking};
})();
