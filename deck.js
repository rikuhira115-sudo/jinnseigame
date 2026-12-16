'use strict';
function makeDeck({icon,btn,esc,portrait,fmt,cardView}){
  const D=LifeData,L=Life,C=Chapters;
  const sections={
    school:['学校','book','#386dc5'],babyPlay:['幼少期','sun','#dd6e23'],park:['街の出来事','leaf','#138778'],
    city:['仕事','case','#2967c4'],sea:['島めぐり','map','#08769c'],home:['暮らし','home','#128472'],
    love:['恋愛','heart','#d63971'],baby:['子育て','people','#bd4987'],wedding:['結婚式','heart','#c33964'],
    show:['チャレンジ','trophy','#9a4abb'],shop:['お出かけ','bag','#c76921'],treasure:['カード','cards','#7846b8']
  };
  function signature(p,c){
    if(c.transfer)return ['お祝い','heart','#c33964'];
    if(c.trouble)return ['トラブル','alert','#bf3254'];
    if(c.friend!=null)return ['交友','people','#be3268'];
    if(c.quiz||c.explanation)return ['二択クイズ','quiz','#2067be'];
    if(c.payroll)return ['収入日','coin','#b47200'];
    if(c.capeResult)return ['星降り岬','trophy','#7846b8'];
    if(c.windfall)return ['臨時収入','coin','#ae6700'];
    if(c.grid==='roads'||c.options.some(o=>o.e.route))return ['分かれ道','map','#117e74'];
    if(c.cause||c.flash)return ['あの日の続き','book','#925aa1'];
    if(c.shared)return ['みんなの思い出','people','#b8405b'];
    if(c.shop||c.house||c.car!=null)return ['暮らし','home','#148679'];
    if(c.grid==='jobs')return ['仕事選び','case','#3466ba'];
    if(c.honor)return ['特別賞','trophy','#a35c00'];
    if(c.scene==='city'&&(p.age<19||p.age>=65))return ['街の出来事','map','#117e74'];
    return sections[c.scene]||sections.park;
  }
  function grade(value){
    return '<b class="rankMark r'+C.level(value)+'">'+C.grade(value)+'</b>';
  }
  const payRange=(p,j)=>L.payText(j);
  function abilities(p){
    const bars=p.skill.map((value,i)=>{
      const g=C.level(value),next=C.nextLevel(value);
      const progress=next?Math.round(100*(value-C.levels[g])/(C.levels[g+1]-C.levels[g])):100;
      return '<div><span>'+grade(value)+D.stats[i]+'</span><i><u style="width:'+progress+'%"></u></i><small>'+(next?'あと'+next+'で '+C.marks[g+1]:'最高ランク')+'</small></div>';
    }).join('');
    const job=D.jobs[p.job],mate=D.partners[p.partner];
    const notes=['知力は進学・就活、体力は競技、魅力は交友に役立ちます。'];
    if(L.working(p))notes.push(job.name+'　'+L.payText(job,p.stage)+' ／ 収入日。'+L.nextPromotion(p)+(L.nextYear(p)?'　'+L.payText(job,p.stage+1):'')+'。');
    if(mate)notes.push(mate[0]+'と'+L.relation(p,p.partner)+'・好感度 '+L.contact(p,p.partner).affinity+'　デート '+L.contact(p,p.partner).dates+'回');
    return '<div class="abilities">'+bars+'</div>'+(notes.length?'<p class="abilityNote">'+notes.join('<br>')+'</p>':'');
  }
  function top(p){
    return btn('details',portrait(p.id,p.age)+'<span><small>P'+(p.id+1)+' ・ '+p.age+'歳'+(p.cpu?' ・ CPU':'')+'</small><b>'+esc(p.name)+'</b></span><i></i><span class="wallet"><small>'+esc(L.title(p))+'</small><b>'+icon('coin')+fmt(p.cash)+'</b></span>','playerTag','style="--p:'+D.colors[p.id]+'" aria-label="'+esc(p.name)+'のステータス"');
  }
  function symbol(o,i,p){
    const e=o.e;
    if(e.answer!=null)return '<i class="intent">'+(i?'B':'A')+'</i>';
    if(e.person!=null)return portrait(D.partners[e.person][3],p.age,D.partners[e.person][4]);
    if(e.home!=null||e.car!=null)return '<span class="jobPic"><canvas width="156" height="148" data-property="'+(e.home==null?'c'+e.car:'h'+e.home)+'"></canvas></span>';
    if(e.job!=null)return '<span class="jobPic"><canvas width="120" height="120" data-job="'+e.job+'" data-owner="'+p.id+'"></canvas></span>';
    let k=e.icon|| (e.lane!=null?'map':e.route?e.route==='port'?'flag':'star':e.child?'people':e.propose||e.wedding||e.place||e.dateTime?'heart':e.breakup?'back':e.promotion?'book':e.pay?'coin':e.career||e.keepJob?'case':e.contest?'trophy':e.dream?'cards':e.goal?'map':e.home!=null||e.keepHouse?'home':e.garage||e.car!=null||e.keepCar?'flag':null);
    if(e.club!=null||e.childhood!=null)k=['book','leaf','star'][i];
    if(e.past!=null)k=['heart','book','map'][i];
    if(e.project)k=e.project==='craft'?'case':'people';
    if(e.lesson)k=['star','leaf','book'][i];
    if(e.prop==='camera')k='cards';
    if(e.prop==='boat')k='map';
    return '<i class="intent">'+(k?icon(k):String(i+1))+'</i>';
  }
  function option(o,i,p,c,auto,first,n=i){
    const e=o.e,j=D.jobs[e.job];
    let detail=o.detail,label=o.label,small='',tone='';
    if(j){
      small='<small class="careerHint">'+(j.base===10?'条件なし':D.stats[j.stat]+' '+C.grade(p.skill[j.stat]))+' ・ '+j.work+'</small>';
      tone=' vocation skill'+j.stat;
    }else if(e.person!=null){
      const f=L.contact(p,e.person);
      small='<small class="careerHint">'+f.age+'歳で出会う</small>'+meter(f);tone=' mate';
    }else if(e.cost!=null){
      small='<small class="careerHint">決算 '+fmt(e.value)+' ・ '+esc(o.detail)+'</small>';
      detail='−'+fmt(e.cost)+' ／ '+(o.disabled?'あと'+fmt(e.cost-p.cash)+'必要':'残り'+fmt(p.cash-e.cost));
    }else if(e.contest){
      const t=e.contest;
      detail=D.stats[t.stat]+C.grade(p.skill[t.stat])+' '+t.target*10+'％で＋'+fmt(t.prize+(p.car===2?220:0))+' ／ 敗退で'+D.stats[t.stat]+'＋1';
    }else if(e.stat!=null&&!e.use){
      const parts=[D.stats[e.stat]+'＋'+(e.plus??2)];
      if(e.cash)parts.push(L.signed(e.cash));
      if(e.item!=null)parts.push(D.items[e.item].name+'カード');
      if(e.project)parts.push('後日 '+(e.project==='team'?'＋220万円':D.stats[e.stat]+'＋1'));
      if(e.side!=null){
        const [,,,stat,item,cash]=C.detours[e.side][e.branch],v=(cash||0)+(p.car===3?160:0);
        parts.push('後日 '+D.stats[stat]+'＋1'+(item!=null?'・カード':'')+(v?'・'+L.signed(v):''));
      }
      detail=parts.join('　');
    }
    if(e.lane!=null)tone=' lane lane'+e.lane;
    return btn('pick'+i,symbol(o,i,p)+'<span class="intentText"><b>'+esc(label)+'</b>'+(detail?'<small>'+color(detail)+'</small>':'')+small+'</span>'+(n<9&&!auto&&!o.disabled?'<kbd>'+(n+1)+'</kbd>':''),'choiceBtn'+tone,(o.disabled||auto?'disabled ':'')+(i===first?'data-first':''));
  }
  function intro(c){
    if(c.grid==='jobs')return c.initial?'最初の仕事を選ぼう':'転職する？';
    if(c.cause)return c.cause+' の続き';
    if(c.from&&c.from!==c.heading)return c.from;
    return '';
  }
  const color=str=>esc(str).replace(/([＋−][\d,]+(?:億[\d,]*)?(?:万)?円?)/g,n=>'<b class="'+(n.startsWith('−')?'loss':'gain')+'">'+n+'</b>');
  const meter=f=>'<i class="affinity"><u style="width:'+f.affinity+'%"></u></i>';
  function prose(p,c){
    if(c.payroll)return c.payroll.fixed?'固定給を受け取りました。次の節目は'+L.nextPromotion(p)+'。':'収入の内訳を確認しよう。';
    return c.text;
  }
  function receipt(c){
    if(c.payroll||c.transfer)return '';
    const parts=c.receipt||[];
    if(!parts.length||c.honor||c.shared&&!c.upgrades)return '';
    return '<div class="receipt">'+parts.filter(v=>!c.shared||v[3]).map(([key,label,debit,up],i)=>'<span class="'+(up?'levelUp':debit?'debit':'')+'" style="--n:'+i+'">'+icon(key)+esc(label)+'</span>').join('')+'</div>';
  }
  function confirm(p,c,o){
    const e=o.e;
    if(e.job!=null){
      const j=D.jobs[e.job],a=Journey.careers[j.id];
      const compare=c.initial?'':'<p>現在　'+esc(L.role(p))+'　'+L.payText(D.jobs[p.job],p.stage)+'<br>応募で転職カードを1枚使用。採用時に勤続年数がリセットされます。</p>';
      const fallback=e.rate===10?'必ず採用':c.initial?'不採用ならフリーター':'不採用なら現職を継続';
      const promos=Rules.promotionYears.map((yr,i)=>{
        if(!i&&j.id===12&&C.level(p.skill[1])>=3)yr-=3;
        if(p.age+yr>=(j.id===14?35:65))return '';
        return '<span>'+yr+'年後　'+a[i]+'<b>'+L.payText(j,i+1)+'</b></span>';
      }).join('');
      return {title:j.name+'に応募する？',body:'<div class="jobPassport">'+symbol(o,0,p)+'<div><small>'+j.work+' ／ '+(j.fixed?'固定給':'変動給')+'</small><strong>'+payRange(p,j)+'</strong></div></div><div class="jobForecast"><b>'+(j.base===10?'条件なし':D.stats[j.stat]+' '+grade(p.skill[j.stat]))+'</b><span>採用 '+e.rate*10+'％</span><span>'+fallback+'</span></div><p>'+color(j.trait)+'</p><div class="promoTable">'+(promos||'この年齢からは昇進なし')+'</div>'+compare,go:e.rate===10?'この職業に決める':'応募する'};
    }
    if(e.cost!=null){
      return {title:o.label+'を買う？',body:'<div class="jobPassport">'+symbol(o,0,p)+'<div><strong>'+color(o.detail)+'</strong><small>決算の評価額 '+fmt(e.value)+'</small></div></div><div class="estimate"><div>所持金<b>'+fmt(p.cash)+'</b></div><div>購入費<b class="loss">−'+fmt(e.cost)+'</b></div><div>購入後の所持金<b>'+fmt(p.cash-e.cost)+'</b></div></div><p>'+Rules.cards[c.shop][0]+'を1枚使用。購入は一生に1回です。</p>',go:'購入を確定する'};
    }
  }
  function board(s){
    return '<div class="raceList">'+L.awards.map(a=>{
      const best=Math.max(...s.players.map(a.score)),w=s.players.filter(q=>a.score(q)===best);
      const value=a.id===3?D.homes[best][0]:[5,6,7].includes(a.id)?C.grade(best):best+a.unit;
      return '<div>'+icon(a.icon)+'<span><b>'+a.name+'</b><small>'+esc(w.length===s.players.length&&w.length>1?'全員が同率':w.map(q=>q.name).join('・'))+'</small></span><strong>'+esc(value)+'</strong></div>';
    }).join('')+'</div>';
  }
  return {meter,color,grade,abilities,top,option,signature,intro,prose,receipt,confirm,board};
}
