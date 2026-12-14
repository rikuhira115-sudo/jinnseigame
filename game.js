'use strict';
(()=>{
  const $=id=>document.getElementById(id),D=LifeData,L=Life,icon=World.icon;
  const root=$('app'),world=$('world'),tools=$('tools'),modal=$('modal');
  const key='life-islands-v3',esc=v=>String(v).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const fmt=L.money,who=()=>L.player(s),stage=p=>Math.min(7,Math.floor(Math.min(13,Math.floor(p.pos/31))*8/14));
  function load(k=key){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
  function save(k=key,value=s){try{localStorage.setItem(k,JSON.stringify(value))}catch{notify('このブラウザでは保存できません')}}
  let noticeTimer;
  function notify(text){$('notice').textContent=text;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').textContent='',3200)}
  let count=2,adult=false,control='personal',s=null,page='title',overlay='',sound=true,fast=false,cpuFast=true;
  let anim=null,elapsed=0,lastTime=0,stamp=0,lock=0,burst=0,ac,beat=0,padCount=0,cal=null;
  const members=D.names.slice(0,6).map((name,i)=>({name,cpu:i>0}));
  const btn=(id,label,cls='',attrs='')=>'<button data-do="'+id+'" class="'+cls+'" '+attrs+'>'+label+'</button>';
  const ico=(id,k,title)=>btn(id,icon(k),'circle','aria-label="'+title+'" title="'+title+'"');
  const portrait=(id,age=22)=>'<span class="portrait" style="--p:'+D.colors[id]+'"><canvas width="140" height="140" data-person="'+id+'" data-age="'+age+'"></canvas></span>';
  const avatarize=()=>document.querySelectorAll('[data-person]').forEach(c=>Art.avatar(c,+c.dataset.person,+c.dataset.age));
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
    tools.innerHTML=ico('help','book','遊び方')+ico('pads','pad','Joy-Con 設定')+
      btn('sound',icon('volume')+(sound?'':'<i>×</i>'),'circle','aria-label="音 '+(sound?'ON':'OFF')+'"')+
      (s?btn('speed',icon('fast')+(fast?'2倍':'等速'),'small')+ico('pause','pause','ポーズ'):'');
    tools.hidden=!!overlay;
  }
  function title(){
    const can=load()?.version===3;
    root.innerHTML='<div class="titleScreen"><div class="titleBlock">'+
      '<div class="logo" aria-label="LIFE 人生の選択"><div class="sunburst"></div><div class="logoLetters" aria-hidden="true">'+
      [...'LIFE'].map((x,i)=>'<span style="--i:'+i+'">'+x+'</span>').join('')+'</div><h1><i>★</i> 人生の選択 <i>★</i></h1></div>'+
      '<div class="titleMenu">'+primary('setup',icon('play')+'はじめから')+
      (can?btn('resume',icon('flag')+'つづきから','white'):'')+btn('help',icon('book')+'遊び方','white')+'</div></div>'+
      '<div class="caption">'+icon('pad')+' 1〜6人　・　CPU対戦対応</div></div>';
  }
  function setup(){
    const seg=(id,label,on)=>btn(id,label,on?'sel':'');
    root.innerHTML='<div class="veil">'+wrap(
      '<h2>'+icon('flag')+' 旅のしたく</h2>'+
      '<div class="setupLine"><b>人生の長さ</b><div class="segments">'+seg('child','0歳から',!adult)+seg('adult','20歳から',adult)+'</div></div>'+
      '<p class="hint">'+(adult?'20歳・98マス目で就職からスタート':'0歳から入学や進路選びを体験')+'　／　1手で1年・全434マス</p>'+
      '<div class="setupLine"><b>参加人数</b><div class="segments numbers">'+[1,2,3,4,5,6].map(n=>seg('num'+n,n,count===n)).join('')+'</div></div>'+
      '<div class="members">'+members.slice(0,count).map(({name,cpu},i)=>
        '<div class="member" style="--p:'+D.colors[i]+'">'+portrait(i)+'<small>P'+(i+1)+'</small><input aria-label="P'+(i+1)+'の名前" data-name="'+i+'" maxlength="12" value="'+esc(name)+'">'+btn('cpu'+i,cpu?'CPU':'ひと',cpu?'bot':'human',i?'':'disabled')+'</div>').join('')+'</div>'+
      '<div class="setupLine"><b>Joy-Con</b><div class="segments">'+seg('personal','各自で持つ',control==='personal')+seg('share','回し使い',control==='share')+'</div></div>'+
      '<div class="setupLine foot">'+btn('pads',tags(),'padhint')+btn('cpufast','CPU短縮 '+(cpuFast?'ON':'OFF'),'small')+'</div>'+
      '<div class="row">'+btn('back',icon('back')+'戻る','white')+primary('start','このメンバーで出発！')+'</div>','settings')+'</div>';
  }
  function status(p){
    const part=D.partners[p.partner];
    return '<div class="hud" style="--p:'+D.colors[p.id]+'">'+
      '<div class="identity">'+portrait(p.id,p.age)+'<div><small>P'+(p.id+1)+(p.cpu?' ・ CPU':'')+'　'+p.age+'歳</small><b>'+esc(p.name)+'</b></div></div>'+
      '<div class="job">'+icon('case')+L.title(p)+'</div><strong class="money">'+icon('coin')+fmt(p.cash)+'</strong>'+
      '<div class="stats">'+p.skill.map((v,k)=>'<span>'+D.stats[k]+' <b>'+v+'</b></span>').join('')+'</div>'+
      '<div class="stats sub"><span>♡ '+(part?part[0]+'・'+L.family(p):'未交際')+'</span><span>お宝 '+p.items.length+'</span></div>'+
      btn('details','資産と記録を見る','detailBtn')+'</div>';
  }
  function mapInfo(p){
    const n=stage(p);
    return '<div class="location">'+icon('map')+'<div>'+((p.route==='summit'?'星降り岬':p.route==='port'?'思い出の港':D.islands[n][0]))+' <small>'+p.pos+' / '+L.GOAL+' マス</small></div>'+
      '<div class="progress"><div style="width:'+(p.pos/L.GOAL*100)+'%"></div></div></div>';
  }
  function standings(){
    return '<div class="standings">'+L.ranking(s).map((p,i)=>btn('inspect'+p.id,
      '<small>'+(i+1)+'</small>'+portrait(p.id,p.age)+'<div><b>'+esc(p.name)+(p.done?' ⚑':'')+'</b><strong>'+fmt(L.total(p))+'</strong></div>',
      p===who()?'current':'','style="--p:'+D.colors[p.id]+'"')).join('')+'</div>';
  }
  function actionBtn(id,label){
    return who().cpu?'<div class="cpuBar">'+icon('fast')+' CPUの手番</div>':primary(id,label);
  }
  function game(){
    const p=who(),c=s.card,ready=s.phase==='ready',walking=s.phase==='walking',rolling=s.phase==='rolling';
    const spin=rolling||s.phase==='spin',move=rolling?s.moving:ready;
    const year='<div class="year"><b>'+s.year+'年目</b>　'+(p.cpu?'CPU':padCount?'パッド '+(assigned()+1):'P'+(p.id+1))+' の手番</div>';
    let html=status(p)+mapInfo(p)+standings()+
      '<div class="mapTools">'+ico('zoom','map','全体と拡大を切替')+btn('turn','↻','circle','aria-label="視点を回す"')+ico('guide','list','進行方向とマス一覧')+'</div>';
    if(ready){
      const path=L.trail(p,10),ahead=L.trail(p,L.INTERVAL),dist=ahead.length,next=ahead.at(-1);
      html+='<div class="dock">'+year+'<div class="forecast">'+
        path.map((pos,i)=>tileIcon(pos,p.age,i+1)).join('')+'</div>'+
        actionBtn('roll','<canvas id="miniWheel" width="168" height="168"></canvas>ルーレットを回す')+
        '<div class="tip">'+(next===L.GOAL?'ゴール':next===420?'ルートの目的地':next===408?'最後の分岐':p.age<20?'おこづかいマス':'収入マス')+'まで あと'+dist+'マス</div></div>';
    }else if(walking){
      html+='<div class="walkBar">'+esc(p.name)+'　<span id="steps">'+s.last+'</span> マス</div>';
    }else if(spin){
      const head=move?'移動ルーレット':c.heading;
      html+='<div class="veil wheelVeil"><div class="wheelBox">'+
        '<h2>'+head+'</h2><p>'+(move?'出目の数だけ進もう。収入マスでは必ず停止！':esc(c.text))+'</p>'+
        '<div class="wheelArea"><canvas width="860" height="860" id="wheel"></canvas><b hidden id="drawn"></b></div>'+
        actionBtn(rolling?'stop':'roll',rolling?'ストップ！':icon('play')+'回す')+'</div></div>';
    }else if(c){
      const report=s.phase==='report',grid=c.grid||'',long=['jobs','market','dates'].includes(grid);
      const options=c.options.map((o,i)=>{
        const e=o.e,tag=e.route?(e.route==='port'?'gem':'trophy'):e.item!==undefined?'gem':e.job!==undefined?'case':e.event?D.types[e.event][1]:e.date!==undefined?'heart':e.stat!==undefined?['book','leaf','heart'][e.stat]:'star';
        const symbol=e.date!==undefined?portrait(D.partners[e.date][3]):icon(tag);
        return btn('pick'+i,symbol+'<span><b>'+esc(o.label)+'</b><small>'+esc(o.detail)+'</small></span>','choiceBtn',(o.disabled||p.cpu?'disabled ':'')+(i===0?'data-first':''));
      }).join('');
      html+='<div class="veil eventVeil">'+wrap(
        '<div class="ribbon" style="--p:'+D.colors[p.id]+'">P'+(p.id+1)+'　'+esc(p.name)+' ・ '+p.age+'歳'+(p.cpu?'　CPU':'')+'</div>'+
        (long?'':'<canvas id="scene" width="840" height="336"></canvas>')+
        '<h2>'+esc(c.heading)+'</h2><p>'+esc(c.text)+'</p>'+
        (s.annual&&!p.route&&c.test?.kind!=='salary'&&!c.heading.includes(s.annual)?'<small class="income">'+s.annual+'</small>':'')+
        (report?actionBtn('continue',p.done?'つづける':s.queue.length?'つづける':'次の手番へ'):
        '<div class="choices '+grid+'">'+options+'</div>')+
        (long?'<div class="resource">所持金 '+fmt(p.cash)+'　｜　知 '+p.skill[0]+' ・ 体 '+p.skill[1]+' ・ 魅 '+p.skill[2]+'</div>':
          !report?'<div class="resource">所持金 '+fmt(p.cash)+'　 ／　寄り道券 '+p.pass+'枚</div>':''),
        'event '+(long?'long ':'')+(report?'report':''))+'</div>';
    }
    root.innerHTML=html;
    if($('miniWheel'))Art.wheel($('miniWheel'),.16,0,0);
  }
  function tileIcon(pos,age,num){
    const t=L.tile(pos,age,who().route),[name,k,col]=D.types[t]||['ゴール','flag','#fb5558'];
    return '<span title="'+pos+'マス目・'+name+'" style="--tile:'+col+'">'+icon(k)+'<small>'+num+'</small></span>';
  }
  function results(){
    const list=L.ranking(s);
    root.innerHTML='<div class="veil">'+wrap('<div class="grand">'+icon('trophy')+'</div><h2>人生の最終決算</h2>'+
      '<p>現金 ＋ 住まい ＋ コレクションで順位が決まる</p>'+
      '<div class="ranking">'+list.map(p=>btn('inspect'+p.id,'<em>'+(1+list.findIndex(q=>L.total(p)===L.total(q)))+'位</em>'+portrait(p.id,p.age)+
      '<div><b>'+esc(p.name)+'</b><small>'+p.age+'歳　'+p.items.length+'品 ・ ルート獲得額 '+fmt(p.award)+'</small></div><strong>'+fmt(L.total(p))+'</strong>','rank')).join('')+
      '</div>'+primary('back','タイトルに戻る'),'ending')+'</div>';
  }
  function render(same=false){
    if(!same){elapsed=0;lock=performance.now()+130}
    anim=null;
    if(page==='title')title();else if(page==='setup')setup();else if(s.phase==='results')results();else game();
    toolbar();padText();avatarize();
    if(s?.phase==='rolling')anim={type:'wheel',angle:0,ticks:0,stopAt:0,done:false};
    if(s?.phase==='walking'){
      const p=who(),dest=L.destination(p,s.last);
      const bridge=(Math.floor(p.pos/31)+1)*31;
      anim={type:'walk',moving:true,pos:p.pos,hop:0,delta:L.trail(p,s.last).length,cross:bridge<=dest&&bridge<L.GOAL?bridge-p.pos:0};
    }
    if(!same&&s?.phase==='report'&&s.card.positive&&!who().cpu){
      if(s.card.scene==='sunset')chord([784,659,587,523],.28);
      else if(s.card.scene==='wedding'){celebrate();chord([659,784,880,784,1047,988,1047],.24)}
      else if(['baby','treasure','show'].includes(s.card.scene))celebrate();
      else chord([659,880]);
    }
    if(!same&&s?.phase==='results')celebrate();
    if(!overlay)selectFirst();
  }
  const mappings=load('life-pads')||{};
  function pads(){try{return Array.from(navigator.getGamepads?.()||[]).filter(Boolean)}catch{return []}}
  const assigned=()=>LifePads.assignment(s,padCount);
  function setModal(id,html,cls=''){
    overlay=id;modal.hidden=false;tools.hidden=true;root.inert=true;
    modal.innerHTML=wrap(html,'dialog '+cls);avatarize();padText();selectFirst();lock=performance.now()+130;
  }
  function close(){
    overlay='';modal.hidden=true;modal.innerHTML='';tools.hidden=false;root.inert=false;cal=null;selectFirst();lock=performance.now()+120;
  }
  const closeBtn=()=>btn('close','閉じる','primary');
  function open(id){
    if(id==='pause')return setModal(id,'<h2>ひとやすみ</h2><p>進行はこのブラウザに自動保存されます。</p>'+
      primary('close','ゲームに戻る')+btn('pads','Joy-Con 設定','white')+btn('cpufast','CPUの演出短縮　'+(cpuFast?'ON':'OFF'),'white')+
      btn('quit','保存してタイトルへ','white'),'stack');
    if(id==='replace')return setModal(id,'<h2>新しい人生を始めますか？</h2><p>保存中のゲームに上書きします。</p><div class="row">'+btn('close','やめる','white')+primary('new','出発する')+'</div>');
    if(id==='help')return setModal(id,'<h2>遊び方</h2><div class="help">'+
      '<h3>1年に1回、移動しよう</h3><p>1〜10のルーレットで進み、434マス目でゴール。余った出目は持ち越さず、24マスごとの収入マスでは必ず止まります。0歳か20歳でスタートし、全員が生涯を終えると決算です。</p>'+
      '<h3>稼ぎ方を選ぼう</h3><p>収入マスでさらに1回。子どもはおこづかい、20歳からは職業別の給与4年分、65歳からは年金。生活費は受取時に精算します。通常マスでも臨時収入があります。所持金がマイナスでも続行できます。</p>'+
      '<h3>寄り道で未来を変えよう</h3><p>券1枚でお店や縁結びなどへ。4年ごとに1枚補充。お宝は同じ組の4点をそろえると＋3,600万円。結婚は職業や絆で成功しやすくなり、独身でも夢を追えます。</p>'+
      '<h3>一番の資産家は？</h3><p>現金＋家の評価額＋お宝で勝負。ゴールで夢×55万、絆×35万、100歳より早い年数×90万を獲得。408マス目で分岐。通常は420マス目で記念盾＋1,500万。逆転ルートは持っているお宝とセット特典をすべて失い、432マス目の収入もなし。残り26マスが9マスになり寿命も短くなります。420マス目で8・9・10なら、その時点の首位との差の4割・7割・全額と参加賞50万を獲得。それ以外は参加賞のみ。</p>'+
      '<h3>操作</h3><p>矢印で選択、Enter・スペースで決定、Escで戻る／ポーズ。コントローラーは上のパッドのアイコンで登録。右上の早送りで演出を短縮できます。</p></div>'+closeBtn());
    if(id==='pads'){
      const all=pads();
      return setModal(id,'<h2>'+icon('pad')+' Joy-Con 設定</h2><p>左右を別々にPCのBluetoothに接続し、この画面で各Joy-Conのボタンを押してください。横向きに持ち、1台ずつ操作を登録します。</p>'+
        (all.length?all.map((g,i)=>btn('bind'+i,'<b>'+(i+1)+'　'+esc(g.id.slice(0,32))+'</b><small>'+(mappings[LifePads.key(all,i)]?'登録済み ・ 再設定':'操作を登録する')+'</small>','padRow')).join(''):
        '<p class="empty">まだブラウザが認識していません。<br>接続後に「再確認」を押してください。</p>')+
        '<p>各自で持つ場合は人間だけを番号順に割り当てます。台数が足りない場合は順に回し使い。未登録のパッドは十字キーか左スティックと下・右ボタンで操作できます。</p>'+
        '<div class="row">'+btn('pads','再確認','white')+closeBtn()+'</div>');
    }
    if(id==='guide'){
      const p=who();
      return setModal(id,'<h2>進む方向のマス</h2><p>'+p.pos+'マス目からの道順。収入マスではストップします。</p><div class="legend">'+
        L.trail(p,20,false).map(k=>{return '<div>'+tileIcon(k,p.age,k)+(D.types[L.tile(k,p.age,p.route)]?.[0]||'ゴール')+'</div>'}).join('')+'</div>'+
        '<p>次の年齢区分に入ると、マスの内容が変わります。</p>'+closeBtn());
    }
    if(id==='details'||id.startsWith('inspect')){
      const p=id==='details'?who():s.players[+id.slice(7)];
      return setModal(id,'<h2>'+portrait(p.id,p.age)+esc(p.name)+'　'+p.age+'歳</h2><div class="records">'+
        line('職業',L.title(p)+(p.job>=0?' ・ 昇進 '+p.rank+'回':''))+line('家族',L.family(p)+'　絆 '+p.bond)+line('夢の実績',p.dream)+
        line('直近の収入マスの収支',L.signed(p.lastPay))+line('手持ちのお金',fmt(p.cash))+line(D.homes[p.home][0],fmt(D.homes[p.home][2]+p.equity))+line('お宝の評価額'+(p.route==='port'&&p.award?'（記念盾込み）':''),fmt(L.collection(p)))+
        line('総資産',fmt(L.total(p)))+'<h3>コレクション　'+p.items.length+' / 16</h3>'+
        D.sets.map((name,i)=>'<b>'+name+'</b><div class="album">'+D.items.slice(4*i,4*i+4).map(x=>'<small class="'+(p.items.includes(x.id)?'got':'')+'">'+x.name+'</small>').join('')+'</div>').join('')+
        '<h3>人生の記録</h3>'+p.history.map(x=>'<div>'+esc(x)+'</div>').join('')+'</div>'+closeBtn());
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
      if(s&&!overlay&&s.phase!=='results'&&s.control==='personal'&&!who().cpu&&i!==assigned())return;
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
    if(show)el.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function selectFirst(){
    const a=candidates();focusButton(a.find(b=>b.hasAttribute('data-first'))||a.find(b=>!tools.contains(b))||a[0],!!padCount);
  }
  function input(k){
    if(k==='back'){
      if(overlay)close();else if(s&&s.phase!=='results')open('pause');else if(page!=='title')action('back');
      return;
    }
    if(performance.now()<lock)return;
    if(!overlay&&s&&s.phase!=='results'&&(who().cpu||s.phase==='walking'||(anim?.type==='wheel'&&anim.stopAt)))return;
    const a=candidates(),cur=a.includes(document.activeElement)?document.activeElement:a[0];
    if(!cur)return;
    if(k==='ok'){cur.click();return}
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
    if(e.target.tagName==='INPUT'){
      if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();selectFirst()}
      return;
    }
    const k=({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Space:'ok',Enter:'ok',Escape:'back'})[e.code];
    if(k){e.preventDefault();if(!e.repeat||!['ok','back'].includes(k))input(k)}
  });
  document.addEventListener('input',e=>{if(e.target.dataset.name!==undefined)members[+e.target.dataset.name].name=e.target.value});
  document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-do]');
    if(!b||b.disabled||performance.now()<lock)return;
    unlock();tone(720,.075,'sine',.032);action(b.dataset.do);
  });
  function advance(k,v){
    L.act(s,k,v);save();render();
  }
  function action(id){
    if(id==='close'){close();return}
    if(['pause','help','pads','guide','details'].includes(id)||id.startsWith('inspect'))return open(id);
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
      if(s)save();page='title';s=null;World.reset();
    }else if(id==='setup')page='setup';
    else if(id==='adult'||id==='child')adult=id==='adult';
    else if(id==='share'||id==='personal')control=id;
    else if(id.startsWith('num'))count=+id.slice(3);
    else if(/^cpu\d/.test(id)){const i=+id.slice(3);members[i].cpu=!members[i].cpu}
    else if(id==='start'||id==='new'){
      const prev=load();
      if(id==='start'&&prev&&prev.phase!=='results')return open('replace');
      if(overlay)close();
      s=L.create(members.slice(0,count),adult,control);s.cpuFast=cpuFast;page='play';save();chord([523,659,784]);
    }else if(id==='resume'){s=load();if(!s)return;cpuFast=s.cpuFast??true;page='play'}
    else if(id==='roll'&&!who().cpu)return advance('draw',L.draw());
    else if(id==='stop'){if(anim?.type==='wheel'&&!anim.stopAt)brake();return}
    else if(id==='continue'&&!who().cpu)return advance('continue');
    else if(id.startsWith('pick')&&!who().cpu)return advance('choose',+id.slice(4));
    render();
    if(page==='setup'&&!['setup','start','new'].includes(id))focusButton(root.querySelector('[data-do="'+id+'"]'),true);
  }
  const TAU=2*Math.PI;
  function brake(){
    const a=anim;
    a.stopAt=Math.max(elapsed,1);a.from=a.angle;
    const final=-(s.value-1)*TAU/10;
    a.travel=TAU+((final-a.from)%TAU+TAU)%TAU;
    a.duration=3*a.travel/.019;
    const stop=root.querySelector('[data-do="stop"]');
    if(stop){stop.disabled=true;stop.textContent='どこで止まる…？'}
  }
  function animateRoll(dt){
    const a=anim,quick=who().cpu&&cpuFast,canvas=$('wheel');
    if(!a.stopAt){
      a.angle+=dt*.019;
      if(elapsed>(who().cpu?470:4200))brake();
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
    Art.wheel(canvas,a.angle,a.done?s.value:0,elapsed,s.moving?0:s.card.test.target);
    if(a.done&&elapsed-a.at>920)advance('stop');
  }
  function animateWalk(){
    const a=anim,step=197,delay=a.cross?880:0,offset=elapsed-(a.cross-.1)*step;
    const crossing=a.cross&&offset>0&&offset<delay;
    a.transition=crossing?offset/delay:0;
    const clock=elapsed-(a.cross&&offset>0?Math.min(offset,delay):0);
    const x=Math.min(a.delta,clock/step),k=Math.floor(x);
    const delta=k+(x-k)**2*(3-2*(x-k));
    a.pos=who().route==='summit'?403+L.cape.indexOf(who().pos)+delta:who().pos+delta;
    a.hop=Math.sin((x-k)*Math.PI)*.37;
    if(a.transition>.48&&!a.ferry){a.ferry=true;if(!who().cpu)chord([392,523,659])}
    if(a.k!==k){
      a.k=k;if(!who().cpu)tone(360+42*k,.12,'triangle',.08);
      $('steps').textContent=a.delta-k;
    }
    if(clock>a.delta*step+420)advance('arrive');
  }
  function loop(now){
    const dt=Math.min(80,now-lastTime);lastTime=now;poll();
    if(!overlay&&!document.hidden){
      const cpu=s&&s.phase!=='results'&&who().cpu;
      const rate=cpu&&cpuFast?8:fast?2:1;
      elapsed+=dt*rate;stamp+=dt;
      if(s?.phase==='spin'&&$('wheel'))Art.wheel($('wheel'),Math.sin(elapsed*.002)*.09,0,stamp,s.card.test.target);
      if(anim?.type==='wheel')animateRoll(dt*rate);
      else if(anim?.type==='walk')animateWalk();
      else if(cpu){
        const ms=({ready:820,spin:1100,report:1550,choice:1650})[s.phase];
        if(elapsed>ms){
          if(s.phase==='choice')advance('choose',L.cpu(s));
          else if(s.phase==='report')advance('continue');
          else advance('draw',L.draw());
        }
      }
      if($('scene'))Art.vignette($('scene'),s.card.scene,who(),elapsed,s.card,s.vignette);
      if(burst){
        const fx=$('fx');fx.width=innerWidth;fx.height=innerHeight;
        burst=Math.max(0,burst-dt/2200);
        if(burst){const c=fx.getContext('2d');c.globalAlpha=Math.min(1,burst*2);Art.confetti(c,fx.width,fx.height,(1-burst)*4,115)}
      }
      if((!s||s.phase==='ready')&&sound&&ac&&now>beat){
        const melody=[523,659,784,0,880,784,659,587,523,0,392,440,523,659,587,0];
        const note=melody[Math.floor(stamp/415)%melody.length];
        if(note)tone(note/2,.57,'sine',.019);beat=now+414;
      }
    }
    if(!overlay&&(now-lastWorld>32||s?.phase==='walking')){
      lastWorld=now;World.draw(world,s?.phase==='results'?null:s,anim?.type==='walk'?anim:null,stamp);
    }
    requestAnimationFrame(loop);
  }
  let lastWorld=-100;
  render();requestAnimationFrame(loop);
})();
