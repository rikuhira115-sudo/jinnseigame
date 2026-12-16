'use strict';
(()=>{
  if(typeof Rules==='undefined'||typeof Chapters==='undefined'||typeof makeDeck==='undefined'||typeof Journey==='undefined'||typeof Theater==='undefined'||typeof IslandQuiz==='undefined'||typeof LifeData==='undefined'||typeof Episodes==='undefined'||typeof Life==='undefined'||
    typeof World==='undefined'||typeof Art==='undefined'||typeof LifePads==='undefined'){
    const target=document.getElementById('app');
    target.innerHTML='<div class="veil"><section class="panel"><h2>読み込みが途中で止まりました</h2><p>ゲームのデータをもう一度読み込みます。</p><button class="primary">再読み込み</button></section></div>';
    target.querySelector('button').onclick=()=>location.reload();
    return;
  }
  const $=id=>document.getElementById(id),D=LifeData,L=Life,R=Rules,icon=World.icon;
  const root=$('app'),world=$('world'),tools=$('tools'),modal=$('modal');
  const params=new URLSearchParams(location.search),demo=$('demo');
  let mode='normal';
  const key='life-journey-v10',esc=v=>String(v).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const fmt=L.money,who=()=>L.player(s);
  let jobPage=0,shortDays=load('life-fast-days')!==false,rememberFocus=null;
  let fireworksAt=null;
  let observing=false,rapid=false,movie=null,finale=false;

  const ceremony=()=>s?.card?.test?.kind==='honor'||!!s?.card?.honor;
  const automatic=()=>s&&!movie&&!finale&&s.phase!=='results'&&(ceremony()?observing:who().cpu);
  function startDemo(size=6,instant=false){
    observing=true;rapid=true;page='play';cpuFast=true;
    s=L.create(members.slice(0,size).map((m,i)=>({name:D.names[i],cpu:true})),params.get('start')==='20','share',Object.hasOwn(R.modes,params.get('mode'))?params.get('mode'):mode);
    if(instant)L.simulate(s);
    render();
  }
  function load(k=key){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
  function save(k=key,value=s){if(observing&&k===key)return;try{

    localStorage.setItem(k,JSON.stringify(value))}catch{notify('このブラウザでは保存できません')}}

  let noticeTimer;
  function notify(text){$('notice').textContent=text;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').textContent='',3200)}
  let count=2,adult=false,control='personal',s=null,page='title',overlay='',sound=true,fast=false,cpuFast=true;
  let anim=null,elapsed=0,lastTime=0,stamp=0,lock=0,burst=0,ac,beat=0,padCount=0,cal=null;
  const members=D.names.slice(0,6).map((name,i)=>({name,cpu:i>0,gender:i%2}));
  const btn=(id,label,cls='',attrs='')=>'<button data-do="'+id+'" class="'+cls+'" '+attrs+'>'+label+'</button>';
  const ico=(id,k,title)=>btn(id,icon(k),'circle','aria-label="'+title+'" title="'+title+'"');
  const portrait=(id,age=22,gender=s?.players[id]?.gender??members[id]?.gender??0)=>'<span class="portrait" style="--p:'+D.colors[id]+'"><canvas width="140" height="140" data-person="'+id+'" data-age="'+age+'" data-gender="'+gender+'"></canvas></span>';
  const avatarize=()=>document.querySelectorAll('[data-person]').forEach(c=>Art.avatar(c,+c.dataset.person,+c.dataset.age,+c.dataset.gender));
  const line=(a,b)=>'<div class="line"><span>'+a+'</span><b>'+b+'</b></div>';
  const primary=(id,text)=>btn(id,text,'primary','data-first');
  const wrap=(text,cls='')=>'<div class="panel '+cls+'">'+text+'</div>';
  const tags=()=>'<div class="padinfo">'+icon('pad')+'<span data-pad></span></div>';
  function padText(){document.querySelectorAll('[data-pad]').forEach(e=>e.textContent=padCount?'接続中 '+padCount+'台':'コントローラー未接続')}
  function tone(f=480,d=.12,type='sine',vol=.055,after=0){
    if(!sound||!ac)return;
    const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+after;
    o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.009);
    g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d+.02);
  }
  function unlock(){try{ac??=new AudioContext();if(ac.state==='suspended')ac.resume()}catch{}}
  function chord(notes,dt=.085){notes.forEach((v,i)=>tone(v,.31,'triangle',.08,i*dt))}
  function celebrate(){burst=1;chord([523,659,784,1047,1319])}
  function toolbar(){
    demo.hidden=!!movie||finale||!observing||!!overlay||s?.phase==='results';
    if(!demo.hidden)demo.firstElementChild.textContent=rapid?'通常観戦':'高速観戦';
    const signature=[!!s,s?.phase==='results',fast,sound,shortDays].join('/');
    tools.hidden=!!movie||finale||!!overlay||s?.phase==='results';
    if(tools.dataset.signature===signature)return;
    tools.dataset.signature=signature;
    tools.innerHTML=(s?btn('race',icon('trophy')+'表彰','small')+btn('speed',icon('fast')+(fast?'2倍':'等速'),'small'):ico('help','book','遊び方')+ico('pads','pad','Joy-Con 設定'))+
      btn('sound',icon('volume')+(sound?'':'<i>×</i>'),'circle','aria-label="音 '+(sound?'ON':'OFF')+'"')+
      (s?ico('pause','pause','ポーズ'):'');
  }
  function title(){
    const prev=load(),can=prev?.version===10;
    root.innerHTML='<div class="titleScreen"><div class="titleBlock">'+
      '<div class="logo" aria-label="LIFE 人生の選択"><div class="sunburst"></div><div class="logoLetters" aria-hidden="true">'+
      [...'LIFE'].map((x,i)=>'<span style="--i:'+i+'">'+x+'</span>').join('')+'</div><h1><i>★</i> 人生の選択 <i>★</i></h1></div>'+
      '<div class="titleMenu">'+(can&&prev.phase!=='results'?primary('resume',icon('flag')+'つづきから'):primary('setup',icon('play')+'はじめから'))+
      (can?(prev.phase==='results'?btn('resume',icon('trophy')+'前回の結果','white'):btn('setup',icon('play')+'はじめから','white')):'')+'<div class="subMenu">'+btn('help',icon('book')+'遊び方','white')+'</div></div></div>'+
      '<div class="caption">'+(!can&&load('life-journey-v6')?'旧版の記録は保管中。進路と購入履歴の形式が変わったため「はじめから」を選んでください。':icon('pad')+' 1〜6人　・　CPU対戦対応　Ver.10')+'</div><canvas id="titleFriends" width="980" height="440"></canvas></div>';
  }
  function setup(){
    const seg=(id,label,on)=>btn(id,label,on?'sel':'');
    root.innerHTML='<div class="veil">'+wrap(
      '<h2>'+icon('flag')+' 旅のしたく</h2>'+
      '<div class="setupLine"><b>スタート</b><div class="segments">'+seg('child','0歳から',!adult)+seg('adult','20歳から',adult)+'</div></div>'+
      '<div class="setupLine"><b>プレイ時間</b><div class="segments">'+Object.entries(R.modes).map(([k,m])=>seg('mode-'+k,m.name,k===mode)).join('')+'</div></div>'+
      '<p class="hint"><b>'+count+'人で約'+R.estimate(mode,count,adult)+'</b>　1人あたり約'+Math.round(R.modes[mode].turns*(adult?.8:1))+'手 ／ 最後に総資産が一番多い人の勝ち！</p>'+
      '<div class="setupLine"><b>参加人数</b><div class="segments numbers">'+[1,2,3,4,5,6].map(n=>seg('num'+n,n,count===n)).join('')+'</div></div>'+
      '<div class="members">'+members.slice(0,count).map(({name,cpu,gender},i)=>
        '<div class="member" style="--p:'+D.colors[i]+'">'+portrait(i)+'<small>P'+(i+1)+'</small><input aria-label="P'+(i+1)+'の名前" data-name="'+i+'" maxlength="12" value="'+esc(name)+'">'+btn('sex'+i,D.genders[gender]+' ↻','sex','aria-label="P'+(i+1)+'の性別　'+D.genders[gender]+'"')+btn('cpu'+i,cpu?'CPU':'ひと',cpu?'bot':'human',i?'':'disabled')+'</div>').join('')+'</div>'+
      '<div class="setupLine"><b>Joy-Con</b><div class="segments">'+seg('personal','各自で持つ',control==='personal')+seg('share','回し使い',control==='share')+'</div></div>'+
      '<div class="setupLine foot">'+btn('pads',tags(),'padhint')+btn('cpufast','CPU短縮 '+(cpuFast?'ON':'OFF'),'small')+'</div>'+
      '<div class="row">'+btn('back',icon('back')+'戻る','white')+primary('start','このメンバーで出発！')+'</div>','settings')+'</div>';
  }
  function status(p){
    const part=D.partners[p.partner];
    return '<div class="hud" style="--p:'+D.colors[p.id]+'">'+
      '<div class="identity">'+portrait(p.id,p.age)+'<div><small>P'+(p.id+1)+(p.cpu?' ・ CPU':'')+' ・ '+D.genders[p.gender]+'　'+p.age+'歳</small><b>'+esc(p.name)+'</b></div></div>'+
      '<div class="job">'+icon('case')+L.title(p)+'</div><strong class="money">'+icon('coin')+fmt(p.cash)+'</strong>'+
      '<div class="stats">'+p.skill.map((v,k)=>'<span>'+D.stats[k]+' '+Deck.grade(v)+'</span>').join('')+'</div>'+
      '<div class="stats sub"><span>♡ '+(part?part[0]+'・'+L.family(p):p.age<20?'成長中':'未交際')+'</span></div>'+
      btn('details',icon('book')+'記録・交友　収集 '+p.items.length+'枚','detailBtn')+'<div class="nextLife">'+icon('flag')+esc(Chapters.direction(p))+'</div>'+'</div>';
  }
  let tickerTimer;
  function displayNotice(p,notice){
    const bar=$('news');
    clearTimeout(tickerTimer);
    bar.hidden=false;bar.style.setProperty('--p',D.colors[p.id]);
    bar.innerHTML='<span>'+icon(notice.icon)+'</span><b>'+esc(p.name)+'（'+p.age+'歳）　'+esc(notice.label)+'</b>';
    bar.getAnimations?.().forEach(anim=>anim.cancel());
    bar.animate?.([{opacity:0,transform:'translate(-50%,-15px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:160});
    tickerTimer=setTimeout(()=>{bar.hidden=true},observing&&rapid?850:2050);
  }
  function mapInfo(p){
    const loc=p.route==='summit'?'星降り岬':D.regions[Math.floor(p.pos/24)][0],label=p.route==='summit'?'挑戦 '+(p.attempts||0)+' / 3　獲得 '+fmt(p.award):L.roadTitle(p);
    return '<div class="location">'+icon('map')+'<div>'+esc(loc)+' <small>'+R.modes[s.mode].name+' ・ '+Math.floor(p.pos/L.GOAL*100)+'%</small>'+(label?'<b>'+label+'</b>':'')+'</div>'+
      '<div class="progress"><div style="width:'+(p.pos/L.GOAL*100)+'%"></div></div></div>';
  }
  function standings(){
    return '<div class="standings">'+s.players.map(p=>btn('inspect'+p.id,
      portrait(p.id,p.age)+'<div><b>'+esc(p.name)+'</b><small>P'+(p.id+1)+'　'+(p.done?'ゴール':p.age+'歳')+'</small></div>',
      p===who()?'current':'','style="--p:'+D.colors[p.id]+'" aria-label="'+esc(p.name)+'の記録"')).join('')+'</div>';
  }
  function actionBtn(id,label){
    return automatic()?'<div class="cpuBar">'+icon('fast')+(observing?' CPU観戦中':' CPUの手番')+'</div>':primary(id,label);
  }
  function cardView(id,n=1){
    const it=D.items[id],col=['#1384aa','#d65c77','#5660c5','#db8430','#0c9c81','#a65e29','#a75baa','#148e74'][Math.floor(id/4)%8];
    return '<div class="pictureCard '+(it.value>=340?'foil':'')+'" style="--card:'+col+'"><small>No. '+String(id+1).padStart(2,'0')+'</small><canvas class="token" width="156" height="116" data-token="'+it.id+'"></canvas>'+'<b>'+it.name+'</b><small>'+'評価 '+fmt(it.value)+' / 枚</small>'+(n?'<em>×'+n+'</em>':'')+'</div>';
  }
  function awardMeasure(record){
    const id=record.id;
    if([5,6,7].includes(id))return D.stats[id-5]+' '+Chapters.grade(record.score);
    return id===3?D.homes[record.score][0]:['','','','','','知力 ','体力 ','魅力 ','',''][id]+record.score+L.awards[id].unit;
  }

  const Deck=makeDeck({icon,btn,esc,portrait,fmt,cardView});
  function tokens(){document.querySelectorAll('[data-token]').forEach(c=>Art.token(c,+c.dataset.token))}
  function paySlip(pay){
    const {lines,lead,change}=pay;
    return '<section class="paySlip"><header>'+icon('coin')+' 収入の明細 <small>'+(lead||'所持金に反映済み')+'</small></header><div class="payRows">'+
      lines.map(([k,v])=>'<div><span>'+esc(k)+'</span><b class="'+(v<0?'minus':'')+'">'+L.signed(v)+'</b></div>').join('')+
      '</div><footer>今回の手取り <b>'+L.signed(change)+'</b></footer></section>';
  }
  function quizView(c){
    const mark=c.quiz?'？':c.positive?'○':'×';
    return '<div class="quizBoard"><span>'+mark+'</span><strong>'+esc(c.quiz?c.text:c.heading)+'</strong></div>';
  }
  function tipView(key){
    const [name,info]=R.tips[key];
    return '<aside class="hintPop">'+icon('book')+'<div><strong>'+name+'</strong><br>'+info+'</div></aside>';
  }
  function chapterView(c){
    const index=R.chapters.findIndex(e=>e[0]===c.chapter);
    return '<section class="chapterFilm era'+index+'"><canvas id="scene" width="1680" height="672"></canvas><div class="petals">'+
      Array.from({length:26},(_,i)=>'<i style="left:'+(i*39%101)+'%;animation-delay:-'+(i*1.3%7)+'s;animation-duration:'+(4+i%6)+'s"></i>').join('')+
      '</div><header><small>✦　'+(c.chapter?'第 '+(index+2)+' 章　・　'+c.chapter+' 歳':'最 終 章')+'　✦</small><h1>'+esc(c.heading)+'</h1></header>'+
      '<footer><p>'+esc(c.text)+'</p>'+actionBtn('continue',c.chapter?'進む　›':'表彰式へ　›')+'</footer></section>';
  }
  function transferView(t,p){
    return '<section class="giftBox"><h3>'+icon('heart')+' みんなからのお祝い</h3><div>'+t.payments.map(({id,amount},i)=>{
      const q=s.players[id];return '<span style="--n:'+i+'">'+portrait(id,q.age)+esc(q.name)+'<b class="loss">−'+fmt(amount)+'</b><i>'+icon('coin')+'</i></span>';
    }).join('')+'</div><strong>'+portrait(p.id,p.age)+esc(p.name)+'<b class="gain">＋'+fmt(t.amount)+'</b></strong></section>';
  }
  function friendBadge(p,id){
    const [name,, ,face,gender]=D.partners[id],f=L.contact(p,id);
    return '<div class="friendBadge">'+portrait(face,p.age,gender)+'<div><b>'+name+'</b>　'+L.relation(p,id)+'　♥ '+f.affinity+Deck.meter(f)+'</div></div>';
  }
  function contacts(p){
    return '<div class="contactList">'+(p.friends.map(f=>'<div>'+friendBadge(p,f.id)+'<small>'+f.age+'歳で出会う ・ '+f.dates+'回デート</small></div>').join('')||'<p>小学校から、出会った友人がここに並びます。</p>')+'</div>';
  }
  function possessions(p){
    return '<div class="myAssets">'+[[p.home,'h',D.homes],[p.car,'c',Journey.cars]].map(([k,id,data])=>k?'<span><canvas width="156" height="148" data-property="'+id+k+'"></canvas>'+data[k][0]+'</span>':'').join('')+'</div>';
  }
  function actionCard(id,p,mini=false){
    const [name,k,desc,cond,color,token]=R.cards[id],why=L.cardReason(p,id);
    const art=id==='house'||id==='car'?'<canvas width="156" height="148" data-property="'+(id==='house'?'h':'c')+'2"></canvas>':
      id==='career'?'<canvas width="130" height="130" data-job="0"></canvas>':'<canvas width="156" height="116" data-token="'+token+'"></canvas>';
    const front='<div class="ticket" style="--ink:'+color+'"><header>'+icon(k)+'<b>'+name+'</b></header>'+art+'<em>'+(id==='social'?'何度でも':'× '+p.hand[id])+'</em><strong>'+desc+'</strong><small>'+cond+'</small></div>';
    if(mini)return front;
    return btn('use-'+id,front+'<span>'+(why||'使う　›')+'</span>','useCard',(why?'disabled ':'')+'aria-label="'+name+'　'+desc+'　'+(why||'使う')+'"');
  }
  function handView(id){
    const p=who(),own=Object.keys(R.cards).filter(k=>p.hand[k]>0);
    const tabs=[['hand','使用カード'],['album','収集カード '+p.items.length+'枚'],['friends','交友 '+p.friends.length+'人']];
    const bar='<div class="segments">'+tabs.map(([key,title])=>btn(key,title,id===key?'sel':'',id===key?'data-first':'')).join('')+'</div>';
    const list=D.items.filter(it=>p.items.includes(it.id)).map(it=>btn('orig'+p.id+'-'+it.id,cardView(it.id,p.items.filter(x=>x===it.id).length),'plate')).join('');
    const content=id==='hand'?'<p>'+(p.used?'使用済み。次の自分の番で、また1枚使えます。':'移動前に1枚まで。確定する前なら戻れます。')+'</p><div class="cardRack">'+(own.map(k=>actionCard(k,p)).join('')||'<p>手札は空です。紫のカードマスを目指そう！</p>')+'</div>':
      id==='album'?'<p>合計 '+fmt(L.collection(p))+'　ダブりもすべて決算に加算</p><div class="album">'+(list||'<p>まだ収集カードはありません。</p>')+'</div>'+(s.players.length>1&&p.traded!==p.turns?btn('swap','ダブりを交換する','white tradeBtn'):''):
      '<p>好感度は100まで。交友関係カードから誘えます。</p>'+contacts(p);
    return setModal(id,'<h2>'+portrait(p.id,p.age)+esc(p.name)+'のカード <small>'+fmt(p.cash)+'</small></h2>'+bar+'<div class="handScroll">'+content+'</div>'+closeBtn(),'handPanel');
  }
  function game(){
    if(s.card?.chapter!=null){
      root.dataset.mode='story';root.innerHTML=chapterView(s.card);return;
    }

    const p=who(),c=s.card,ready=s.phase==='ready',walking=s.phase==='walking',rolling=s.phase==='rolling';
    const spin=rolling||s.phase==='spin',move=rolling?s.moving:ready;
    const map=ready||walking||c?.grid==='roads',auto=automatic();
    root.dataset.mode=map?'map':spin?'wheel':'story';
    let html=ceremony()?'':map?status(p)+mapInfo(p)+standings():Deck.top(p);
    if(ready){
      const path=L.trail(p,10),ahead=L.trail(p,L.INTERVAL),dist=ahead.length,next=ahead.at(-1);
      const target=next===L.GOAL?'ゴール':p.route==='summit'?'逆転の挑戦':next===420?'記念盾':next===408?'最後の分岐':L.forks.includes(next)?'寄り道の分岐':'収入マス';
      const controls=matchMedia('(pointer:coarse)').matches?'タップで決定':padCount?'パッド '+(assigned()+1)+' で決定':'Enter / Space で決定';
      html+='<div class="mapTools">'+btn('island',icon('map')+' 島全体','white atlasButton','aria-label="島全体のマップ" title="島全体のマップ（M）"')+btn('zoom','⤢','circle','aria-label="周囲を広く見る・元に戻す" title="周囲を広く見る・元に戻す"')+btn('turn','↻','circle','aria-label="視点を回す"')+ico('guide','list','進行方向とマス一覧')+'</div>'+
        '<div class="routeDock" style="--p:'+D.colors[p.id]+'"><div class="forecastBox"><div class="routeLead"><b>'+s.year+'巡目　'+esc(p.name)+'の番</b><span>'+target+'まで <strong>'+dist+'</strong> マス</span></div>'+
        '<div class="trackForecast">'+path.map((pos,i)=>{const t=L.tileFor(p,pos),[title,k,col]=D.types[t]||['ゴール','flag','#e3535b'];return '<span '+tileMark(t,pos)+' style="--tile:'+col+'"><i>'+icon(k)+'</i><b>'+(i+1)+'</b><small>'+(t==='gift'?'記念品':title)+'</small></span>'}).join('')+'</div></div>'+
        '<div class="turnAction">'+(auto?'<div class="cpuBar">'+icon('fast')+' CPUの手番</div>':p.route==='summit'?primary('roll',icon('flag')+(p.attempts===3?'ゴールへ':'次の挑戦へ')):
          btn('hand',icon('cards')+'<span>カードを見る<small>'+(p.used?'この手番は使用済み':'使えるカード '+Object.keys(R.cards).filter(id=>!L.cardReason(p,id)).length+'種類')+'</small></span>','handBtn')+
          primary('roll','<canvas id="miniWheel" width="168" height="168"></canvas><span>ルーレットを回す<small>'+controls+'</small></span>'))+'</div></div>';
      if(!auto&&!p.tutorials.includes('basic')){
        html+=tipView('basic');p.tutorials.push('basic');save();
      }
    }else if(walking){
      html+='<div class="walkBar">'+esc(p.name)+'　あと <span id="steps">'+L.trail(p,s.last).length+'</span> マス</div>';
    }else if(spin){
      const head=move?'どこまで進める？':c.heading,k=c?.test?.kind,isAward=k==='honor';
      const target=c?.test?.target;
      const legend=isAward?'<div class="prizeList">'+L.awards.map(a=>'<span class="'+(c.test.eligible.includes(a.id+1)?'':'spent')+'"><b>'+(a.id+1)+'</b>'+a.name+'</span>').join('')+'</div>':'';
      const label=move?'移動':({salary:'変動給',exam:'入試',hire:'採用',gift:'お祝い',date:'お誘い',confess:'告白',marry:'結婚',treasure:'収集カード',contest:'大会',summit:'逆転',honor:'表彰'})[k]||'挑戦';
      html+='<div class="playLayer spinLayer storyScreen '+(isAward?'raffle':k==='summit'?'summit':'')+'"><div class="theater"><div class="wheelArea"><canvas width="850" height="850" id="wheel"></canvas><b hidden id="drawn"></b></div>'+legend+'</div>'+
        '<div class="dialogue spinPanel"><div class="spinWords"><h2><span class="storyLabel">'+label+'</span>'+esc(head)+'</h2><p>'+(move?'出た数だけ進みます。収入や分岐では必ず止まります。':esc(c.text))+'</p>'+
        (target?'<div class="probability">'+Array.from({length:10},(_,i)=>'<b class="'+(i+1<=target?'hit':'')+'">'+(i+1)+'</b>').join('')+'<strong>'+(k==='contest'?'優勝 ':'成功 ')+target*10+'%</strong>'+(c.odds?'<small>'+esc(c.odds)+'</small>':'')+'</div>':'')+'</div>'+
        '<div class="response">'+actionBtn(rolling?'stop':'roll',rolling?'ストップ！':icon('play')+'回す')+'</div></div></div>';
    }else if(c){
      const report=s.phase==='report',grid=c.grid||'',long=['jobs','dates'].includes(grid),fork=grid==='roads',jobs=grid==='jobs';
      const [label,mark,tint]=Deck.signature(p,c);
      const opts=c.options.map((o,i)=>({o,i}));
      let visible=opts,controls='';
      if(jobs){
        const list=opts.filter(({o})=>o.e.job!==p.job).sort((a,b)=>Number(!!a.o.disabled)-Number(!!b.o.disabled)||a.i-b.i);
        const pages=Math.ceil(list.length/6);
        jobPage=Math.max(0,Math.min(pages-1,jobPage));
        visible=list.slice(jobPage*6,jobPage*6+6);
        controls=(s.pending&&!auto?btn('reselect',icon('back')+' 戻る','white'):'')+btn('prevPage','‹　前へ','white')+'<strong>'+(jobPage+1)+' / '+pages+'</strong>'+btn('nextPage','次へ　›','white',visible.every(x=>x.o.disabled)?'data-first':'');
      }else if(s.pending&&!auto)controls=btn('reselect',icon('back')+' 選び直す','white');
      const first=visible.find(x=>!x.o.disabled)?.i;
      const options=visible.map(({o,i},n)=>Deck.option(o,i,p,c,auto,first,n)).join('');
      const gained=c.item!=null;
      const art=c.transfer?transferView(c.transfer,p):c.payroll?paySlip(c.payroll):c.quiz||c.explanation?quizView(c):'<div class="still '+(gained?'withReward':'')+'"><canvas id="scene" width="1190" height="476"></canvas></div>';
      const scene=c.honor?Theater.stage(s,portrait,esc,fmt):long?'<div class="choices '+grid+(c.shop?' shopGrid':'')+'">'+options+'</div>':fork?'':art;
      const addition=(c.feature?'<div class="milestone">'+icon('star')+esc(c.feature)+'</div>':'')+(c.friend!=null?friendBadge(p,c.friend):'')+(c.got?'<div class="cardReveal">'+actionCard(c.got,p,true)+'</div>':'')+(gained?'<div class="cardReveal"><small>カード獲得</small>'+cardView(c.item,p.items.filter(id=>id===c.item).length)+'</div>':'');
      const heading=c.explanation?'答え合わせ':c.honor?'第'+s.honors.length+'賞　'+c.heading:c.heading;
      const note=c.quiz?'時間制限なし。正解で知力＋2、＋'+fmt(p.age<20?8:80)+'。不正解でも変化なし。':c.honor?c.text+'　'+awardMeasure(c.honor)+' ／ '+(c.honor.winners.length>1?'1人あたり '+fmt(c.honor.share):'賞金 1億円'):Deck.prose(p,c);
      const next=c.honor?(s.honors.length===4?'最終順位へ':'次の賞へ'):p.done||s.queue.length?'つづける':s.players.filter(q=>!q.done).length===1?'次の年へ':'次の手番へ';
      const quick=c.brief&&shortDays&&!auto;
      const prompt=report?Deck.receipt(c)+actionBtn('continue',next+'　›'):long?'<div class="catalogNav">'+(controls||'<span>上の一覧から選ぼう</span>')+'</div>':'<div class="choices '+grid+(c.shop?' shopGrid':'')+'">'+options+'</div>';
      const breadcrumb=report?(c.cause||c.next||''):'';
      const tag=jobs?'<div class="careerSkills">'+D.stats.map((x,i)=>'<span>'+x+' '+Deck.grade(p.skill[i])+'</span>').join('')+'</div>':'';
      const back=!long&&s.pending&&!auto?btn('reselect',icon('back')+' 選び直す','editPick'):'';
      html+='<div class="playLayer storyScreen '+(fork?'roadChoice':long?'catalog':c.honor?'ceremony':'')+(report?' aftermath':'')+(quick?' quickDay':'')+'" style="--accent:'+tint+'">'+
        '<div class="theater">'+scene+addition+'</div><div class="dialogue"><div class="storyHead"><span class="storyLabel">'+icon(mark)+label+'</span><h2>'+esc(heading)+'</h2>'+tag+back+'</div>'+
        '<p>'+Deck.color(note)+(breadcrumb?'<span class="callbackText">'+esc(breadcrumb)+'</span>':'')+'</p><div class="response">'+prompt+'</div>'+(quick?'<i class="briefClock" id="briefClock"></i>':'')+'</div></div>';
    }
    if(c?.tip&&!auto)html+=tipView(c.tip);
    root.innerHTML=html;
    if($('miniWheel'))Art.wheel($('miniWheel'),.16,0,0);
    previewArt(root);
  }
  function previewArt(root){
    const p=s&&who();
    root.querySelectorAll('[data-property]').forEach(el=>{
      const k=el.dataset.property,i=+k.slice(1);
      Art.property(el,k[0]==='h'?i:null,k[0]==='c'?i:null,D.colors[p.id]);
    });
    root.querySelectorAll('[data-job]').forEach(el=>Art.jobBadge(el,p,+el.dataset.job));
  }
  function tileMark(t,pos){
    const stop=L.mandatory(t);
    return 'class="'+(stop?'isStop ':'')+(['cash','pay'].includes(t)?'isCoin ':'')+(['all','show','find','work','market','learn','home','gift'].includes(t)?'isSquare':'')+'" title="'+pos+'マス目・'+(D.types[t]?.[0]||'ゴール')+(stop?'（必ず止まる）':'')+'"';
  }
  function tileIcon(pos,age,num){
    const t=L.tileFor(who(),pos,age),[name,k,col]=D.types[t]||['ゴール','flag','#fb5558'];
    return '<span '+tileMark(t,pos)+' style="--tile:'+col+'">'+icon(k)+'<small>'+num+'</small></span>';
  }
  function results(){
    const list=L.ranking(s);
    root.innerHTML='<div class="veil">'+wrap('<h2>'+icon('trophy')+' 人生の最終決算</h2>'+
      '<p>総資産に4賞の賞金を加算しました。名前を選ぶと内訳と思い出が見られます。</p>'+
      '<div class="honorGrid">'+s.honors.map(h=>'<div>'+icon(L.awards[h.id].icon)+'<b>'+L.awards[h.id].name+'</b><small>'+esc(h.winners.map(i=>s.players[i].name).join('・'))+'　'+awardMeasure(h)+'</small><strong>'+(h.winners.length>1?'各 ':'')+fmt(h.share)+'</strong></div>').join('')+'</div>'+
      '<div class="ranking">'+list.map(p=>btn('inspect'+p.id,'<em>'+(1+list.findIndex(q=>L.total(p)===L.total(q)))+'位</em>'+portrait(p.id,p.age)+
      '<div><b>'+esc(p.name)+'</b><small>'+p.age+'歳　収集'+p.items.length+'枚</small></div><div class="amount"><small>資産 '+fmt(L.base(p))+' ＋ 賞金 '+fmt(p.prize/60)+'</small><strong>'+fmt(L.total(p))+'</strong></div>','rank')).join('')+
      '</div><div class="row">'+btn('replays','人生を振り返る','white')+primary('back','タイトルに戻る')+'</div>','ending')+'</div>';
  }
  function render(same=false){
    if(!same){elapsed=0;lock=performance.now()+130;jobPage=0}
    anim=null;
    if(movie)root.innerHTML=Theater.filmView(movie.p,esc);
    else if(finale)root.innerHTML=Theater.ranking(s,esc,portrait,fmt);
    else if(page==='title')title();else if(page==='setup')setup();else if(s.phase==='results')results();else game();
    toolbar();padText();avatarize();tokens();
    if(movie||finale){$('news').hidden=true;selectFirst();return}
    if(s?.phase==='rolling')anim={type:'wheel',angle:0,ticks:0,stopAt:0,done:false};
    if(s?.phase==='walking'){
      const p=who(),path=[p.pos,...L.trail(p,s.last)];
      anim={type:'walk',from:p.pos,to:p.pos,hop:0,path,delta:path.length-1};
    }
    if(!s||s.phase==='results'||ceremony()||s.card?.chapter!=null||s.card?.tip||s.phase==='ready'&&root.querySelector('.hintPop'))$('news').hidden=true;
    else if(!same){
      if(s.card?.notice)displayNotice(who(),s.card.notice);
      else if(s.phase==='ready'&&!who().turns&&who().age===0)displayNotice(who(),{icon:'star',label:'海辺の町で誕生！'});
    }
    if(!same&&s?.phase==='report'&&s.card?.scene==='show'&&s.card?.positive&&s.card.capeResult&&!s.card.honor)fireworksAt=performance.now();
    if(!same&&s?.phase==='report'&&s.card.positive&&(!who().cpu||ceremony()||s.card.chapter!=null||s.card.transfer)){
      if(s.card.chapter!=null){chord([392,494,587,784,988,1175],.145);burst=1}
      else if(s.card.feature||s.card.transfer){celebrate();fireworksAt=performance.now();chord([523,659,784,988,1047,1319],.155)}
      else if(s.card.honor){chord([147,165,147,165,196,196,220,247],.1);tone(1047,.58,'triangle',.08,.97);burst=1}
      else if(s.card.upgrades&&!['wedding','sunset'].includes(s.card.scene))chord([523,659,784,1047],.085);
      else if(s.card.scene==='sunset')chord([784,659,587,523],.28);
      else if(s.card.scene==='wedding'){celebrate();chord([659,784,880,784,1047,988,1047],.24)}
      else if(['baby','treasure','show'].includes(s.card.scene))celebrate();
      else chord([659,880]);
    }
    if(!same&&s?.phase==='results')celebrate();
    if(!overlay&&!automatic())selectFirst();
  }
  const mappings=load('life-pads')||{};
  function pads(){try{return Array.from(navigator.getGamepads?.()||[]).filter(Boolean)}catch{return []}}
  const assigned=()=>LifePads.assignment(s,padCount);
  function setModal(id,html,cls=''){
    if(!overlay)rememberFocus=document.activeElement;
    overlay=id;modal.hidden=false;tools.hidden=true;demo.hidden=true;root.inert=true;
    modal.innerHTML=wrap(html,'dialog '+cls);previewArt(modal);avatarize();tokens();padText();selectFirst();lock=performance.now()+130;
  }
  function close(){
    overlay='';modal.hidden=true;modal.innerHTML='';toolbar();root.inert=false;cal=null;if(rememberFocus?.isConnected&&rememberFocus.matches('button:enabled'))focusButton(rememberFocus,!!padCount);else selectFirst();rememberFocus=null;lock=performance.now()+120;
  }
  const closeBtn=()=>btn('close','閉じる','primary');
  function open(id){
    if(['hand','album','friends'].includes(id))return handView(id);
    if(id==='race')return setModal(id,'<h2>'+icon('trophy')+' 今の表彰候補</h2><p>最後にこの中から4賞を抽選。各賞1億円、同率なら山分けだよ。</p>'+Deck.board(s)+closeBtn(),'profile');

    if(id==='replays')return setModal(id,'<h2>人生を振り返る</h2>'+s.players.map(p=>btn('replay'+p.id,portrait(p.id,p.age)+esc(p.name)+'　'+Theater.title(p),'white')).join('')+closeBtn(),'stack');
    if(id==='pause')return setModal(id,'<h2>ひとやすみ</h2><p>'+(observing?'観戦中は通常のセーブを変更しません。':'進行はこのブラウザに自動保存されます。')+'</p>'+
      primary('close','ゲームに戻る')+btn('help','遊び方','white')+btn('journal','最近の出来事','white')+btn('shortDays',shortDays?'日常シーン　自動送り':'日常シーン　手動送り','white')+btn('pads','Joy-Con 設定','white')+btn('cpufast','CPUの演出短縮　'+(cpuFast?'ON':'OFF'),'white')+
      btn('quit',observing?'観戦を終わる':'保存してタイトルへ','white'),'stack');
    if(id==='journal'){
      const p=who();
      return setModal(id,'<h2>'+esc(p.name)+'の歩み</h2><div class="journal">'+p.history.slice().reverse().map(e=>'<p>'+esc(e)+'</p>').join('')+'</div>'+primary('pause','戻る'),'profile');
    }
    if(id==='replace')return setModal(id,'<h2>新しい人生を始めますか？</h2><p>保存中のゲームに上書きします。</p><div class="row">'+btn('close','やめる','white')+primary('new','出発する')+'</div>');
    if(id==='help')return setModal(id,'<h2>遊び方</h2><div class="help">'+
      Object.values(R.tips).map(([k,v])=>'<h3>'+k+'</h3><p>'+v+'</p>').join('')+
      '<h3>ルーレットと能力</h3><p>能力は E・D・C・B・A・S の6段階。入試や採用、大会、恋愛は緑の数字で成功。70％なら1〜7です。就活で不採用ならフリーター、転職時は現職を続けます。</p>'+
      '<h3>島の歩き方</h3><div class="typeList">'+Object.values(D.types).map(([name,k,col])=>'<span style="--tone:'+col+'">'+icon(k)+name+'</span>').join('')+'</div><p>大きなSTOPでは必ず停止。青い金貨が収入日、小さな金貨は臨時収入。寄り道は少し先で合流します。短時間モードは1手で数年進みます。</p>'+
      '<h3>給料と家族</h3><p>会社員・公務員・医師・コーチは固定給。ほかは出目×単価。サッカー選手は35歳でコーチになります。勤続年数で昇進し、転職すると最初から。交友関係は異性の友人への告白から交際、好感度60以上でプロポーズへ。子どもは6歳で教育費120万円、25歳から給与が全額入ります。</p>'+
      '<h3>カードと決算</h3><p>使用カードに資産価値はありません。収集カードはダブりも数え、1手に1回ダブり同士を交換できます。星降り岬を選ぶとカードと最後の収入を失い、残り4年に。3回の挑戦で毎回1〜5なら1億円、6〜10なら0円です。</p>'+
      '<p>10賞から4賞を抽選。1賞1億円で同率なら全員が0でも山分け。現金（マイナスなら負債）＋家＋車＋収集カード＋賞金で競います。</p>'+
      '<h3>操作</h3><p>矢印で移動、Enter・スペースで決定、Escで戻るかポーズ。Cでカード、Rで記録、Tで表彰、Mで地図。番号キーで選択、職業一覧はPageUp・PageDownで切り替え。「ひとやすみ」で日常の自動送りとCPU短縮を変更できます。</p></div>'+closeBtn());
    if(id==='pads'){
      const all=pads();
      return setModal(id,'<h2>'+icon('pad')+' Joy-Con 設定</h2><p>左右を別々にPCのBluetoothに接続し、この画面で各Joy-Conのボタンを押してください。横向きに持ち、1台ずつ操作を登録します。</p>'+
        (all.length?all.map((g,i)=>btn('bind'+i,'<b>'+(i+1)+'　'+esc(g.id.slice(0,32))+'</b><small>'+(mappings[LifePads.key(all,i)]?'登録済み ・ 再設定':'操作を登録する')+'</small>','padRow')).join(''):
        '<p class="empty">まだブラウザが認識していません。<br>接続後に「再確認」を押してください。</p>')+
        '<p>各自で持つ場合は人間だけを番号順に割り当てます。台数が足りない場合は順に回し使い。未登録のパッドは十字キーか左スティックと下・右ボタンで操作できます。</p>'+
        '<div class="row">'+btn('pads','再確認','white')+closeBtn()+'</div>');
    }
    if(id==='island'){
      const p=who(),path=L.trail(p,L.INTERVAL),end=path.at(-1);
      const target=end===L.GOAL?'ゴール':p.route==='summit'?'逆転の挑戦':end===420?'思い出の港':end===408?'最後の分岐':L.forks.includes(end)?'収入と寄り道の分岐':'収入マス';
      const where=p.route==='summit'?'星降り岬':D.regions[Math.floor(p.pos/24)][0];
      setModal(id,'<div class="atlasHeading">'+icon('map')+'<b>島全体のマップ</b><span>P'+(p.id+1)+'　'+where+'　'+p.pos+' / 434</span></div>'+
        '<canvas id="atlas" width="1600" height="980" aria-label="島のコース全体。紺色はこれまでの道、赤い丸は必ず止まるマス"></canvas>'+
        '<div class="atlasKey"><span>歩んだ道</span><span>みんなの道</span><span>恋愛・家族</span><span>寄り道</span><span>逆転</span><span>必ず止まる</span></div>'+
        '<div class="atlasFoot"><strong>'+target+'まで あと '+path.length+' マス</strong>'+closeBtn()+'</div>','atlasPanel');
      World.atlas($('atlas'),s);return;
    }
    if(id==='guide'){
      const p=who();
      return setModal(id,'<h2>進む方向のマス</h2><p>地点 '+p.pos+' からの道順。赤いふちの大きなマスでは必ず止まります。</p><div class="legend">'+
        L.trail(p,20,false).map(k=>{return '<div>'+tileIcon(k,L.ageAt(p,k),k)+(D.types[L.tileFor(p,k)]?.[0]||'ゴール')+'</div>'}).join('')+'</div>'+
        '<p>小さな金貨は止まったときだけ臨時収入。大きな金貨は必ず止まる収入日です。分岐や年齢によって先のマスは変わります。</p>'+closeBtn());
    }
    if(id==='details'||id.startsWith('inspect')){
      const p=id==='details'?who():s.players[+id.slice(7)];
      const album=D.items.filter(it=>p.items.includes(it.id));
      const plates=album.map(it=>btn('orig'+p.id+'-'+it.id,cardView(it.id,p.items.filter(x=>x===it.id).length),'plate')).join('');
      const assets='<div class="settle">'+line(p.cash<0?'負債':'現金',p.cash<0?L.signed(p.cash):fmt(p.cash))+
        line(D.homes[p.home][0],fmt(D.homes[p.home][2]))+line(Journey.cars[p.car][0],fmt(Journey.cars[p.car][2]))+
        line('収集カードの評価額',fmt(L.collection(p)))+line('賞金',fmt(p.prize/60))+line('総資産',fmt(L.total(p)))+'</div>';
      return setModal(id,'<h2>'+portrait(p.id,p.age)+esc(p.name)+'　'+D.genders[p.gender]+'・'+p.age+'歳</h2><div class="records">'+
        (p.done?assets:'')+Deck.abilities(p)+
        '<div class="cardCount"><b>収集カード '+p.items.length+'枚　'+album.length+'種類</b><strong>'+fmt(L.collection(p))+'</strong></div>'+
        (plates?'<div class="album">'+plates+'</div>':'<p>'+(p.route==='summit'?'星降り岬で収集カードを手放しました。':p.done?'収集カードは0枚でした。':'まだ収集カードはありません。紫のカードマスやイベントで集めよう！')+'</p>')+
        (p===who()&&s.phase==='ready'&&!p.cpu&&s.players.length>1&&p.traded!==p.turns&&p.items.length>new Set(p.items).size?btn('swap','ダブったカードを交換する','white'):'')+
        (p.done?'':assets)+
        line(p.done?'最後の職業':'職業',p.done?(L.role(p)||'なし'):L.title(p))+line('家族',(D.partners[p.partner]?.[0]||'')+' '+L.family(p)+(p.partner>=0?'　好感度 '+L.contact(p,p.partner).affinity:''))+
        p.children.map((q,i)=>line(q.name+'・'+q.personality+'　'+(p.age-p.kids[i])+'歳',p.age-p.kids[i]>=25?q.dream+'・収入日ごとに'+fmt(q.wage):p.age-p.kids[i]>=5?q.dream+'が夢':'成長中')).join('')+
        (p.kids.length?line('子どもの給与累計',fmt(p.childEarnings||0)):'')+line('クイズ正解',(p.correct||0)+'問')+
        '<h3>交友関係</h3>'+contacts(p)+possessions(p)+
        '<h3>人生の思い出</h3><div class="timeline">'+p.reel.map(m=>'<p><b>'+m.age+'歳</b>'+esc(m.label)+'</p>').join('')+'</div>'+
        line('仕事に挑んだ回数',p.effort+'回')+line('大会での優勝',p.wins+'回')+

        '</div><div class="row">'+btn('log-'+p.id,'詳しい記録','white')+closeBtn()+'</div>','profile');
    }
  }
  const actions=LifePads.actions;
  const instructions=['決定ボタンを押す','戻るボタンを押す','上に倒す','右に倒す','下に倒す','左に倒す'];
  function learnPad(){
    setModal('bind','<h2>パッド '+(cal.index+1)+' の登録</h2><p>いったん指を離してから操作してください。</p><h3>'+(cal.k+1)+' / 6　'+instructions[cal.k]+'</h3>'+btn('close','中止','white'));
  }

  const oldPads=new Map();
  function poll(){
    const all=pads();
    if(all.length!==padCount){
      padCount=all.length;padText();
      if(overlay==='bind'){cal=null;open('pads');notify('接続が変わりました。もう一度登録してください')}
      else if(overlay==='pads')open('pads');
      else if(!overlay&&s?.phase==='ready')game(),avatarize(),selectFirst();
    }
    for(const k of oldPads.keys())if(!all.some(g=>g.index===k))oldPads.delete(k);
    all.forEach((g,i)=>{
      const prev=oldPads.get(g.index)||new Set(),now=LifePads.signals(g);oldPads.set(g.index,now);
      if(cal){
        if(cal.index!==i)return;
        if(!now.size){cal.neutral=true;return}
        if(!cal.neutral||now.size!==1)return;
        const v=[...now][0];cal.neutral=false;
        if(Object.values(cal.map).includes(v)){notify('この操作は登録済みです');return}
        cal.map[actions[cal.k++]]=v;
        if(cal.k===6){mappings[LifePads.key(all,i)]=cal.map;save('life-pads',mappings);cal=null;open('pads');notify('操作を登録しました')}
        else learnPad();
        return;
      }

      if(overlay==='consent'&&s.control==='personal'&&modal.dataset.tradeOwner!==''&&i!==+modal.dataset.tradeOwner)return;
      if(s&&(!overlay||['hand','album','friends','decision','chooseTrade','choosePartner'].includes(overlay))&&!movie&&s.phase!=='results'&&s.control==='personal'&&!ceremony()&&!who().cpu&&i!==assigned())return;
      const pressed=LifePads.pressed(now,prev,mappings[LifePads.key(all,i)]);
      if(pressed)input(pressed);
    });
  }
  function candidates(){
    const scope=overlay?modal:document;
    return [...scope.querySelectorAll('button:not(:disabled)')].filter(e=>e.getClientRects().length&&!(s&&!overlay&&s.phase!=='ready'&&s.phase!=='results'&&e.closest('.hud,.standings,.mapTools')));
  }
  function focusButton(el,show=true){
    if(!el)return;
    document.querySelectorAll('.navFocus').forEach(x=>x.classList.remove('navFocus'));
    if(show)el.classList.add('navFocus');
    el.focus({preventScroll:true});
    if(show&&(!el.closest('.profile,.dialog:has(.help)')||el.matches('.plate,.tradeBtn')))el.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function selectFirst(){
    const a=candidates(),summary=overlay.startsWith('inspect')&&s?.phase==='results';
    const el=summary?modal.querySelector('.row .primary'):a.find(b=>b.hasAttribute('data-first'))||a.find(b=>!tools.contains(b))||a[0];
    focusButton(el,!!padCount||document.activeElement?.matches(':focus-visible'));
  }
  function input(k){
    if(!overlay&&k==='back'&&(movie||finale))return action(movie?'endfilm':'showfinal');

    if(k==='back'){
      if(overlay==='history')return action(modal.querySelector('[data-do^=inspect]').dataset.do);
      if(overlay)close();else if(s?.phase==='choice'&&s.pending&&!automatic())action('reselect');else if(s&&s.phase!=='results')open('pause');else if(page!=='title')action('back');
      return;
    }
    if(performance.now()<lock)return;
    if(overlay&&['up','down'].includes(k)){
      const panel=modal.querySelector('.profile > :is(.records,.raceList,.album,.journal),.dialog:has(.help)');
      if(panel?.matches('.records')&&k==='down'){
        const buttons=panel.querySelectorAll('button:enabled');
        if(!buttons.length||document.activeElement===buttons[buttons.length-1]||document.activeElement?.closest('.profile > :is(.primary,.row)')){
          if(panel.scrollTop+panel.clientHeight<panel.scrollHeight-2){panel.scrollBy(0,panel.clientHeight*.65);return}
          const close=modal.querySelector('.profile > .primary,.profile > .row .primary');
          if(close&&document.activeElement!==close){focusButton(close);return}
        }
      }
      if(panel?.matches('.records')&&k==='up'&&panel.scrollTop>0&&(document.activeElement?.closest('.profile > :is(.primary,.row)')||document.activeElement===panel.querySelector('button:enabled'))){panel.scrollBy(0,-panel.clientHeight*.65);return}
      if(panel&&!panel.querySelector('.plate,.tradeBtn')){panel.scrollBy(0,(k==='down'?1:-1)*panel.clientHeight*.65);return}
    }
    if(overlay&&['hand','album','friends'].includes(overlay)&&['up','down'].includes(k)){
      const box=modal.querySelector('.handScroll');
      if(!box.querySelector('button:enabled')&&box.scrollHeight>box.clientHeight){
        const y=box.scrollTop;box.scrollBy(0,(k==='down'?1:-1)*box.clientHeight*.72);
        if(y!==box.scrollTop)return;
      }
    }
    if(!overlay&&s&&s.phase!=='results'&&(automatic()||s.phase==='walking'||(anim?.type==='wheel'&&anim.stopAt)))return;
    const a=candidates(),cur=a.includes(document.activeElement)?document.activeElement:a.find(b=>b.hasAttribute('data-first'))||a[0];
    if(!cur)return;
    if(k==='ok'){cur.click();return}
    if(!overlay&&s?.phase==='ready'&&cur.closest('.turnAction')&&['left','right'].includes(k)){
      return focusButton(root.querySelector('.turnAction [data-do="'+(k==='left'?'hand':'roll')+'"]'));
    }
    if(!overlay&&s?.phase==='choice'&&cur.classList.contains('choiceBtn')){
      const options=a.filter(b=>b.classList.contains('choiceBtn')),grid=cur.parentElement;
      const cols=options.filter(b=>Math.abs(b.getBoundingClientRect().top-cur.getBoundingClientRect().top)<5).length;
      if(k==='right'||k==='left'){
        const delta=k==='right'?1:-1,next=options.indexOf(cur)+delta;
        if(s.card.grid==='jobs'&&(next<0||next>=options.length)){
          action(next<0?'prevPage':'nextPage');
          const other=candidates().filter(b=>b.classList.contains('choiceBtn'));
          focusButton(other.length?(next<0?other.at(-1):other[0]):root.querySelector('[data-do="'+(next<0?'prevPage':'nextPage')+'"]'));
          return;
        }
        const dest=options[(next+options.length)%options.length];focusButton(dest);tone(555,.08,'sine',.03);return;
      }
      if(k==='down'&&cols===options.length&&s.card.grid!=='jobs'){focusButton(options[(options.indexOf(cur)+1)%options.length]);return}
    }
    const center=b=>{const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};
    const [x,y]=center(cur),vertical=k==='up'||k==='down',sign=k==='up'||k==='left'?-1:1;
    let best=Infinity,to;
    for(const b of a){
      const [X,Y]=center(b),d=sign*(vertical?Y-y:X-x),cross=Math.abs(vertical?X-x:Y-y);
      if(d>4&&d+cross*2.6<best){best=d+cross*2.6;to=b}
    }
    focusButton(to||a[(a.indexOf(cur)+sign+a.length)%a.length]);tone(545,.06,'sine',.024);
  }
  document.addEventListener('keydown',e=>{
    if(!overlay&&page==='title'&&e.ctrlKey&&e.shiftKey&&e.code==='KeyU'){
      e.preventDefault();if(!e.repeat)startDemo();return;
    }

    if(e.target.tagName==='INPUT'){
      if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();selectFirst()}
      return;
    }
    if(!overlay&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&s&&s.phase!=='results'&&!movie&&!finale&&!e.repeat&&performance.now()>=lock){
      if(e.code==='KeyC'&&s.phase==='ready'&&!automatic()&&who().route!=='summit'){e.preventDefault();return open('hand')}
      if(e.code==='KeyM'&&s.phase==='ready'){e.preventDefault();return open('island')}
      if(e.code==='KeyT'){e.preventDefault();return open('race')}
      if(e.code==='KeyR'){e.preventDefault();return open('details')}
      if(!automatic()&&s.phase==='choice'){
        if(s.card.grid==='jobs'&&['PageDown','PageUp'].includes(e.code)){e.preventDefault();return action(e.code==='PageDown'?'nextPage':'prevPage')}
        if(/^[1-9]$/.test(e.key)){e.preventDefault();const b=root.querySelectorAll('.choiceBtn')[+e.key-1];if(b&&!b.disabled)b.click();return}
      }
    }
    const k=({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Space:'ok',Enter:'ok',Escape:'back'})[e.code];
    if(k){e.preventDefault();if(!e.repeat||!['ok','back'].includes(k))input(k)}
  });
  document.addEventListener('input',e=>{if(e.target.dataset.name!==undefined)members[+e.target.dataset.name].name=e.target.value});
  document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-do]');
    if(!b||b.disabled)return;
    if(performance.now()<lock&&!b.closest('#demo,#tools,.hud,.standings,.mapTools'))return;
    unlock();tone(720,.075,'sine',.032);action(b.dataset.do);
  });

  function movieStart(p,replay=false){
    movie={p,scenes:Theater.reel(p),time:0,replay};
    render();
  }
  function exchange(id){
    const p=who(),dupes=q=>D.items.filter(it=>q.items.filter(v=>it.id===v).length>=2);
    if(id.startsWith('orig')){
      const [who,k]=id.slice(4).split('-').map(Number),q=s.players[who];
      const list=q.origins.filter(x=>x.id===k);
      return setModal('item','<h2>このカードの思い出</h2><div class="album">'+cardView(k,list.length)+'</div>'+list.map(e=>line(e.age+'歳',esc(e.source))).join('')+primary('inspect'+who,'記録に戻る'));
    }
    if(id==='swap'){
      const list=dupes(p).map(it=>btn('offer'+it.id,cardView(it.id,p.items.filter(v=>v===it.id).length),'plate')).join('');
      return setModal('chooseTrade','<h2>どのカードを渡す？</h2><p>2枚以上あるカードを1枚ずつ交換できます。</p>'+(list?'<div class="album">'+list+'</div>':'<p>まだダブったカードはありません。</p>')+closeBtn(),'profile');
    }
    if(id.startsWith('offer')){
      const give=+id.slice(5);
      const list=s.players.filter(q=>q!==p&&!q.done).flatMap(q=>dupes(q).filter(it=>it.id!==give).map(it=>btn('want'+[q.id,give,it.id].join('-'),esc(q.name)+'の「'+it.name+'」 '+fmt(it.value),'white tradeBtn'))).join('');
      return setModal('choosePartner','<h2>「'+D.items[give].name+'」と何を交換する？</h2>'+(list||'<p>ほかの人に交換できるダブりがありません。</p>')+btn('swap','戻る','white')+closeBtn(),'stack profile');
    }
    const [other,give,take]=id.replace(/^[a-z]+/,'').split('-').map(Number),q=s.players[other];
    if(id.startsWith('want')){
      modal.dataset.tradeOwner=q.cpu||!padCount?'':LifePads.assignment({...s,turn:q.id},padCount);
      return setModal('consent','<h2>'+esc(q.name)+(q.cpu?'に交換を申し込む？':'さん、交換に同意しますか？')+'</h2><p>'+esc(p.name)+'の「'+D.items[give].name+'」と'+esc(q.name)+'の「'+D.items[take].name+'」を1枚ずつ交換します。</p><div class="album">'+cardView(give)+cardView(take)+'</div><div class="row">'+primary('close','やめる')+btn('agree'+[other,give,take].join('-'),q.cpu?'申し込む':'交換する','white')+'</div>');
    }
    const ok=L.trade(s,other,give,take,true);save();close();render();notify(ok?'交換成立！':'今回は交換を断られました');
  }
  function advance(k,v){
    L.act(s,k,v);save();
    if(!observing&&s.phase==='results'){finale=true;chord([196,196,220,247,294,330,392,494],.21)}
    if(s.card?.scene==='sunset'&&s.card.chapter==null&&!who().cpu)return movieStart(who());
    render();
  }
  function action(id){
    if(id==='prevPage'||id==='nextPage'){
      const pages=Math.ceil(s.card.options.filter(o=>o.e.job!==who().job).length/6);
      jobPage=(jobPage+(id==='prevPage'?-1:1)+pages)%pages;render(true);return;
    }
    if(id==='shortDays'){shortDays=!shortDays;save('life-fast-days',shortDays);if(s?.card?.brief){elapsed=0;render(true)}open('pause');return}
    if(id==='journal'||id==='race')return open(id);
    if(id.startsWith('log-')){
      const p=s.players[+id.slice(4)];
      return setModal('history','<h2>'+esc(p.name)+'の人生の記録</h2><div class="journal">'+p.history.map(e=>'<p>'+esc(e)+'</p>').join('')+'</div>'+primary('inspect'+p.id,'戻る'),'profile');
    }
    if(id==='reselect'&&!automatic()){
      advance('cancel');if(s.phase==='ready')open('hand');return;
    }
    if(['hand','album','friends'].includes(id)&&s?.phase==='ready'&&!automatic())return open(id);
    if(id.startsWith('use-')&&overlay==='hand'&&!L.cardReason(who(),id.slice(4))){close();return advance('card',id.slice(4))}
    if(id.startsWith('decide')&&overlay==='decision'){
      const idx=+id.slice(6);
      close();return advance('choose',idx);
    }
    if(id==='endfilm'){
      const replay=movie.replay;movie=null;
      if(replay)return render();
      return advance('continue');
    }
    if(id==='showfinal'){finale=false;render();return}
    if(/^replay\d/.test(id)){close();return movieStart(s.players[+id.slice(6)],true)}

    if(id==='swap'||/^(orig|offer|want|agree)/.test(id))return exchange(id);
    if(id==='close'){close();return}
    if(id==='skip'&&observing){L.simulate(s);render();return}
    if(id==='rush'&&observing){rapid=!rapid;cpuFast=rapid;toolbar();return}
    if(['pause','help','pads','guide','island','details','replays'].includes(id)||id.startsWith('inspect'))return open(id);
    if(id.startsWith('bind')){
      cal={index:+id.slice(4),k:0,map:{},neutral:false};learnPad();return;
    }
    if(id==='sound'){sound=!sound;toolbar();selectFirst();return}
    if(id==='zoom'){World.zoom();return}
    if(id==='turn'){World.turn();return}
    if(id==='speed'){fast=!fast;toolbar();selectFirst();return}
    if(id==='cpufast'){cpuFast=!cpuFast;if(s){s.cpuFast=cpuFast;save();return open('pause')}}
    else if(id==='quit'||id==='back'){
      if(overlay)close();
      if(s)save();movie=null;page='title';s=null;observing=false;rapid=false;World.reset();
    }else if(id==='setup')page='setup';
    else if(id==='adult'||id==='child')adult=id==='adult';
    else if(id==='share'||id==='personal')control=id;
    else if(id.startsWith('mode-'))mode=id.slice(5);
    else if(id.startsWith('num'))count=+id.slice(3);
    else if(/^sex\d/.test(id)){members[+id.slice(3)].gender^=1}
    else if(/^cpu\d/.test(id)){const i=+id.slice(3);members[i].cpu=!members[i].cpu}
    else if(id==='start'||id==='new'){
      const prev=load();
      if(id==='start'&&prev&&prev.phase!=='results')return open('replace');
      if(overlay)close();
      s=L.create(members.slice(0,count),adult,control,mode);s.cpuFast=cpuFast;page='play';save();chord([523,659,784]);
    }else if(id==='resume'){s=L.resume(load());if(!s)return;cpuFast=s.cpuFast??true;page='play';if(s.card?.scene==='sunset'&&s.card.chapter==null&&!who().cpu)return movieStart(who())}
    else if(id==='roll'&&!automatic())return advance('startSpin');
    else if(id==='stop'){if(anim?.type==='wheel'&&!anim.stopAt)brake();return}
    else if(id==='continue'&&!automatic())return advance('continue');
    else if(id.startsWith('pick')&&!automatic()){
      const i=+id.slice(4),o=s.card.options[i];if(!o||o.disabled)return;
      const ask=Deck.confirm(who(),s.card,o);
      if(ask){
        setModal('decision','<h2>'+esc(ask.title)+'</h2>'+ask.body+'<div class="row">'+btn('close','戻る','white')+primary('decide'+i,esc(ask.go))+'</div>','decision');

        return;
      }
      return advance('choose',i);
    }
    render();
    if(page==='setup'&&!['setup','start','new'].includes(id))focusButton(root.querySelector('[data-do="'+id+'"]'),true);
  }
  const TAU=2*Math.PI;
  function brake(){
    const a=anim;
    a.stopAt=Math.max(elapsed,1);a.from=a.angle;
    if(s.value==null){L.act(s,'brake',Math.floor(a.angle*10/TAU));save()}
    const final=-(s.value-1)*TAU/10;
    a.travel=TAU+((final-a.from)%TAU+TAU)%TAU;
    a.duration=3*a.travel/.019;
    if(s.card?.test?.kind==='summit'){a.duration*=2.25;tone(131,.9,'triangle',.06)}
    const stop=root.querySelector('[data-do="stop"]');
    if(stop){stop.disabled=true;stop.textContent='どこで止まる…？'}
  }
  function animateRoll(dt){
    const a=anim,quick=automatic()&&cpuFast,canvas=$('wheel');
    if(!a.stopAt){
      a.angle+=dt*.019;
      if(elapsed>(automatic()?470:4200))brake();
    }
    if(a.stopAt){
      const t=Math.min(1,(elapsed-a.stopAt)/a.duration);
      a.angle=a.from+a.travel*(1-(1-t)**3);
      if(t>=1&&!a.done){
        a.done=true;a.at=elapsed;const label=$('drawn');
        label.textContent=s.moving?L.trail(who(),s.value).length+'マス進む':s.value+' が出た！';
        label.hidden=false;
        if(!quick)chord([660,880,1100]);
      }
    }
    const tick=Math.round(a.angle*10/TAU);
    if(a.ticks!==tick&&!quick){tone(940, .048,'triangle',.057);a.ticks=tick}
    Art.wheel(canvas,a.angle,a.done?s.value:0,elapsed,s.moving?0:s.card.test.target,s.card?.test?.eligible);
    if(a.done&&elapsed-a.at>(s.card?.test?.kind==='summit'?1780:565))advance('stop');
  }
  function animateWalk(){
    const a=anim,step=who().route==='summit'?460:114;
    const x=Math.min(a.delta,elapsed/step),k=Math.floor(x);
    a.from=a.path[k];a.to=a.path[k+1]??a.from;
    a.frac=(x-k)**2*(3-2*(x-k));
    a.hop=Math.sin((x-k)*Math.PI)*.37;

    if(a.k!==k){
      a.k=k;if(!who().cpu)tone(360+42*k,.12,'triangle',.08);
      $('steps').textContent=a.delta-k;
    }
    if(elapsed>a.delta*step+245)advance('arrive');
  }
  function loop(now){
    const dt=Math.min(80,now-lastTime);lastTime=now;poll();
    if(!overlay&&!document.hidden){
      const cpu=automatic();
      const rate=movie||finale||s?.card?.chapter!=null||s?.card?.transfer&&!observing?1:cpu&&rapid?16:cpu&&cpuFast?(s.card?.notice?1.8:10):fast?2:1;
      elapsed+=dt*rate;stamp+=dt;
      if(s?.phase==='spin'&&$('wheel'))Art.wheel($('wheel'),Math.sin(elapsed*.002)*.09,0,stamp,s.card.test.target,s.card.test.eligible);
      if(movie){
        movie.time+=dt;
        if(Theater.play(movie,$,tone))action('endfilm');
      }else if(finale){
        if(elapsed>1800+s.players.length*610)action('showfinal');

      }else if(anim?.type==='wheel')animateRoll(dt*rate);
      else if(anim?.type==='walk')animateWalk();
      else if(cpu){
        const ms=({ready:820,spin:1100,report:1550,choice:1650})[s.phase];
        if(elapsed>(s.card?.chapter!=null||s.card?.transfer?2600:ms)){
          if(s.phase==='choice')advance('choose',L.cpu(s));
          else if(s.phase==='report')advance('continue');
          else if(s.phase==='ready'&&L.cpuCard(who()))advance('card',L.cpuCard(who()));
          else advance('startSpin');
        }
      }
      if(!movie&&!finale&&!overlay&&s?.phase==='report'&&s.card?.brief&&shortDays&&!automatic()){
        const duration=1900+Math.min(2100,s.card.text.length*35)+(s.card.upgrades?560:0),clock=$('briefClock');
        if(clock)clock.style.transform='scaleX('+Math.max(0,1-elapsed/duration)+')';
        if(elapsed>=duration){advance('continue');lock=Math.max(lock,performance.now()+270)}
      }
      if($('titleFriends'))Art.friends($('titleFriends'),stamp);
      if($('scene'))Art.vignette($('scene'),s.card.scene,s.card.friend!=null?{...who(),partner:s.card.friend}:who(),elapsed,s.card,s.vignette);
      if(burst||fireworksAt!=null){
        const fx=$('fx');fx.width=innerWidth;fx.height=innerHeight;
        burst=Math.max(0,burst-dt/2200);
        if(burst||fireworksAt!=null){const c=fx.getContext('2d');c.globalAlpha=Math.min(1,burst*2);Art.confetti(c,fx.width,fx.height,(1-burst)*4,115)}
        if(fireworksAt!=null){Art.fireworks(fx.getContext('2d'),fx.width,fx.height,(now-fireworksAt)/1000);if(now-fireworksAt>2350)fireworksAt=null}
      }
      if(!movie&&(!s||s.phase==='ready')&&sound&&ac&&now>beat){
        const melody=[523,659,784,0,880,784,659,587,523,0,392,440,523,659,587,0];
        const region=s?Math.floor(who().pos/96):0;
        const note=melody[(Math.floor(stamp/415)*(1+region%2*2)+region*2)%melody.length]*[1,1.1225,.891,1.26,.75][region];
        if(note)tone(note/2,.57,'sine',.019);beat=now+414;
      }
    }
    if(!overlay&&!movie&&!finale&&(now-lastWorld>32||s?.phase==='walking')){
      lastWorld=now;World.draw(world,s?.phase==='results'?null:s,anim?.type==='walk'?anim:null,stamp);
    }
    requestAnimationFrame(loop);
  }
  let lastWorld=-100;
  if(/^[1-6]$/.test(params.get('cpu')))startDemo(+params.get('cpu'),params.get('speed')==='instant');
  else render();
  requestAnimationFrame(loop);
})();
