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
  const payRange=(p,j)=>C.salary(p,j,1)+(j.unit?'〜'+C.salary(p,j,10):'')+'万円';
  function abilities(p){
    const bars=p.skill.map((value,i)=>{
      const g=C.level(value),next=C.nextLevel(value);
      const progress=next?Math.round(100*(value-C.levels[g])/(C.levels[g+1]-C.levels[g])):100;
      return '<div><span>'+grade(value)+D.stats[i]+'</span><i><u style="width:'+progress+'%"></u></i><small>'+(next?'あと'+next+'で '+C.marks[g+1]:'最高ランク')+'</small></div>';
    }).join('');
    const job=D.jobs[p.job],mate=D.partners[p.partner];
    const notes=p.done?[]:['大会は対応する能力が E で30%、1ランクごとに10ポイント上がり S で80%。'];
    if(!p.done&&job&&p.age<65)notes.push(job.name+'・'+(job.unit?'変動年収 ':'固定年収 ')+payRange(p,job)+'。'+D.stats[job.stat]+C.grade(p.skill[job.stat])+'で昇給試験 '+L.chance(p,'promotion',job.stat).percent+'%'+(job.unit?'、業績賞与 '+L.chance(p,'salary',job.stat).percent+'%':'')+'。');
    if(!p.done&&mate&&!p.married)notes.push(mate[0]+'とのデート '+p.dates+'回。'+(p.dates?'プロポーズの成功率 '+L.chance(p,'love',mate[2],{propose:true}).percent+'%。':'まずはふたりで出かけよう。'));
    return '<div class="abilities">'+bars+'</div>'+(notes.length?'<p class="abilityNote">'+notes.join('<br>')+'</p>':'');
  }
  function top(p){
    return btn('details',portrait(p.id,p.age)+'<span><small>P'+(p.id+1)+' ・ '+p.age+'歳'+(p.cpu?' ・ CPU':'')+'</small><b>'+esc(p.name)+'</b></span><i></i><span class="wallet"><small>'+esc(L.title(p))+'</small><b>'+icon('coin')+fmt(p.cash)+'</b></span>','playerTag','style="--p:'+D.colors[p.id]+'" aria-label="'+esc(p.name)+'のステータス"');
  }
  function symbol(o,i,p){
    const e=o.e;
    if(e.answer!=null)return '<i class="intent">'+(i?'B':'A')+'</i>';
    if(e.date!=null)return portrait(D.partners[e.date][3],p.age,D.partners[e.date][4]);
    if(e.home!=null||e.car!=null)return '<span class="jobPic"><canvas width="156" height="148" data-property="'+(e.home==null?'c'+e.car:'h'+e.home)+'"></canvas></span>';
    if(e.job!=null)return '<span class="jobPic"><canvas width="120" height="120" data-job="'+e.job+'" data-owner="'+p.id+'"></canvas></span>';
    let k=e.icon|| (e.lane!=null?'map':e.route?e.route==='port'?'flag':'star':e.child?'people':e.propose||e.wedding||e.place||e.dateTime?'heart':e.breakup?'back':e.promotion?'book':e.pay?'coin':e.career||e.keepJob?'case':e.contest?'trophy':e.dream?'cards':e.goal?'map':e.home!=null||e.keepHouse?'home':e.garage||e.car!=null||e.keepCar?'flag':null);
    if(e.club!=null||e.track||e.childhood!=null)k=['book','leaf','star'][i];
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
      const range=payRange(p,j);
      detail=o.disabled?detail:'年収 '+range;
      small='<small class="careerHint">'+(o.disabled?range:o.detail)+'</small>';
      tone=' vocation skill'+j.stat;
    }else if(e.date!=null){
      const same=p.crush===e.date||p.lastInvite===e.date;
      small='<small class="careerHint">'+(e.invited?'相手からのお誘い':same?'前に会った人':D.partners[e.date][2]===0?'じっくり話すのが好き':D.partners[e.date][2]===1?'外で遊ぶのが好き':'表現するのが好き')+'</small>';
      tone=' mate';
    }else if(e.car!=null||e.home!=null){
      const isHome=e.home!=null,at=isHome?e.home:e.car,owned=(isHome?p.home:p.car)===at;
      const asset=isHome?(at?'収入ごとに '+fmt(D.homes[at][3])+' 節約':owned?'住居費の節約なし':'家を売って賃貸へ'):C.vehicle[at][2];
      detail=owned?(isHome?'今の住まい':'今の車'):o.disabled?'あと '+fmt(-e.cash-p.cash)+' 必要':e.cash>0?'手元に ＋'+fmt(e.cash):e.cash<0?'支払い '+fmt(-e.cash):'追加の支払いなし';
      small='<small class="careerHint">'+asset+'</small>';
    }else if(e.past!=null)detail=['飼い主を一緒に探す','学級新聞に載せる','島のことを教える'][i];
    else if(e.wedding)detail=['波の音を聞きながら','季節の花に囲まれて','夜空の下で誓う'][i];
    else if(e.lesson)detail=['音楽に親しむ','プールで練習','色や形を楽しむ'][i];
    else if(e.inherit)detail='親と同じ道を目指す';
    if(e.keepJob){
      const here=D.jobs[p.job];
      small='<small class="careerHint">年収 '+payRange(p,here)+'</small>';
    }
    if(e.lane!=null)tone=' lane lane'+e.lane;
    return btn('pick'+i,symbol(o,i,p)+'<span class="intentText"><b>'+esc(label)+'</b>'+(detail?'<small>'+esc(detail)+'</small>':'')+small+'</span>'+(n<9&&!auto&&!o.disabled?'<kbd>'+(n+1)+'</kbd>':''),'choiceBtn'+tone,(o.disabled||auto?'disabled ':'')+(i===first?'data-first':''));
  }
  function intro(c){
    if(c.grid==='jobs')return c.initial?'最初の仕事を選ぼう':'転職する？';
    if(c.cause)return c.cause+' の続き';
    if(c.from&&c.from!==c.heading)return c.from;
    return '';
  }
  function prose(p,c){
    if(c.payroll)return c.payroll.lead+(c.payroll.fixed?'固定年収の4年分を受け取りました。':'今回の収入と支出を確認しよう。');
    if(!c.receipt||c.shared||c.honor||c.text.startsWith('支給'))return c.text;
    if(c.house)return D.homes[c.house][0]+'に引っ越した。収入のたびに住居費を'+fmt(D.homes[c.house][3])+'節約できる。';
    if(c.heading.includes('特別賞与'))return '短期の仕事をやり遂げた！ 報酬が口座に振り込まれた。';
    let text=c.text.replace(/「[^」]*」カードを獲得！/g,'').replace(/(魅力|体力|知力|絆|基本給)＋[0-9]+(万円)?/g,'').trim();
    if(c.item!=null&&c.scene==='treasure'&&c.heading.includes('見つけた'))return '新しい思い出がアルバムに加わった。';
    if(c.scene==='wedding')return text.replace(/\s*＋[\d,]+万円\s*$/,'');
    if(!text||/^[＋−ー\-\d万円,。 　]+$/.test(text))return c.positive?'今日の成果を記録した。':'次の機会に向けて練習しよう。';
    return text.replace(/。\s*。/g,'。').replace(/ ・$/,'').replace(/\s*＋[\d,]+万円\s*$/,'');
  }
  function receipt(c){
    if(c.payroll)return '';
    const parts=c.receipt||[];
    if(!parts.length||c.honor||c.shared&&!c.upgrades)return '';
    return '<div class="receipt">'+parts.filter(v=>!c.shared||v[3]).map(([key,label,debit,up],i)=>'<span class="'+(up?'levelUp':debit?'debit':'')+'" style="--n:'+i+'">'+icon(key)+esc(label)+'</span>').join('')+'</div>';
  }
  function confirm(p,c,o){
    const e=o.e;
    if(e.job!=null){
      const j=D.jobs[e.job],a=Journey.careers[j.id];
      const old=p.job>=0?'<p class="switchWarning">'+esc(L.role(p))+'の勤続年数と昇給はリセットされます。</p>':'';
      const compare=p.job>=0?'<small>現在　'+payRange(p,D.jobs[p.job])+'</small>':'';
      const rule=j.unit?'基本給 '+j.pay+'万円 ＋ 出目 × '+j.unit+'万円。':'収入マスで固定給4年分を支給。';
      return {title:j.name+'を選ぶ？',body:'<div class="jobPassport">'+symbol(o,0,p)+'<div><small>'+(j.unit?'変動年収　／　出目 1 〜 10':'固定年収　／　ルーレットなし')+'</small><strong>'+payRange(p,j)+'</strong>'+compare+'</div></div><div class="jobPath">'+a.slice(0,3).map(r=>'<b>'+esc(r)+'</b>').join('<i>›</i>')+'</div><p>'+j.description+'<br>'+rule+'昇給1回で年収 ＋'+C.raise(j)+'万円。</p><div class="jobForecast"><b>'+D.stats[j.stat]+' '+grade(p.skill[j.stat])+'</b><span>昇給試験 '+L.chance(p,'promotion',j.stat).percent+'%</span>'+(j.unit?'<span>賞与 '+L.chance(p,'salary',j.stat).percent+'%</span>':'')+'<span>交際 ＋'+C.charm(j)*10+'%</span></div>'+old,go:p.job>=0?'転職する':'この仕事に就く'};
    }
    if(e.date!=null){
      const mate=D.partners[e.date],who=mate[0],odds=L.chance(p,'love',mate[2],{id:e.date,invited:e.invited});
      return {title:who+'と話してみよう',body:'<div class="meetPhoto">'+portrait(mate[3],p.age,mate[4])+'</div><b>'+mate[1]+'</b><p>'+esc(e.invited?'「今度、ふたりで出かけませんか？」と誘われた。':C.meeting[e.date][0]+who+'と目が合った。')+'<br>交際が始まったら、初デートは「'+C.meeting[e.date][1]+'」。</p><div class="dateForecast"><b>交際の成功率 '+odds.percent+'%</b><small>'+odds.detail+'</small></div>',go:e.invited?'気持ちを伝える':'交際を申し込む'};
    }
    if(e.breakup)return {title:'交際を終えますか？',body:'<p>'+D.partners[p.partner][0]+'とは別々の道を歩みます。もう一度交際することはできません。</p>',go:'交際を終える'};
    if(e.home!=null||e.car!=null){
      const isHome=e.home!=null,k=isHome?e.home:e.car,data=isHome?D.homes:Journey.cars,old=isHome?p.home:p.car;
      const a=data[k],credit=data[old][2],remain=p.cash+credit-a[1];
      return {title:a[0]+'に変更する？',body:'<div class="estimate"><div>手持ちの現金<b>'+fmt(p.cash)+'</b></div>'+(credit?'<div>'+data[old][0]+(isHome?'の売却':'の下取り')+'<b>＋'+fmt(credit)+'</b></div>':'')+(a[1]?'<div>購入費<b>−'+fmt(a[1])+'</b></div>':'')+'<div>残る現金<b>'+fmt(remain)+'</b></div></div><p>決算の評価額は'+fmt(a[2])+'。'+(isHome?k?'収入マスごとに住居費を'+fmt(a[3])+'節約。':'住居費の節約はなくなります。':C.vehicle[k][2]+'。')+'</p>',go:isHome?'引っ越す':'乗り換える'};
    }
  }
  function board(s){
    return '<div class="raceList">'+L.awards.map(a=>{
      const best=Math.max(...s.players.map(a.score)),w=s.players.filter(q=>a.score(q)===best);
      const value=a.id===3?D.homes[best][0]:[5,6,7].includes(a.id)?C.grade(best):best+a.unit;
      return '<div>'+icon(a.icon)+'<span><b>'+a.name+'</b><small>'+esc(w.length===s.players.length&&w.length>1?'全員が同率':w.map(q=>q.name).join('・'))+'</small></span><strong>'+esc(value)+'</strong></div>';
    }).join('')+'</div>';
  }
  return {grade,abilities,top,option,signature,intro,prose,receipt,confirm,board};
}
