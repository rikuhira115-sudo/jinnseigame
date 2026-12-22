'use strict';
(()=>{
 const el=id=>document.getElementById(id), area=el('actions'),disc=el('disc'),tag=el('tag'),B=Bay,tiles=B.cells;
 let view;
 try{view=harbor(el('island'))}catch(err){el("load").remove();area.innerHTML='<div class="pane">3D表示を開始できませんでした。WebGLが使えるブラウザで開いてください。</div>';throw err}
 const key='adventure-island-09',yen=n=>Math.abs(n)<10000?n.toLocaleString('ja-JP').replace('-','−')+'万円':(n<0?'−':'')+Math.floor(Math.abs(n)/10000)+'億'+(n%10000?Math.abs(n%10000).toLocaleString('ja-JP')+'万':'')+'円',grades='EDCBAS',bounds=B.bounds,hues=['#eee','#77dfef','#79eba1','#75baff','#ff7971','#ffdb50'];
 const T=makeTour(B,Stories);
 let match=null;
 let resume=null,generation=0;let lastPress=-1000;let s=B.initial(),volume=true,storage=true,ctx,locked=false,back=null,sel=0,buttons=[],frame=0,spin=false,readyAt=0;
 try{const r=JSON.parse(localStorage.getItem(key));if(r?.v===9&&r.players?.length&&r.players.every(p=>tiles[p.pos]&&B.modes[p.mode]&&p.player&&Cast.names[p.player.preset]))resume=r}catch{}
 function save(){if(!match)return;try{localStorage.setItem(key,JSON.stringify(match));storage=true}catch{storage=false}}
 function tone(f=565,d=.08){
  if(!window.AudioContext)return;
  ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume();if(!volume)return;
  let a=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;a.type='sine';a.frequency.value=f;g.gain.setValueAtTime(.062,t);g.gain.exponentialRampToValueAtTime(.001,t+d);a.connect(g);g.connect(ctx.destination);a.start();a.stop(t+d+.01)
 }
 const chime=()=>[587,740,880,1175].forEach((f,i)=>setTimeout(()=>tone(f,.26),i*90));
 function hud(){
  el('face').src=Cast.actor(s.player,0,false,s);el('age').textContent=ageText();
  el('job').textContent=B.position(s);
  el('money').textContent=yen(s.cash);el('region').textContent='⚑ '+B.areas[tiles[s.pos].region];
  el('count').textContent='給料日 '+s.pays+' / '+(30-s.skip);
  el('grades').innerHTML=s.stats.map((x,i)=>{
   let j=bounds.findLastIndex(y=>y<=x),w=j===5?100:(x-bounds[j])/(bounds[j+1]-bounds[j])*100;
   return '<label style="--n:'+w+'%;--c:'+hues[j]+'">'+['知力','体力','魅力'][i]+'<strong>'+grades[j]+'</strong><i></i></label>'}).join('')
 }
 const icons=['<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6m9 3h-6m-3 9v-6m-9-3h6"/>','<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 10h16M7 15h3"/>','<path d="M4 20v-6h3v6zm7 0V5h3v15zm7 0V9h3v11z"/>','<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'];
 function focus(j){
   if(!buttons.length)return;
   sel=(j+buttons.length)%buttons.length;buttons.forEach((b,i)=>b.classList.toggle('on',sel===i));buttons[sel]?.scrollIntoView({block:'nearest'});buttons[sel]?.preview?.()
 }
 function fire(fn){if(changing||locked||!fn||!autoPress&&(cpuPlaying()||performance.now()<readyAt))return;tone();fn()}
 function fillButtons(wrap,opts,type,version){
  buttons=[];
  opts.forEach(([title,fn,css],i)=>{
    let b=document.createElement('button');if(type==='nav')b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[i]+'</svg>';else b.className='go '+(css||'');
    b.append(title);b.disabled=!fn;
    if(fn){let j=buttons.length;buttons.push(b);b.onpointermove=()=>{if(!cpuPlaying()&&sel!==j)focus(j)};b.onclick=()=>{if(version===generation)fire(fn)}}
    wrap.append(b)
  });scheduleCPU(version)
 }
 function render(type,head,body,opts,prev=null){
  const version=++generation;audioScene(type,head);locked=false;readyAt=performance.now()+220;area.replaceChildren();back=prev;tag.hidden=true;
  const panel=document.createElement(type==='nav'?'nav':'div');panel.className=type;
  if(type==='wheel')panel.id='spinner';
  if(head){let h=document.createElement('h2');h.textContent=head;panel.append(h);let p=document.createElement('p');p.textContent=body;panel.append(p)}
  const wrap=head?document.createElement('div'):panel;if(head){wrap.className='buttons';panel.append(wrap)}
  if(prev)opts.push(['戻る',prev,'back']);
  fillButtons(wrap,opts,type,version);area.append(panel);focus(0)
 }
 function modal(h,d,a,prev){render('pane',h,d,a,prev);const p=area.firstChild;if(!a.length||a.length===1&&prev){p.classList.add('record');p.scrollTop=0}}
 function story(h,d,a){render('dialog',h,d,a)}
 
 function blank(){generation++;area.replaceChildren();buttons=[];locked=true;back=null}
 function home(){
  if(checkHearts(home))return;
  updateCar();view.mode('normal');view.setFocus();hud();
  render('nav','','',[['ルーレット',()=>wheel(false)],['カード',cards],['ステータス',status],['その他',settings]])
 }

 const ageText=()=>Math.floor(s.age)+'歳'+(s.age<65&&s.mode!=='quick'?(s.age%1?' 後半':' 前半'):'');
 const salary=()=>s.age>=65?'平均 '+yen(B.rate(s))+'（ルーレット）':B.variable(s)?'出目 × '+yen(B.rate(s)):yen(B.rate(s));
 function stamp(title){s.milestones.push(Math.floor(s.age)+'歳　'+title)}
 // Four short steps, using the same focus loop for mouse, buttons and pads.
 function setupStep(step,title,hint,opts,prev){
   render('setupScreen','', '',opts,prev);
   const screen=area.firstChild,box=panelClass('','setupBox phase'+step),rail=panelClass('','steps6'),main=panelClass('','stepContent'),foot=panelClass('','stepFoot');
   for(const [i,name] of ['人数','キャラクター','操作・CPU','プレイ時間'].entries()){
     const tab=panelClass('','stepTag'+(step===i?' now':i<step?' passed':''));
     tab.append(panelClass(i<step?'✓':String(i+1)),name);rail.append(tab)
   }
   const controls=[...screen.children];
   for(const b of controls)(b.matches('.forward,.back,.extra6')?foot:main).append(b);
   box.append(rail,panelClass(title,'stepTitle'),panelClass(hint,'stepHint'),main,foot);
   screen.append(box);return {box,main,foot,controls}
 }
 function makeCrew(count){
   while(roster.length<count){
     const color=T.colors.findIndex((_,i)=>roster.every(r=>r.color!==i)),i=roster.length,preset=[0,6,2,8,4,10][i];
     roster.push({player:{preset,name:Cast.names[preset],sex:preset<6?'男':'女',custom:null},cpu:!!i,color,type:3,pad:i})
   }
   roster.length=count
 }
 function modes(){
   roster=[];selectedMode='full';numbers()
 }
 function numbers(){
   const opts=Array.from({length:6},(_,i)=>[(i+1)+'人',()=>{makeCrew(i+1);seatDetail(0)},'howMany']);
   const {main}=setupStep(0,'何人で遊ぶ？','CPUも合わせた人数を選んでください。1人旅もできます。',opts,welcome);
   [...main.children].forEach((b,i)=>{
     const cast=panelClass('','tinyCrew');
     for(let j=0;j<=i;j++){
       const id=[0,6,2,8,4,10][j];cast.append(face(Art.pictures[Art.reg.heads[id].id]))
     }
     b.prepend(cast);b.style.setProperty('--tint',T.colors[i])
   });
   focus(Math.max(0,roster.length-1))
 }
 function seatDetail(i,selected=0){
   const seat=roster[i],p=seat.player,again=n=>seatDetail(i,roster.length+n);
   function load(id){
     if(p.name===Cast.names[p.preset])p.name=Cast.names[id];
     p.preset=id;p.custom=null
   }
   const opts=roster.map((r,k)=>[(k+1)+'P',()=>seatDetail(k),'avatarTab'+(i===k?' chosen':'')]);
   opts.push([p.sex==='男'?'男性':'女性',()=>{p.sex=p.sex==='男'?'女':'男';load(p.preset%6+(p.sex==='女'?6:0));again(0)},'swap6'],
     ['顔を変える',()=>{load((p.preset+1)%6+(p.sex==='女'?6:0));again(1)},'swap6'],
     ['車の色',()=>{const n=(seat.color+1)%6,other=roster.find(p=>p.color===n);if(other)other.color=seat.color;seat.color=n;again(2)},'swap6 paint6'],
     ['おまかせ',()=>{p.custom=Object.fromEntries(Cast.parts.map(([k,,v])=>[k,T.rand(v.length)]));again(3)},'swap6'],
     ['細かく作る',()=>choose(i),'swap6 fine6'],
     ['操作・CPUへ  ›',()=>controlsStep(),'forward']);
   const {main,controls}=setupStep(1,'主人公をつくろう','上の顔を選ぶと、その人の名前や見た目を変えられます。',opts,numbers);
   const strip=panelClass('','avatarStrip'),preview=panelClass('','hero6'),fields=panelClass('','inputs6');
   main.style.setProperty('--tint',T.colors[seat.color]);main.replaceChildren(strip,preview,fields);
   controls.slice(0,roster.length).forEach((b,k)=>{
     const other=roster[k];b.prepend(face(Cast.actor(other.player,0,true)));b.style.setProperty('--tint',T.colors[other.color]);strip.append(b)
   });
   const photo=face(Cast.actor(p,0,true));
   preview.append(photo,panelClass((i+1)+'P　'+(seat.cpu?'CPU':'プレイヤー'),'who6'));
   const label=document.createElement('label'),field=document.createElement('input');
   field.maxLength=6;field.autocomplete='off';field.value=p.name;field.onfocus=()=>field.select();
   field.oninput=()=>{p.name=field.value.trim()||Cast.names[p.preset]};
   field.onblur=()=>{field.value=p.name};
   label.append('名前',field);fields.append(label,...controls.slice(roster.length,roster.length+5));
   const paint=fields.querySelector('.paint6');paint.prepend(panelClass('','ink6'));
   focus(selected||i)
 }
 function controlsStep(which=0){
   const taken=new Set(roster.filter(r=>!r.cpu&&r.manualPad).map(r=>r.pad));
   let nextPad=0;
   for(const r of roster)if(!r.cpu&&!r.manualPad){
     while(taken.has(nextPad))nextPad++;
     r.pad=nextPad++;
   }
   const humans=roster.filter(p=>!p.cpu).length;
   const opts=roster.map((r,i)=>[r.cpu?'CPU':'人',()=>{r.cpu=!r.cpu;controlsStep(i)},'switch6']);
   opts.push([humans?'全員をCPUに':'全員を人に',()=>{roster.forEach(r=>r.cpu=!!humans);controlsStep()},'extra6'],
      ['接続・ボタン登録',()=>padMenu(controlsStep),'extra6'],['プレイ時間へ  ›',()=>durationStep(),'forward']);
   const {main,box,controls}=setupStep(2,'誰が操作する？','名前を押すと「人」と「CPU」が切り替わります。マウスやキーボードも使えます。',opts,()=>seatDetail(0));
   const signal=panelClass('','padStatus');main.before(signal);
   const update=()=>{
     if(!box.isConnected)return;
     const live=pads(),ready=live.filter((_,j)=>mappings[LifePads.key(live,j)]).length;
     signal.textContent='コントローラー　'+live.length+'台接続　／　'+ready+'台登録　・　'+(shared?'共用':'個別')+'　　Joy-Conのボタンを押すと接続を確認できます。';
     main.querySelectorAll('.padSeat').forEach((b,j)=>b.textContent=roster[j].cpu?'自動操作':shared?'共用':('パッド '+(roster[j].pad+1)+(live[roster[j].pad]?' 接続':' 未接続')));
     setTimeout(update,650)
   };
   roster.forEach((r,i)=>{
     const row=panelClass('','seatLine');main.append(row);
     const b=controls[i];b.style.setProperty('--tint',T.colors[r.color]);b.prepend(face(Cast.actor(r.player,0,true)),panelClass((i+1)+'P　'+r.player.name));b.classList.toggle('isCPU',r.cpu);
     const pad=document.createElement('button');pad.className='go padSeat';pad.disabled=r.cpu;pad.onclick=()=>padMenu(()=>controlsStep(i),r);
     if(!r.cpu){const j=buttons.length;buttons.push(pad);pad.onpointermove=()=>focus(j)}
     row.append(b,pad)
   });update();focus(which)
 }
 function timeFor(id){
   const people=roster.filter(p=>!p.cpu).length;
   const seconds=({full:155,short:119,quick:59})[id]*(people*17+(roster.length-people)*[13,6,1.4][modeSpeed])+90;
   const mins=Math.max(5,Math.round(seconds/300)*5);
   return '約'+(mins>=60?Math.floor(mins/60)+'時間':'')+(mins%60?mins%60+'分':'')
 }
 function durationStep(which=0){
   const modes=Object.keys(B.modes);
   const opts=modes.map((id,i)=>[B.modes[id][0],()=>{selectedMode=id;durationStep(i)},'course6'+(selectedMode===id?' chosen':'')]);
   opts.push(['CPU速度　'+speeds[modeSpeed],()=>{cycleSpeed();durationStep(3)},'extra6']);
   if(selectedMode!=='full')opts.push(['得意分野を選ぶ',()=>strengths(),'extra6']);
   opts.push(['この内容で出発！',()=>resume?modal('新しい冒険を始めますか？','第9版で保存中の前回の記録を上書きします。',[['出発する',depart]],durationStep):depart(),'forward']);
   const {main}=setupStep(3,'どのくらい遊ぶ？',roster.length+'人での目安です。読む速さや出目で変わります。途中で保存して中断できます。',opts,controlsStep);
   [...main.children].forEach((b,i)=>{
     const id=modes[i],pic=face(Art.pictures[['elementary','office','beach_sunset'][i]]);
     b.setAttribute('aria-pressed',String(id===selectedMode));
     b.prepend(pic);b.append(panelClass(timeFor(id),'hours6'),panelClass(['0歳から学校生活も満喫','18歳から進路を選ぶ','18歳から速いペースで'][i],'courseHint'));
   });focus(which)
 }
 function strengths(){
   modal('18歳の得意分野','各プレイヤーの名前を選んで変更できます。',roster.map((r,i)=>[r.player.name+'　'+B.types[r.type][0],()=>{
     modal('得意分野を選ぼう',r.player.name,B.types.map(([name,...v],t)=>[name+'　'+v.map((x,k)=>B.attrs[k]+grades[B.grade(x)]).join('　'),()=>{r.type=t;strengths()}]),strengths)
   }]),()=>durationStep(4));area.firstChild.classList.add('menuList')
 }

// CPU players drive the same buttons, movement and reports as people.
 let sharedNotice=false,shownTurn='',autoPress=false,paused=false,cpuTimer=0,cpuGate=null;
 const cpuPlaying=()=>!!(!sharedNotice&&match&&match.stage!=='results'&&s?.cpu);
 const pace=ms=>cpuPlaying()?Math.max(30,ms*[1,.54,.116][modeSpeed]):ms;
 // Swap the whole scene at full opacity, including the board and HUD.
 // Nested changes (for example, a payday leading to a wheel) share a single fade.
 let changing=false,atBlack=false;
 function dissolve(swap){
   if(atBlack)return swap();
   if(changing){
     const token=generation;
     requestAnimationFrame(()=>{if(generation===token)dissolve(swap)});return
   }
   if((cpuPlaying()&&modeSpeed===2)||matchMedia('(prefers-reduced-motion: reduce)').matches||!Element.prototype.animate)return swap();
   changing=true;
   const veil=panelClass('','sceneVeil');
   veil.setAttribute('aria-hidden','true');document.body.append(veil);
   const out=pace(170),inside=pace(55),enter=pace(215);
   const cover=veil.animate([{opacity:0},{opacity:1}],{duration:out,easing:'ease-in',fill:'both'});
   cover.finished.catch(()=>{}).then(()=>{
     atBlack=true;
     try{swap()}finally{
       atBlack=false;
       const reveal=veil.animate([{opacity:1},{opacity:0}],{duration:enter,delay:inside,easing:'ease-out',fill:'both'});
       reveal.finished.catch(()=>{}).then(()=>{veil.remove();changing=false})
     }
   })
 }
 function syncCPU(){
   document.body.dataset.speed=modeSpeed;let dock=el('controlCPU');
   if(!cpuPlaying()){dock?.remove();return}
   if(!dock){
     dock=panelClass('','');dock.id='controlCPU';
     const who=panelClass('',''),speed=document.createElement('button'),pause=document.createElement('button'),exit=document.createElement('button');
     const wrap=fn=>ev=>{ev.currentTarget.blur();fn()};
     speed.onclick=wrap(()=>{cycleSpeed();syncCPU();if(!paused)cpuGate?.()});
     pause.onclick=wrap(pauseCPU);
     exit.onclick=wrap(()=>{
       if(!paused||locked)return;
       try{resume=JSON.parse(localStorage.getItem(key))}catch{}
       if(!resume)return;
       cpuGate=null;clearTimeout(cpuTimer);disc.hidden=true;document.body.classList.remove('spin');el('spinStage')?.remove();spin=false;cancelAnimationFrame(frame);welcome()
     });
     dock.append(who,speed,pause,exit);document.body.append(dock)
   }
   const [who,speed,pause,exit]=dock.children;
   who.textContent=s.player.name+'　CPU';speed.textContent=speeds[modeSpeed]+' ›';pause.textContent=paused?'▶ 再開':'Ⅱ 停止';exit.textContent='中断';exit.hidden=!paused||locked||!storage;
 }
 function pauseCPU(){
   paused=!paused;syncCPU();
   if(paused)clearTimeout(cpuTimer);else cpuGate?.()
 }
 function cpuIndex(){
   const list=buttons.map(b=>b.textContent),idx=t=>list.findIndex(v=>v.startsWith(t));
   const menu=area.querySelector('[data-plan]');
   if(menu)return Number(menu.dataset.plan);
   const title=area.querySelector('h2')?.textContent||'';
   if(area.querySelector('nav'))return planCard()?1:0;
   if(area.querySelector('.jobs')){
     const job=T.bestJob(s);
     return buttons.findIndex(b=>b.querySelector('.profession')?.textContent===job.name)
   }
   if(area.querySelector('.houseShop')){
     return Math.max(0,T.homePlan(s)-1)
   }
   if(area.querySelector('.directory')){
     return Object.keys(s.contacts).map(Number).indexOf(T.partnerPlan(s))
   }
   if(area.querySelector('.forks')){
     const road=tiles[s.pos].roads[1];
     return Number(T.takeRoad(s,road))
   }
   if(title==='卒業後の進路')return Number(T.wantsCollege(s));
   if(title==='放課後はどう過ごす？')return T.rand(buttons.length);
   const proposal=idx('プロポーズ');
   if(proposal>=0){
     const rate=Number(list[proposal].match(/\d+/)[0]);
     return T.readyToPropose(s,rate)?proposal:0
   }
   if(idx('海の見えるホテル')>=0&&s.cash>=600)return idx('海の見えるホテル');
   if(idx('レストランで食事')>=0&&s.cash>=100)return idx('レストランで食事');
   if(idx('保険なし')>=0&&s.style==='冒険')return idx('保険なし');
   return 0
 }
 function scheduleCPU(version){
   clearTimeout(cpuTimer);cpuGate=null;syncCPU();
   if(!cpuPlaying()||!buttons.length)return;
   let selected=null;
   cpuGate=()=>{
     clearTimeout(cpuTimer);
     if(paused||generation!==version||!cpuPlaying())return;
     const decision=buttons.length>1&&!area.querySelector('#spinner');
     const delay=selected===null?(decision?570:area.querySelector('#spinner')?460:area.querySelector('.broadcast')?2550:1630):(decision?860:90);
     cpuTimer=setTimeout(()=>{
       if(version!==generation||paused||!cpuPlaying())return;
       if(changing){cpuGate();return}
       if(selected===null){
         const j=cpuIndex();selected=buttons[j]&&!buttons[j].matches('.back')?j:0;
         focus(selected);cpuGate();return
       }
       const target=buttons[selected];
       if(!target||!target.isConnected)return;
       cpuGate=null;autoPress=true;
       try{target.click()}finally{autoPress=false}
     },pace(delay))
   };
   queueMicrotask(()=>{if(generation===version)cpuGate?.()})
 }
 function castLine(order=false){
   const cast=panelClass('','castLine');
   const people=order?match.order.map(id=>match.players[id]):match.players;
   people.forEach((p,i)=>{
     const stand=panelClass('','castStand');stand.style.setProperty('--tint',T.colors[p.color]);stand.style.setProperty('--j',i);
     stand.append(face(Cast.actor(p.player,0,false,p.age<1?{age:2}:p)),panelClass((order?(i+1)+'番　':'')+p.player.name));
     cast.append(stand)
   });return cast
 }
 function backdrop6(){
   const layer=panelClass('','showLights');
   layer.append(face(Art.pictures.stage,'venue'));
   for(const turn of [-32,-17,17,32]){
     const light=panelClass('','spot6');light.style.setProperty('--angle',turn+'deg');layer.append(light)
   }
   return layer
 }
 function message6(node,text){
   const speech=panelClass('','newsBox'),body=panelClass('','newsText');
   if(typeof text==='string')body.textContent=text;else body.append(...text);
   const b=node.querySelector('button');speech.append(body,b);
   speech.onclick=e=>{if(!e.target.closest('button'))b.click()};node.append(speech)
 }
 function studioNews(...args){dissolve(()=>showNews(...args))}
 function showNews(title,text,done,host=0,button='次へ',order=false,individual=false){
   sharedNotice=!individual&&!onlyCPU();
   render('broadcast','','',[[button,()=>dissolve(()=>{sharedNotice=false;done()})]]);
   const screen=area.firstChild;
   if(order)text=match.order.map(id=>{const p=match.players[id];return p.player.name+'　'+p.lots.join(' → ')}).join('　／　')+'\n出目の数だけ進みます。青い給料日では必ずストップ！';
   const studio=panelClass('','emcee6'),headline=panelClass(title,'newsTitle');
   studio.append(face(Cast.host(host),'host6'),headline,castLine(order));
   screen.append(backdrop6(),studio);message6(screen,text);
   if(individual)screen.querySelectorAll('.castStand').forEach((st,i)=>st.classList.toggle('dim',i!==s.id));
   const g=generation;
   readyAt=performance.now()+pace(750);
   setTimeout(()=>{if(generation===g)chime()},pace(355))
 }
 function openShow(){
   const multiple=match.players.length>1;
   const go=()=>{match.stage=multiple?'order':'play';save();advance()};
   studioNews('冒険の島へようこそ！','司会のひなたです！ 島をめぐって、所持金・住宅・お宝・表彰の合計で優勝を目指しましょう。'+(multiple?'\nまずはこのステージで、出発の順番を決めます。大きな目が出た人からスタートです！':'\nルーレットの数だけ進みます。青い給料日では必ずストップ！　さあ、出発しましょう。'),go,0,multiple?'順番を決める':'出発する')
 }
 function noticePages(news,next){
   const show=i=>statusSheet8(s,()=>i<news.length-1?show(i+1):next(),{message:news[i]});dissolve(()=>show(0))
 }
 function tileName(k){
   if(k==='h'&&!T.canLove(s)&&s.spouse!=null)return '家族イベント';
   if(k==='p')return s.age>=65?'年金':s.job==null?'お小遣い':'給料日';
   return B.kind[k]
 }
 function checkHearts(done){
   const mode=s.spouse==null?'single':T.canLove(s)?'date':'family',before=s.heartMode||'single';
   if(mode===before)return false;
   s.heartMode=mode;
   const text=mode==='family'?(s.age>=46?'46歳からのハートでは、ご家族との時間を楽しめます！':'今の住まいで迎えられるお子さんの人数が上限に達しました。')+'\nこれからハートに止まると、ご家族でお宝かカードをもらえます。恋愛カードはお休みです。':
   (before==='family'?'新しい住まいで、またお子さんを迎えられます！':'ご結婚おめでとうございます！　これからは配偶者の収入も給料日に届きます。')+'\nハートや恋愛カードで夫婦デートへ。夫婦仲が100％になるとお子さんが誕生します！';
   dissolve(()=>statusSheet8(s,done,{title:mode==='family'?'ハートは家族イベントに！':'ハートは夫婦デートに！',message:text}));return true
 }
 function turnBanner(done){
   blank();syncCPU();const g=generation;
   const screen=panelClass('','handoff'),inner=panelClass('','nextPlayer');
   inner.append(face(Cast.actor(s.player,1,false,s)),panelClass((s.id+1)+'P　'+s.player.name+'さんの番です'),panelClass(s.cpu?'CPU　'+s.style:'プレイヤー','nextRole'));
   screen.append(inner);area.append(screen);tone(650,.15);
   setTimeout(()=>{if(g===generation)dissolve(done)},pace(1030))
 }

 function reportBase(kind,person,next){
   render('report6 '+kind,'','',[['次へ',next]]);
   const node=area.firstChild;node.style.setProperty('--tint',T.colors[person.color]);
   const panel=panelClass('','resultSheet');node.append(panel);
   tone(880,.16);
   return {node,panel}
 }
 function statusSheet8(p,next,{i=-1,delta=0,cash=0,positive=false,title='',message='',count='',button='次へ'}){
     const {node,panel}=reportBase('ability6'+(cash?' ledger8':''),p,next);
     node.querySelector('button').textContent=button;
     const data=panelClass('','reportData'),bar=panelClass('','rankStrip'),name=panelClass(p.player.name,'sheetName');
     if(count)name.append(panelClass(count,'counter6'));
     panel.append(face(Cast.actor(p.player,cash<0&&!positive?5:cash||delta?3:1,false,p),'resultActor'),data);
     const wallet=panelClass('所持金　'+yen(p.cash),'wallet6');
     data.append(name,panelClass(B.position(p),'job6'),bar,wallet);
     p.stats.forEach((v,k)=>{
       const g=B.grade(v),old=k===i?Math.max(0,v-delta):v,prev=B.grade(old);
       const pct=(val,r)=>r===5?100:100*(val-bounds[r])/(bounds[r+1]-bounds[r]);
       const slot=panelClass('','rankUnit'+(i===k?' improved':'')),letter=panelClass(grades[g],'rankLetter');
       letter.style.color=hues[g];
       const track=panelClass('','track6'),fill=panelClass('','');
       fill.style.setProperty('--start',(prev===g?pct(old,prev):0)+'%');fill.style.width=pct(v,g)+'%';
       track.append(fill);slot.append(B.attrs[k],letter,track);bar.append(slot)
     });
     if(cash){
       node.classList.add(cash<0?'paid8':'received8');
       const end=p.cash,prior=end-cash,sign=(cash<0?'−':'＋')+yen(Math.abs(cash));
       const changed=panelClass(sign,'cashDelta8'),balance=panelClass(yen(prior),'balance8');
       const label=panelClass('所持金','small8');
       label.append(panelClass('変更前　'+yen(prior),'before8'));
       wallet.replaceChildren(label,changed,balance);
       const origin=performance.now(),duration=pace(790);
       const animate=t=>{
         if(!node.isConnected)return;
         const v=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.max(0,Math.min(1,(t-origin-pace(210))/duration));
         balance.textContent=yen(end-Math.round(cash*(1-v)**2));
         if(v<1)requestAnimationFrame(animate);
         else wallet.classList.add('posted8')
       };requestAnimationFrame(animate);
       if(Math.abs(cash)>=(p.age<18?35:800))wallet.classList.add('large8');
       message6(node,[panelClass(title,'cashReason8'),'　',panelClass(sign,'amount8'),'\n',message]);
       return
     }
     if(i<0){message6(node,title?[panelClass(title,'cyan6'),'\n',message]:message);return}
     const attr=panelClass(B.attrs[i],'cyan6');
     message6(node,[p.player.name+'さんの',attr,'が上がった！',B.grade(p.stats[i])>B.grade(p.stats[i]-delta)?'\nランクが '+grades[B.grade(p.stats[i]-delta)]+' から '+grades[B.grade(p.stats[i])]+' になった！':''])
 }
 function moneyReports8(rows,next,button='次へ'){
   const show=j=>{
     const row=rows[j];
     if(!row)return next();
     const count=rows.length>1?(j+1)+' / '+rows.length:'';
     statusSheet8(row.p,()=>show(j+1),{...row,count,button:j===rows.length-1?button:'次へ'})
   };
   dissolve(()=>show(0))
 }
 function eventReports(e,r,next){
   if(r.love&&s.friend!==r.beforeLove)return dissolve(()=>heartReport(e.pal,r.beforeLove,s.friend,false,next));
   const gains=r.gains||(r.stat!=null&&r.delta?[{id:s.id,i:r.stat,delta:r.delta}]:[]);
   const show=j=>{
     if(j>=gains.length)return next();
     const {id,i,delta}=gains[j];
     statusSheet8(match.players[id],()=>show(j+1),{i,delta,count:gains.length>1?(j+1)+' / '+gains.length:''})
   };if(gains.length)dissolve(()=>show(0));else next()
 }
 function heartReport(pal,from,to,married,next){
   const {node,panel}=reportBase('affinity6',s,next),data=panelClass('','loveData');
   const star=panelClass('★'.repeat(pal.stars)+'☆'.repeat(3-pal.stars),'gold6');
   data.append(panelClass(pal.name,'sheetName'),panelClass(s.age<18||s.student?pal.club:pal.job,'job6'),star,panelClass('性格　'+pal.trait,'trait6'));
   const heart=panelClass('','heart6'),level=panelClass(from+'％','level6'),row=panelClass('','heartRow');
   heart.innerHTML='<svg viewBox="0 0 104 94"><defs><clipPath id="windowHeart"><path d="M52 90C30 74 4 56 4 30C4 3 35 -4 52 18C69 -4 100 3 100 30C100 56 74 74 52 90Z"/></clipPath><linearGradient id="blush6" x2="0" y2="1"><stop stop-color="#ffbddb"/><stop offset="1" stop-color="#ff2990"/></linearGradient></defs><g clip-path="url(#windowHeart)"><rect width="104" height="94" fill="#322943"/><rect class="levelFill" width="104" height="94" fill="url(#blush6)"/><ellipse cx="27" cy="24" rx="8" ry="6" fill="#fff9"/></g><path d="M52 90C30 74 4 56 4 30C4 3 35 -4 52 18C69 -4 100 3 100 30C100 56 74 74 52 90Z" stroke="white" stroke-width="3" fill="none"/></svg>';
   const caption=panelClass(married?'夫婦仲':'好感度');caption.append(level);row.append(caption,heart);data.append(row);
   const portrait=panelClass('','sweet6');portrait.append(face(Cast.actor(pal,1,true,s)),panelClass('♥　♥ ♥','flutter6'));
   panel.append(data,portrait);
   const fill=heart.querySelector('.levelFill'),origin=performance.now();
   const animate=now=>{
     if(!node.isConnected)return;
     const f=Math.min(1,(now-origin)/pace(860)),v=Math.round(from+(to-from)*(1-(1-f)**3));
     fill.setAttribute('y',90-v*.86);level.textContent=v+'％';
     if(f<1)requestAnimationFrame(animate);
     else if(to===100){heart.append(panelClass('MAX','max6'));chime()}
   };requestAnimationFrame(animate);
   message6(node,[panelClass(pal.name,'cyan6'),married?'さんとの夫婦仲':('さんから'+s.player.name+'さんへの好感度'),to===from?'は満タン！':'が上がった！',
     to===100?(married?'\n家族に新しい仲間が加わった！':s.age>=18?'\n今ならプロポーズは必ず成功！':'\n二人はすっかり仲良し！'):''])
 }
 function giftShow(birth,done){
   if(match.players.length===1)return done();
   const label=birth?'出産祝い':'結婚祝い';
   const amounts=Array.from({length:10},(_,i)=>yen(T.giftValue(birth,i+1)));
   wheel({title:s.player.name+'さんの'+label,note:'ほかの'+(match.players.length-1)+'人から　出目 × '+yen(T.giftValue(birth,1))+'ずつ',money:true,labels:amounts,done:n=>{
     const {others,amount,total}=T.congratulate(match,s,birth,n);hud();
    const rows=others.map(p=>({p,cash:-amount,positive:true,title:label,message:s.player.name+'さんに'+label+'を贈った！'}));
     rows.push({p:s,cash:total,title:label,message:others.length+'人から、それぞれ'+yen(amount)+'のお祝いを受け取った！'});
     moneyReports8(rows,done)
   }})
 }
 function dialText(test,i){
   if(test.money)return '×'+(i+1);
   const t=test.labels[i];return ({合格:'◎',不合格:'×',昇格:'↑',降格:'↓',維持:'＝',解雇:'×'})[t]||t
 }
 function wheelStage(test){
   const screen=panelClass('','spinStage'+(test.order?' drawOrder':'')+(test.pct!=null?' loveSpin':''));
   screen.id='spinStage';disc.before(screen);
   const name=panelClass(test.title,'spinHeading');name.append(panelClass(test.note,'spinNote'));screen.append(name);
   const rows=[];
   if(test.order){
     screen.prepend(backdrop6());
     const left=panelClass('','orderHosts');left.append(face(Cast.host(0),'host6'),castLine(false));screen.append(left);
     left.querySelectorAll('.castStand').forEach((st,i)=>st.classList.toggle('dim',i!==s.id))
   }else{
     const list=panelClass('','payTable');
     for(let i=0;i<10;i++){
       const row=panelClass('','payLine'),begin=10*i+1,end=10*i+10;
       const label=test.pct==null?test.labels[i]:test.pct>=end?'成功':test.pct<begin?'失敗':'成功 '+(test.pct-begin+1)+' ／ 失敗 '+(end-test.pct);
       const symbol=test.pct==null?dialText(test,i):label==='成功'?'◎':label==='失敗'?'×':'◐';
       const icon=panelClass(symbol,'outcomeIcon');icon.style.background=colors[i];
       row.append(icon,panelClass(label,'payout'));list.append(row);rows.push(row)
     }
     screen.append(list)
   }
   let active=-1;
   function highlight(deg){
     const n=((Math.floor((18-deg)/36)%10)+10)%10;
     if(n===active)return;
     rows[active]?.classList.remove('lit');rows[n]?.classList.add('lit');active=n
   }
   highlight(0);
   return {highlight,result(n){
     const selected=test.pct==null?n-1:Math.floor((n-1)/10);
     rows[selected]?.classList.add('hit6');
     if(test.pct!=null)rows[selected].lastChild.textContent=test.labels[n-1];
     screen.classList.add('settled6')
   },close(){screen.remove()}}
 }


 // Start and turn hand-off
 let roster=[],selectedMode='full',modeSpeed=0,music=true,shared=true,mappings={},capture=null;
 const speeds=['通常','高速','超高速'],prefsKey=key+'-prefs';
 try{const p=JSON.parse(localStorage.getItem(prefsKey));if(p){modeSpeed=p.speed??1;music=p.music;volume=p.volume;shared=p.shared;mappings=p.maps||{}}}catch{}
 function keepPrefs(){try{localStorage.setItem(prefsKey,JSON.stringify({speed:modeSpeed,volume,music,shared,maps:mappings}))}catch{}}
 function welcome(){
   match=null;paused=false;sharedNotice=false;syncCPU();document.body.className='landing';view.mode('title');view.setFocus();view.season(0);view.pose(tiles[0]);view.ride(T.colors[0],[],[],true);
   const choices=[];
   if(resume)choices.push([resume.stage==='results'?'前回の決算を見る':'つづきから　'+resume.players.length+'人・第'+resume.round+'周',()=>start(resume)]);
   choices.push(['はじめから',modes],['あそびかた',()=>instructions(welcome)],['設定・コントローラー',settings]);
   render('welcome','','',choices);
   const title=panelClass('','logo');title.innerHTML='<small>島をめぐる一生　<span>第9版　1〜6人・CPU対戦</span></small><b>人生<span>ゲーム</span></b><em>～ 人生は冒険 ～</em>';area.firstChild.prepend(title)
 }
 function instructions(prev){
   modal('島をめぐる一生','灯台に着いたら、所持金・住宅・お宝・表彰を合計。総資産がいちばん多い人が優勝です。\n\n出目の数だけ移動し、青い給料日は必ずストップ。学生時代の分岐では本線で能力を伸ばし、交流通りや恋愛通りで出会いやデートを楽しめます。就職後は星のマスで賞金か特別昇格試験を選べることも！　お小遣いは基本額×出目。基本額は順に、幼児1万、小学生2万、中学生4万、高校生7万、大学生15万円です。\n\n15歳からデート、18歳からプロポーズ、20歳で住宅購入カードを入手。給料日2回目から3回おきにカードショップが開きます（最後の給料日はお休み）。結婚・出産では本人が1回回し、全員から同額のお祝いを受け取ります。支払いで所持金がマイナスになることもあります。\n\nクリックか、矢印で選んで決定。Enter・スペースで進み、Escで戻ります。▼の会話欄を押しても進めます。Joy-Conは設定から登録できます。',[],prev)
 }
 function depart(){
   const profiles=structuredClone(roster),taken=new Set();
   profiles.forEach((p,i)=>{if(taken.has(p.player.name))p.player.name+='・'+(i+1)+'P';taken.add(p.player.name)});
   match=T.create(selectedMode,profiles);resume=null;
   match.stage='opening';
   save();start(match)
 }
 function start(game){
   dissolve(()=>{match=game;roster=[];shownTurn='';paused=false;resume=null;document.body.className='';advance()})
 }
 function updateCar(snap=false){
   T.refresh(s);view.season(s.age,s.noRomance);view.hair(Cast.hair(s.player));view.pose(tiles[s.pos]);
   const family=s.spouse==null?[]:[Cast.hair(Stories.contact(s,s.spouse)),...s.children.map(c=>Cast.hair(c))];
   view.ride(T.colors[s.color],family,match.players.filter(p=>p!==s&&!p.finished&&p.pos!==s.pos).map(p=>[tiles[p.pos],T.colors[p.color]]),snap)
 }
 function bind(p){
   s=p;view.mode('normal');view.setFocus();updateCar(true);document.documentElement.style.setProperty('--player',T.colors[p.color]);
   el('name').textContent=(match.players.length>1?(s.id+1)+'P　':'')+s.player.name;hud()
 }
 function advance(){
   if(match.stage==='results'){syncCPU();settlement();return}
   bind(T.current(match));
   if(match.stage==='opening')return openShow();
   if(match.stage==='order')return orderTurn();
   if(match.stage==='orderDone'){
     const startGame=()=>{match.stage='play';save();advance()};
     studioNews('出発の順番','',startGame,1,'冒険を始める',true);return
   }
   const active=match.players.find(p=>!p.finished),age=active.age;
   if(!match.announced){
     match.announced=true;
     const speech={
       6:['小学校に入学！','小学校へのご入学おめでとうございます！　今日からクイズに挑戦できます。超トラブルマスも登場します。お守りを大切にしてくださいね。','elementary',1],
       12:['中学校に入学！','ご入学おめでとうございます！　さあ、今日から部活を選べます。好きなことを見つけてくださいね！','school',1],
       15:['高校に入学！','高校へのご入学おめでとうございます！　恋愛マスや恋愛カードで、気になる人をデートに誘えるようになりました！','school',1],
       18:['高校卒業　新しい旅立ち','ご卒業おめでとうございます！　進学するか、働き始めるかを選べます。今日からプロポーズもできますよ！','campus',2],
       20:['住まいを選べるようになりました','住宅購入カードをお渡しします。買えるのは一生に一度。どんな暮らしがしたいか、ゆっくり考えてくださいね！','house',3],
       22:match.players.some(p=>p.student)?['大学卒業！','大学生の皆さん、ご卒業おめでとうございます！　医師や宇宙飛行士にも応募できます。就職活動、がんばってくださいね！','campus',2]:null,
       65:['65歳　新しい楽しみ','長い間、お仕事お疲れさまでした！　給料日は年金の日になります。ここからは1手で'+(s.mode==='quick'?'2年':'1年')+'ずつ進みます。','beach_sunset',4]
     }[age];
     if(speech){
       const [title,msg,bg,presenter]=speech;
       studioNews(title,match.players.length===1?s.player.name+'さん、'+msg.replace('皆さんの','あなたの').replace('大学生の皆さん、',''):msg,advance,presenter);return
     }
   }
   const turn=match.round+'-'+s.id;
   if(shownTurn!==turn){shownTurn=turn;if(match.players.length>1||match.round===1)return turnBanner(advance)}
   if(s.finished)return waitAtGoal();
   const news=T.prepare(match,s);
   if(s.age===20||s.age===22)news.splice(0,news.length,...news.filter(x=>!x.startsWith('大学を卒業')&&!x.startsWith('住宅購入カード')));
   const next=()=>{
     if(checkHearts(next))return;
     if(s.prepared)return home();
     if(s.age===12||s.age===15)return clubs();
     if(s.age===18)return paths();
     if(s.age===22&&s.degree&&s.job==null)return jobMenu(false);
     ready()
   };
   if(s.mail?.length){news.push(...s.mail);s.mail=[]}
   if(news.length){noticePages(news,next);return}
   next()
 }
 function onlyCPU(){return match.players.every(p=>p.cpu)}
 function orderTurn(){
   const done=n=>{T.rollOrder(match,n);save();advance()};
   const title=s.player.name+'の順番決め';
   wheel({title,order:true,note:s.lots?'同じ出目の人だけもう一度！':'大きい出目から出発します',labels:Array.from({length:10},(_,i)=>String(i+1)),done})
 }
 function waitAtGoal(){
   const go=()=>wheel({title:'灯台からの便り',money:true,labels:Array.from({length:10},(_,i)=>(i+1)*100+'万'),note:'出目 × 100万円',done:n=>{
     const cash=T.waitPay(s,n);hud();scene({title:'みんなを待ちながら',bg:'port'},{cash,text:'今日も灯台に船がやってきた。港の案内を手伝い、お礼を受け取った。'},[['次へ',finish,'more']])
   }});
   story('灯台からの便り',s.player.name+'さんの番です。全員が到着するまで、毎回追加収入があります。',[['回す',go],['その他',()=>settings(waitAtGoal)]])
 }
 function cycleSpeed(){modeSpeed=(modeSpeed+1)%3;keepPrefs()}
 function settings(prev=match?home:welcome){
   const again=()=>settings(prev);
   const opts=[['CPU速度　'+speeds[modeSpeed],()=>{cycleSpeed();again()}],['音楽　'+(music?'オン':'オフ'),()=>{music=!music;keepPrefs();again()}],['効果音　'+(volume?'オン':'オフ'),()=>{volume=!volume;keepPrefs();again()}],
    ['操作方法',()=>instructions(again)],['コントローラー',()=>padMenu(again)],['クレジット',()=>credits(again)]];
   if(match)opts.push(['中断してタイトルへ',()=>{save();resume=match;welcome()}]);
   modal(match?'一時停止':'設定',match?B.modes[match.mode][0]+' ・ 第'+match.round+'周　'+(storage?'手番ごとに自動保存されます。':'このブラウザには保存できません。'):'設定はこのブラウザに保存されます。',opts,prev);
   area.firstChild.classList.add('settings')
 }
 const pads=()=>{try{return Array.from(navigator.getGamepads?.()||[]).filter(Boolean)}catch{return []}};
 const actions=['決定','戻る','上','右','下','左'];
 let previous=new Map();
 function padMenu(prev,seat=null){
   capture=null;
   const live=pads(),again=()=>padMenu(prev,seat);
   const options=[['操作　'+(shared?'共用':'個別'),()=>{shared=!shared;keepPrefs();again()}]];
   if(!shared&&seat)options.push(['この人のパッド　'+(seat.pad+1),()=>{seat.pad=(seat.pad+1)%6;seat.manualPad=true;again()}]);
   if(!shared&&match)for(const p of match.players.filter(p=>!p.cpu))options.push([p.player.name+'　パッド '+(p.pad+1),()=>{p.pad=(p.pad+1)%6;save();again()}]);
   live.forEach((pad,i)=>{
     const id=LifePads.key(live,i);
     options.push(['パッド '+(i+1)+(mappings[id]?'　登録済み':'　ボタン登録')+'　'+pad.id.slice(0,24),()=>calibrate(id,again)])
   });
   options.push(['接続を確認',again]);
   modal('コントローラー　'+live.length+'台','Joy-Conを片方ずつPCに接続し、どれかのボタンを押して「接続を確認」。横持ちの向きで各パッドを登録します。\n共用はどのパッドでも操作可能。個別はメンバーごとに設定できます。',options,prev);area.firstChild.classList.add('menuList','padSettings8')
 }
 function calibrate(id,prev){
   const bindings={};
   function step(i){
     if(i===actions.length){capture=null;mappings[id]=bindings;keepPrefs();prev();return}
     modal('ボタン登録　'+(i+1)+' / 6','パッドを横に持ち、「'+actions[i]+'」に使うボタンかスティックを一度だけ動かしてください。\n次の入力の前に、いったん手を離してください。',[],()=>{capture=null;prev()});
     capture={id,wait:true,act:signal=>{if(Object.values(bindings).includes(signal))return;bindings[LifePads.actions[i]]=signal;step(i+1)}}
   }
   step(0)
 }
 function poll(){
   const list=pads(),states=new Map();
   let used=false;
   list.forEach((pad,i)=>{
     const id=LifePads.key(list,i),now=LifePads.signals(pad),before=previous.get(id)||new Set();
     states.set(id,now);
     if(used)return;
     if(capture){
       if(capture.id!==id)return;
       if(!now.size)capture.wait=false;
       if(!capture.wait&&now.size===1){used=true;capture.act([...now][0])}
       return
     }
     if(!shared&&!sharedNotice&&match&&!s.cpu&&!area.querySelector('.settings,.padSettings8')&&match.stage!=='results'&&i!==s.pad)return;
     const act=LifePads.pressed(now,before,mappings[id]);
     if(!act||changing)return;if(cpuPlaying()){if(act==='back')pauseCPU();else if(act==='ok'&&paused)pauseCPU();used=true;return}if(locked||performance.now()<readyAt)return;used=true;
     if(act==='ok'){buttons[sel]?.click();return}
     if(act==='back'){fire(back);return}
     if(navigate8(act))return;
     const dir=['left','up'].includes(act)?-1:1;
     if(area.querySelector('.forks'))focus(act==='up'?0:act==='down'?1-sel:Number(tiles[s.pos].turn===dir));
     else{
       const text=area.querySelector('.record .kin,.record .shelf')||area.querySelector('.record p');
       if(text&&text.scrollHeight>text.clientHeight){text.scrollBy(0,dir*text.clientHeight*.72);return}
       focus(sel+dir)
     }
   });
   previous=states;requestAnimationFrame(poll)
 }
 requestAnimationFrame(poll);
 let tune=0,beat=0;
 function audioScene(type){
   const track=type==='ceremony'?3:document.body.classList.contains('landing')||s.age<18?0:s.age<65?1:2;
   if(track!==tune){tune=track;beat=0}
 }
 const tunes=[[523,659,784,0,880,784,659,587,523,0,392,440,523,659,587,0],[440,554,659,740,0,659,554,0,494,587,659,831,740,659,554,0],[392,494,587,0,659,0,587,494,440,523,587,0,523,494,440,0],[523,659,784,1047,0,988,880,784,659,0,784,880,1047,0,784,0]];
 setInterval(()=>{
   if(!music||!ctx||ctx.state!=='running'||document.hidden)return;
   const notes=tunes[tune],step=beat++%64,phrase=Math.floor(step/16);
   const shift=[0,-3,2,0][phrase],freq=notes[step%16]*Math.pow(2,shift/12);if(!freq)return;
   const t=ctx.currentTime,o=ctx.createOscillator(),v=ctx.createGain();o.type='triangle';o.frequency.value=freq/2;
   v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.021,t+.036);v.gain.exponentialRampToValueAtTime(.0001,t+.59);
   o.connect(v);v.connect(ctx.destination);o.start();o.stop(t+.62)
   if(step%4===0){
     const bass=ctx.createOscillator(),v2=ctx.createGain();
     bass.frequency.value=notes[0]/4*Math.pow(2,(shift+(step%8===4?7:0))/12);
     v2.gain.setValueAtTime(.0001,t);v2.gain.exponentialRampToValueAtTime(.019,t+.045);v2.gain.exponentialRampToValueAtTime(.0001,t+1.22);
     bass.connect(v2);v2.connect(ctx.destination);bass.start();bass.stop(t+1.25)
   }
 },325);


 function kidFace(c){
   return Cast.actor({name:c.name,preset:c.age<1?(c.preset<6?0:6):c.preset,sex:c.preset<6?'男':'女'},1,true,{age:c.age})
 }
 function familyPage(){
   const h=T.homes[s.house],income=T.familyPay(s),pal=s.spouse==null?null:Stories.contact(s,s.spouse);
   const brief=h.name+'　子ども '+s.children.length+'人 / 上限 '+h.limit+'人　'+(s.house?(s.insured?'保険あり':'保険なし'):s.bought?'住宅喪失・再購入不可':s.deed?'住宅購入カードあり':'');
   const desc=pal?T.canLove(s)?'夫婦仲 '+s.bond+'％　デートで100％になると子どもを迎えます。':'ハートは家族イベント。お宝やカードがもらえます。恋愛カードは使えません。':s.age<18?'18歳からプロポーズできます。':'恋愛マスやカードから、交友録の相手にプロポーズできます。';
   modal('家族と住まい',brief+'\n'+desc+'\n次の給料日の家族収入　'+yen(income.total),[],status);
   const pane=area.firstChild;pane.classList.add('housePage');const list=panelClass('','kin');
   function relative(src,name,caption,amount){
      const row=panelClass('','kinRow');row.append(face(src),panelClass(name),panelClass(caption),panelClass(amount?yen(amount):'―'));list.append(row)
   }
   if(pal)relative(Cast.actor(pal,1,true,s),pal.name,s.age>=65?'年金':pal.job,income.partner);
   for(const c of s.children)relative(kidFace(c),c.name,c.age+'歳　'+(c.job|| (c.age<6?'幼少期':c.age<12?'小学生':c.age<15?'中学生':c.age<18?'高校生':'大学生')),c.wage);
   pane.querySelector('.buttons').before(list)
 }
 function houseArt(id){
   const el=panelClass('','modelHome h'+id);
   const colors=['','#439cca','#e76544','#5c85c8','#3f8391','#6d60bb'];
   const roof=colors[id],levels=id===1?4:id<4?2:3,w=[0,136,142,156,166,176][id];
   let walls='';
   for(let i=0;i<levels;i++){
     const y=118-i*26;
     walls+='<g class="floor" style="animation-delay:'+i*.1+'s"><rect x="'+(110-w/2)+'" y="'+y+'" width="'+w+'" height="27" rx="2" fill="'+(i%2?'#ffe7b0':'#fff8e4')+'" stroke="#915038" stroke-width="1.6"/>';
     for(let j=-2;j<=2;j++)walls+='<rect x="'+(101+j*26)+'" y="'+(y+5)+'" width="18" height="'+(!i&&!j?22:15)+'" rx="2" stroke="#63473a" stroke-width="2" fill="'+(!i&&!j?'#b66144':'#73d5ed')+'"/>';
     walls+='</g>'
   }
   const top=144-levels*26;
   el.innerHTML='<svg viewBox="0 0 220 160" aria-hidden="true"><ellipse cx="110" cy="145" rx="103" ry="13" fill="#007a6380"/>'+walls+
     '<g class="floor" style="animation-delay:'+levels*.1+'s"><path d="M20 '+top+'h180l-28 -28H48z" fill="'+roof+'" stroke="#433957" stroke-width="3"/>'+(id>2?'<path d="M72 '+top+'h76l-38 -34z" fill="#fff6db" stroke="#433957" stroke-width="3"/><circle cx="110" cy="'+(top-11)+'" r="6" fill="#487883"/>':'')+(id===5?'<g stroke="#483651" stroke-width="2.2" fill="#fff2ce"><path d="M32 145V48h23v97M165 145V48h23v97"/><path fill="#655bc4" d="M25 52L44 18L63 52ZM157 52L176 18L195 52Z"/><path fill="#8bcae6" d="M39 56h10v22H39zM171 56h10v22h-10z"/></g>':'')+'</g><g fill="#46b26c" stroke="#166965" stroke-width="2"><circle cx="21" cy="129" r="17"/><circle cx="201" cy="132" r="14"/></g></svg>';
   return el
 }
 function houseMenu(){
   const rows=T.homes.slice(1);
   modal('どこで暮らす？　所持金 '+yen(s.cash),'購入は一生に一度。決算では購入額の120％で評価されます。\n選ぶと保険と費用の内訳を確認できます。',rows.map((h,i)=>[h.name,s.cash>=h.price?()=>confirmHome(i+1):null,'houseChoice']),cards);
   const pane=area.firstChild;pane.classList.add('houseShop');
   pane.querySelectorAll('.houseChoice').forEach((b,i)=>{
     const h=rows[i];b.prepend(houseArt(i+1));b.append(panelClass(yen(h.price),'estimate'),panelClass(s.age<46?'子ども '+h.limit+'人まで':'決算 '+yen(h.value),'trait'))
   })
 }
 function confirmHome(id){
   const h=T.homes[id];
   function complete(insured){
     if(!T.buy(s,id,insured))return;
     hud();chime();save();
     scene({title:'わが家の完成！',bg:'house',mood:3,text:'新しい'+h.name+'の鍵を受け取った。玄関の扉を開けると、まっさらな床に日差しがいっぱいに広がっていた。\n'+(insured?'保険に加入した。':'保険には入らなかった。')+(s.age<46?'　子どもは'+h.limit+'人まで迎えられる。':'')},null,[['次へ',()=>moneyReports8([{p:s,cash:-(h.price+(insured?h.cost:0)),title:'住宅購入',positive:true,message:h.name+(insured?'の購入費と保険料を支払った。':'の購入費を支払った。')}],home),'more']]);
     const win=area.querySelector('.window');win.append(houseArt(id));
     const group=panelClass('','household');
     if(s.spouse!=null)group.append(face(Cast.actor(Stories.contact(s,s.spouse),3,true,s)));
     for(const c of s.children)group.append(face(kidFace(c)));win.append(group);celebrate(win)
   }
   modal(h.name+'　'+yen(h.price),(s.age<46?'子ども '+h.limit+'人まで　／　':'')+'決算での評価 '+yen(h.value)+'\n保険料は一度だけ'+yen(h.cost)+'。全壊したときに'+yen(h.refund)+'が戻ります。\n\n全壊すると賃貸に戻り、再購入はできません。今いる子どもは家族に残ります。',[
     ['保険付きで購入　'+yen(h.price+h.cost),s.cash>=h.price+h.cost?()=>complete(true):null],
     ['保険なしで購入　'+yen(h.price),()=>complete(false)]
   ],houseMenu);area.firstChild.classList.add('menuList')
 }
 function askPartner(pal,card,exit){
   const pct=s.contacts[pal.id];
   const date=()=>{const e=Stories.date(s,pal);e.cardVisit=card;e.cancel=()=>askPartner(pal,card,exit);land({k:'h'},e)};
   const propose=()=>{
     if(card)commitLove();
     wheel({title:pal.name+'にプロポーズ',labels:Array.from({length:100},(_,i)=>i<pct?'成功':'失敗'),pct,pick:()=>T.rand(100)+1,note:'好感度 '+pct+'％　／　成功率 '+pct+'％',done:n=>{
       const yes=T.propose(match,s,pal.id,n);
       if(!card)s.history.push(pal.name+'にプロポーズ　'+(yes?'結婚！':'また今度　ピッタリカード入手'));
       if(yes)chime();else{tone(210,.32);hud()}
       scene({title:yes?'ふたりの結婚式':'海辺の帰り道',pal,romantic:true,wedding:yes,bg:yes?'wedding':'beach_sunset',mood:yes?3:5,
        text:yes?'「これからも、ずっと一緒にいよう」\n'+pal.name+'と顔を見合わせて、二人で指輪を交換した。今日から、家に帰るのがもっと楽しみになりそうだ。':'「もう少し、二人で過ごしてから考えてもいい？」\n'+pal.name+'が「次はこれで行きたい場所にぴったり止まろう」とカードをくれた。好感度はそのままだ。'},yes?null:{card:'exact'},[['次へ',()=>yes?giftShow(false,card?cardHome:finish):(card?cardHome:finish)(),'more']]);
       if(yes){
         const win=area.querySelector('.window');win.classList.add('wedding');
         const friends=panelClass('','guests');
         for(const p of match.players.filter(p=>p!==s))friends.append(face(Cast.actor(p.player,3,true,p)));
         for(const id of Object.keys(s.contacts).filter(k=>Number(k)!==pal.id).slice(0,Math.max(0,5-friends.children.length)))friends.append(face(Cast.actor(Stories.contact(s,+id),1,true,s)));
         win.append(friends);celebrate(win)
       }
     }})
   };
   scene({title:pal.name+'に連絡',bg:'cafe',pal,romantic:true,mood:1,text:'待ち合わせの少し前に、'+pal.name+'から「もう着いたよ」と連絡が来た。\n会いたかった顔が、窓の向こうで手を振っている。'},null,[['次へ',()=>showOptions([['デートに誘う',date],['プロポーズ　成功率 '+pct+'％',propose]],exit),'more']])
 }
 function showOptions(opts,prev){
   const box=area.querySelector('.speech');box.querySelector('.continue')?.remove();box.onclick=null;box.classList.add('reading');
   const menu=panelClass('','choose romanceActions');if(prev)opts.push(['戻る',prev,'back']);
   back=prev;fillButtons(menu,opts,'theater',++generation);area.querySelector('.window').append(menu);focus(0);readyAt=performance.now()+250
 }
 function cardHome(){save();home()}
 function marriedDate(card){
   const pal=Stories.contact(s,s.spouse);
   function outing(i){
     if(card)commitLove();
     const before=s.bond,child=T.together(s,i);
     const [where,cost,,bg]=T.trips[i];
     if(!card)s.history.push('夫婦で'+where+(child?'　'+child.name+'が誕生':''));
     hud();chime();
     const after=child?'\n\nそれからしばらくして、わが家に'+child.name+'がやってきた！\n小さな手が、私の指をきゅっと握った。':'';
     scene({title:where,pal,romantic:true,bg},{cash:-cost,headline:child?'家族が増えました！　'+child.name+'が誕生':'夫婦仲　♥ '+s.bond+'％',text:[
       '二人で海辺を歩いた。見慣れたはずの帰り道も、手をつないで歩くと何だか新鮮だ。',
       '一皿ずつ料理を分け合っていたら、最後の一口を二人とも相手のために残していた。',
       '部屋から見える灯台を指さして、初めて会った日のことを話した。窓の外で船の明かりが揺れている。'
     ][i]+after},[['次へ',()=>heartReport(pal,before,child?100:s.bond,true,()=>child?giftShow(true,card?cardHome:finish):(card?cardHome:finish)()),'more']]);
   }
   scene({title:'夫婦の休日',bg:'home',pal,romantic:true,mood:1,text:'「今度の休みは二人で出かけない？」と'+pal.name+'が笑った。どこに行こうかな。\n夫婦仲 '+s.bond+'％　／　100％で子どもが誕生　／　所持金 '+yen(s.cash)},null,[['次へ',()=>showOptions(T.trips.map(([place,cost],i)=>[place+'　'+(cost?yen(cost):'無料'),cost&&s.cash<cost?null:()=>outing(i)]),card?cards:null),'more']])
 }
 function celebrate(win){
   const shower=panelClass('','shower');
   for(let i=0;i<34;i++){
     const leaf=panelClass('','');leaf.style.cssText='left:'+(i*47%100)+'%;background:'+['#ffdf53','#fa708a','#49dfda','#fff8e4'][i%4]+';animation-delay:'+(i*73%853)+'ms;animation-duration:'+(1450+i*19)+'ms';shower.append(leaf)
   }
   win.append(shower)
 }


 // Shared keyboard and controller navigation. The selected offer never spends money.
 function navigate8(key){
   const dir=key.replace('Arrow','').toLowerCase();
   const picker=area.querySelector('.pick8');
   if(picker){picker.direction(dir);return true}
   if(!area.querySelector('.jobs,.rack8,.houseShop'))return false;
   if(!buttons.length)return true;
   const cur=buttons[sel].getBoundingClientRect(),vert=dir==='up'||dir==='down';
   const sign=dir==='left'||dir==='up'?-1:1;
   let winner=-1,score=Infinity;
   buttons.forEach((b,i)=>{
     const box=b.getBoundingClientRect(),dx=box.x+box.width/2-cur.x-cur.width/2,dy=box.y+box.height/2-cur.y-cur.height/2;
     const along=sign*(vert?dy:dx),perp=Math.abs(vert?dx:dy);
     if(along<5||!vert&&perp>cur.height*.65)return;
     const d=along+perp*1.6;
     if(d<score){score=d;winner=i}
   });
   if(winner>=0)focus(winner);
   else if(!vert)focus(sel+sign);
   return true
 }
 function planCard(){
   if(s.used)return '';
   if(s.job===6&&s.age<65&&s.change)return 'change';
   if(T.homePlan(s))return 'deed';
   if(T.canLove(s)&&s.loveCard)return 'loveCard';
   return T.cpuMove(s)?.key||''
 }
 function cardMode(key){
   if(key==='shield')return 'トラブル発生時に使えます';
   if(key==='mentor')return s.age>=65?'退職後は使えません':s.rank===3?'今は最高役職なので、降格はありません':s.job===6?'フリーターの間は昇格試験がありません':'解雇・降格の判定時に使えます';
   if(s.used)return 'この手番はすでにカードを使いました';
   if(key==='change'&&(s.job==null||s.age>=65))return '働いている間だけ使えます';
   if(key==='loveCard'&&!T.canLove(s))return s.age<15?'15歳から使えます':'今は家族イベントの期間です';
   if(key==='express'&&!B.paydayPath(s.pos).length)return '最後の給料日を過ぎました';
   return ''
 }
 function showDeck(market=false,selected=''){
   const stock=market?T.offers(s):Object.keys(T.catalog).filter(k=>s[k]>0).map(key=>({key}));
   const cancel=market?finish:home;
   const rows=stock.map(({key,price})=>{
     const [name]=T.catalog[key],reason=market?s.cash<price?'お金が足りません':'':cardMode(key);
     const act=()=>reason?modal(name+'カード',T.catalog[key][2]+'\n\n'+reason,[['戻る',()=>showDeck(market,key)]]):
       market?confirmBuy(key,price):activate(key);
     return [name,act,'product8']
   });
   rows.push([market?'買わずに進む':'戻る',cancel,'leave8']);
   render('rack8'+(market?' fair8':''),'','',rows);
   back=cancel;
   const root=area.firstChild,shop=panelClass('','shop8'),grid=panelClass('','grid8'),side=panelClass('','look8'),head=panelClass('','shopHead8');
   root.append(shop);
   head.append(panelClass(market?'港のカードショップ':'手持ちのカード','shopName8'),panelClass(s.player.name+'　'+yen(s.cash),'wallet8'));
   const line=panelClass(market?'本日限定 ・ 1枚まで購入できます。使えるのは次の手番から。':'移動前に1枚使えます。お守りは判定時に別で使えます。','help8');
   const stop=buttons.at(-1);
   shop.append(head,line,grid,side,stop);
   const preview=key=>{
     const [name,sign,desc,,,color]=T.catalog[key],price=stock.find(o=>o.key===key)?.price;
     const visual=panelClass('','print8');
     visual.style.setProperty('--card8',color);visual.append(panelClass(sign,'mark8'),panelClass(name));
     const note=market?('手持ち '+s[key]+'枚　'+(price>s.cash?'所持金が足りません':'購入後 '+yen(s.cash-price))):(cardMode(key)||'決定で使い方を確認');
     side.replaceChildren(visual,panelClass(desc,'purpose8'),panelClass(note,'detail8'));
   };
   stock.forEach(({key,price},i)=>{
     const [name,sign,,,,color]=T.catalog[key],b=buttons[i];
     b.style.setProperty('--card8',color);b.classList.toggle('muted8',!!(market?s.cash<price:cardMode(key)));
     b.replaceChildren(panelClass(sign,'gem8'),panelClass(name,'kind8'),panelClass(market?yen(price):'× '+s[key],'price8'));
     b.preview=()=>preview(key);b.onfocus=()=>focus(i);grid.append(b)
   });
   stop.preview=()=>{side.replaceChildren(face(Cast.host(1),'vendor8'),panelClass(market?'買わずに次の手番へ進みます。':'島に戻ってルーレットを回せます。','purpose8'))};
   if(!stock.length)grid.append(panelClass('まだカードを持っていません。'));
   if(cpuPlaying()){
     const key=market?T.cpuBuy(s):planCard(),i=stock.findIndex(o=>o.key===key);
     root.dataset.plan=i<0?stock.length:i
   }
   focus(Math.max(0,stock.findIndex(o=>o.key===selected)))
 }
 function confirmBuy(key,price){
   const [name]=T.catalog[key],again=()=>showDeck(true,key);
   modal(name+'カードを買う？',T.catalog[key][2]+'\n\n代金　'+yen(price)+'　／　手持ち '+s[key]+'枚\n所持金　'+yen(s.cash)+' → '+yen(s.cash-price),[
     ['この1枚を買う',()=>{
       if(!T.purchase(s,key))return again();
       hud();chime();
       scene({title:'港のカードショップ',bg:'port'},{card:key,cash:-price,mood:3,text:'「お買い上げありがとう！」\n受け取ったカードをしまった。次の手番から使えるぞ。'},[['次へ',finish,'more']])
     }]],again)
 }
 function paydayEnd(){
   if(!T.shopDue(s))return finish();
   dissolve(()=>showDeck(true))
 }
 function activate(key){
   if(!s[key]||cardMode(key))return cards();
   if(key==='exact')return pickCell();
   if(key==='loveCard')return openLove(true);
   if(key==='change')return jobMenu(true);
   if(key==='deed')return houseMenu();
   const [name,,desc]=T.catalog[key],again=()=>showDeck(false,key);
   modal(name+'カード',desc+'\n手持ち '+s[key]+'枚',[['1枚使う',()=>{
     if(s.used||!s[key])return;
     if(key==='express'){
       const path=B.paydayPath(s.pos);if(!path.length)return cards();
       s[key]--;s.used=true;return walk(path.length,path)
     }
     s[key]--;s.used=true;
     const e=key==='lesson'?{...Stories.lesson(s),cardVisit:true}:Stories.mapGift(s);
     dissolve(()=>land({k:'g'},e))
   }]],again)
 }
 function pickCell(){
   const paths=B.options(s.pos);
   const candidates=paths.map((path,i)=>{
     const end=tiles[path.at(-1)],k=B.effective(s,end.k),road=path.map(id=>tiles[id].side).find(Boolean)||'';
     return {i,path,end,k,road,alt:!!road&&road!=='本線'}
   });
   let now=0;
   const exit=()=>{view.mode('normal');view.setFocus();showDeck(false,'exact')};
   function go(){
     if(s.used||!s.exact)return exit();
     const path=paths[now];s.used=true;s.exact--;view.setFocus();walk(path.length,path)
   }
   render('pick8','','',[['ここへ進む',go],['戻る',exit]]);
   back=exit;view.mode('pick');
   const body=area.firstChild,footer=panelClass('','pickFoot8'),preview=panelClass('','pickLabel8');
   footer.append(...body.children);body.append(preview);
   const alt=candidates.some(v=>v.alt)&&candidates.some(v=>!v.alt);
   function highlight(i){
     now=i;const p=candidates[now];view.setFocus([p.end.id]);
     preview.textContent='ピッタリ　'+p.path.length+'マス先　・　'+stopLabel(p.end.id);
     candidates.forEach(c=>c.button.classList.toggle('point8',now===c.i))
   }
   for(const line of [false,true]){
     const choices=candidates.filter(c=>c.alt===line);if(!choices.length)continue;
     const bar=panelClass('','pickLine8'),road=choices[0].road;
     bar.append(panelClass(line?road==='恋愛通り'&&!T.canLove(s)?s.age<15?'交流通り':'家族通り':road:'本線'));
     for(const c of choices){
       const icon=document.createElement('button');icon.className='spot8 spot'+c.k;
       icon.textContent=c.path.length+' '+({g:'●',l:'★',p:'給',h:'♥',f:'旗',r:'!',x:'!!'})[c.k];
       icon.title=c.path.length+'マス先の'+tileName(c.k);icon.setAttribute('aria-label',(line?road:'本線')+'　'+icon.title);
       icon.style.gridColumn=c.path.length+1;icon.onclick=()=>fire(()=>{highlight(c.i);icon.blur();focus(0)});
       bar.append(icon);c.button=icon
     }
     body.append(bar)
   }
   const hint=panelClass('← → で距離'+(alt?'　↑ ↓ で道':'')+'を選ぶ　／　決定で移動','pickHint8');
   body.append(hint,footer);
   body.direction=dir=>{
     if(dir==='left'||dir==='right'){
       const steps=candidates.filter(c=>c.alt===candidates[now].alt);
       const a=steps.findIndex(c=>c.i===now);highlight(steps[(a+(dir==='left'?-1:1)+steps.length)%steps.length].i)
     }
     else if(alt){
       const dest=candidates.filter(c=>c.alt!==candidates[now].alt).sort((a,b)=>Math.abs(a.path.length-paths[now].length)-Math.abs(b.path.length-paths[now].length))[0];highlight(dest.i)
     }
     focus(0)
   };
   highlight(cpuPlaying()?T.cpuMove(s)?.index??0:0);
 }


 // Replaying the awards never redraws the winners or adds money a second time.
 function amount(n){
   if(!n)return '0円';
   if(Number.isInteger(n))return yen(n);
   return '約'+yen(Math.round(n))
 }
 function settlement(){
   const result=T.final(match),{rows,rank,honors}=result;
   const art=match.players.map(p=>Cast.actor(p.player,0,false,p));
   const returnTitle=()=>{resume=match;welcome()};
   const steps=['所持金','住宅','お宝','表彰','最終順位'];
   const hasHumans=!onlyCPU();
   function stage(phase,title,desc,buttons,prev){
     render('ceremony','','',buttons,prev);
     const page=area.firstChild,foot=panelClass('','finishBar');foot.append(...page.children);
     const frame=panelClass('','podium'),body=panelClass('','awardBody'),rail=panelClass('','phases');
     steps.forEach((label,i)=>rail.append(panelClass(label,i===phase?'activeStep':i<phase?'doneStep':'')));
     const heading=panelClass(title,'finalTitle');frame.append(rail,heading,panelClass(desc,'subtext'),body,foot);
     page.append(face(Art.pictures.awards,'awardBG'),frame);
     if(phase===3)page.append(face(Cast.host(5),'awardHost'));
     return body
   }
   function row(r,note,value,title='',hot=false){
     const p=r.p,el=panelClass('','finishRow'+(hot?' goldRow':''));el.style.setProperty('--tint',T.colors[p.color]);
     el.append(panelClass(title||((p.id+1)+'P'),'medal'),face(art[p.id]),panelClass(p.player.name,'finalName'),panelClass(note,'rowNote'),panelClass(value,'sum'));return el
   }
   function auto(delay,fn){
     if(hasHumans)return;
     const g=generation;setTimeout(()=>{if(generation===g)fn()},delay)
   }
   function audit(i){
     const titles=['灯台に全員集合！','わが家の価値は？','お宝の鑑定会'];
     const desc=['まずは手元のお金から。合計額は最後に発表します！','残った家は購入額の120％で評価します。','サインは、書いた人がその職業を終えた時の役職で決まります。'];
     const next=()=>i<2?audit(i+1):prize(0);
     const board=stage(i,titles[i],desc[i],[[['住宅の査定へ','お宝の鑑定へ','表彰式へ'][i],next]]);
     for(const r of rows){
       const p=r.p;board.append(row(r,[p.age+'歳でゴール',p.bought&&!p.house?'住宅を失い賃貸へ':T.homes[p.house].name,r.items.length+'枚 ・ サイン'+p.autographs.length+'枚'][i],amount([p.cash,r.home,r.value][i])))
     }
     auto(1800,next)
   }
   function prize(i){
     const award=honors[i],win=award.winners.map(id=>rows[id].p.player.name);
     const board=stage(3,'島の表彰式　'+(i+1)+' / 4','ひとつの賞につき1億円。同率の場合は山分けです。',[]);
     locked=true;
     const masked=panelClass('','slotMask'),strip=panelClass('','slotReel'),left=T.awards.map(a=>a[0]).filter(name=>!honors.slice(0,i).some(h=>h.name===name));
     for(let j=0;j<16;j++)strip.append(panelClass(left[j%left.length]));
     strip.append(panelClass(award.name));masked.append(strip);board.append(masked);
     const g=generation;
     let loops=0;
     const ticker=setInterval(()=>{if(generation!==g||++loops>13){clearInterval(ticker);return}tone(660+loops*18,.045)},106);
     setTimeout(()=>{
       if(generation!==g)return;
       chime();celebrate(area.firstChild);
       board.append(panelClass(award.why+(award.none?'　全員同率！':''),'criteria'),
         panelClass(win.join(' ・ '),'winners'),panelClass((win.length>1?'一人あたり ':'賞金 ')+amount(award.share),'goldSum'));
       const next=()=>i<3?prize(i+1):ranking();
       locked=false;readyAt=performance.now()+240;
       fillButtons(area.querySelector('.finishBar'),[[i<3?'次の賞へ':'順位発表へ',next]],'ceremony',generation);focus(0);auto(1850,next)
     },2240)
   }
   function ranking(){
     const board=stage(4,'最終順位','所持金 ＋ 住宅 ＋ お宝 ＋ 表彰',[]);
     const g=generation;locked=true;
     [...rank].reverse().forEach((r,i)=>{
       setTimeout(()=>{
         if(g!==generation)return;
         const p=r.p;board.prepend(row(r,p.age+'歳　受賞 '+r.prizes.length+'回',amount(r.total),r.place+'位',r.place===1));tone(390+i*87,.25);
         if(i+1===rank.length){
           area.querySelector('.finalTitle').textContent=rank.length===1?'冒険の記録':rank.filter(x=>x.place===1).length>1?'同率優勝！':'優勝　'+rank[0].p.player.name+'！';
           match.shown=true;save();chime();celebrate(area.firstChild);controls()
         }
       },(i+1)*660)
     })
   }
   function controls(){
     locked=false;readyAt=performance.now()+250;
     fillButtons(area.querySelector('.finishBar'),[['一人ずつ詳しく見る',details],['タイトルへ',returnTitle,'back']],'ceremony',generation);focus(0)
   }
   function recap(){
     const board=stage(4,'冒険の記録','所持金 ＋ 住宅 ＋ お宝 ＋ 表彰',[]);
     for(const r of rank)board.append(row(r,r.p.age+'歳　受賞 '+r.prizes.length+'回',amount(r.total),r.place+'位',r.place===1));controls()
   }
   function details(){
     const board=stage(4,'誰の人生を振り返る？','名前を選ぶと、家族や仕事、旅の記録を確認できます。',rank.map(r=>[r.p.player.name,()=>info(r)]),recap);
     const choices=area.querySelectorAll('button:not(.back)');
     rank.forEach((r,i)=>{const b=choices[i];b.classList.add('asRow');b.replaceChildren(row(r,r.p.age+'歳',amount(r.total),r.place+'位'));board.append(b)})
   }
   function info(r){
     const p=r.p,back=()=>info(r);
     const list=(title,lines)=>modal(p.player.name+'　／　'+title,lines.join('\n')||'記録なし',[],back);
     const family=[T.homes[p.house].name+(p.insured?'　保険あり':''),p.spouse==null?'独身':p.wedAge+'歳　'+Stories.contact(p,p.spouse).name+'と結婚',...p.children.map(c=>c.name+'　'+c.age+'歳　'+(c.job||'成長中'))];
     modal(p.player.name+'　'+r.place+'位　'+amount(r.total),'所持金　'+amount(p.cash)+'\n住宅　'+amount(r.home)+'　／　お宝　'+amount(r.value)+'\n表彰　'+amount(r.award)+'　'+(r.prizes.join('・')||'受賞なし')+'\n\n'+p.stats.map((v,i)=>B.attrs[i]+' '+grades[B.grade(v)]).join('　'),[
       ['家族と住まい',()=>list('家族と住まい',family)],
       ['お宝の内訳',()=>list('お宝の内訳',r.items.map(x=>x.name+'　'+amount(x.value)))],
       ['職歴',()=>list('職歴',[...p.career,{id:p.job,rank:p.rank,end:Math.min(65,p.age)}].filter(c=>c.id!=null).map(c=>c.end+'歳まで　'+B.jobs[c.id].name+'　'+B.jobs[c.id].titles[c.rank]))],
       ['年表',()=>list('年表',p.milestones)],
       ['旅の記録',()=>list('旅の記録',p.history.map((h,i)=>(i+1)+'　'+h))]
     ],details)
   }
   if(match.shown)recap();else audit(0)
 }


 function ready(){s.prepared=true;save();home()}
 function clubs(){
   modal('放課後はどう過ごす？',s.club<0?'練習や学校行事を通じて、得意なことを見つけよう。':'中学の選択　'+B.clubs[s.club],
    B.clubs.map((name,id)=>[name,()=>{s.club=id;stamp(B.period(s)+'　'+name);ready()}]))
 }
 function paths(){
   const count=B.entryOdds(s);
   modal('卒業後の進路','知力 '+grades[B.grade(s.stats[0])]+'　／　大学入試の合格率 '+count*10+'％\n大学は学費無料。22歳で卒業し、大卒限定の4職にも応募できます。入試に落ちた場合は、そのまま就職活動へ。',[
    ['就職先を探す',()=>jobMenu(false)],
    ['大学を受験する',()=>exam('大学入試',count,n=>{
       const yes=B.enroll(s,n);stamp(yes?'大学に入学':'大学入試に不合格');
       scene({bg:'campus',title:'大学入試'}, {mood:yes?3:5,headline:yes?'合格！':'不合格',text:yes?'掲示板に自分の番号を発見した！\n春から大学生。広いキャンパスでどんな出会いが待っているだろう。':'何度見直しても、自分の番号はなかった。\n深呼吸して進路室へ。求人票の束を、一枚ずつめくり始めた。'},[[yes?'次へ':'就職活動へ',yes?ready:()=>jobMenu(false)]])
     })]
   ])
 }
 function jobMenu(change,selectedId){
   const rows=B.jobs.slice(0,13).filter(j=>!j.retire||j.retire[0]>s.age);
   const panels=rows.map(j=>{
     const limit=B.chance(s,j),current=change&&s.job===j.id;
     const msg=current?'現在の仕事':j.degree&&!s.degree?'大卒限定':'合格率 '+limit*10+'％';
     return [j.name+'\\n'+msg,()=>jobInfo(j,change)]
   });
   const info=B.attrs.map((a,i)=>a+' '+grades[B.grade(s.stats[i])]).join('　／　');
   modal(change?'どこへ転職する？':'どんな仕事に就こう？',info+'\n初任給の目安を表示中。仕事を選ぶと必要な能力と役職別の給料が分かります。',panels,change?cards:s.age===18&&!s.milestones.at(-1)?.includes('不合格')?paths:null);
   const panel=area.firstChild;panel.classList.add('jobs');
   panel.querySelectorAll('button:not(.back)').forEach((b,i)=>{
     const j=rows[i],picture=new Image(),[name,detail]=b.textContent.split('\\n');
     picture.src=Cast.actor(s.player,0,false,{age:22,job:j.id});picture.alt='';
     const value=j.rates[0]*(j.variable?5.5:1);
      const feature=j.variable?'ルーレット給':'安定した固定給';
      const trait=j.retire?feature+'・'+j.retire[0]+'歳引退':j.id===6?'ルーレット給・昇格なし':feature;
      b.replaceChildren(picture,panelClass(name,'profession'),panelClass(detail,'rate'),
        panelClass('給料 '+(j.variable?'約':'')+yen(value),'estimate'),panelClass(trait,'trait'));
      if(!j.variable)b.classList.add('stable');if(j.retire)b.classList.add('early')
      if(!B.chance(s,j)||change&&s.job===j.id)b.classList.add('inactive8')
   })
   const cursor=rows.findIndex(j=>j.id===selectedId);if(cursor>=0)focus(cursor)
 }
 function jobInfo(j,change){
   const odds=B.chance(s,j),labels=j.titles.map((title,i)=>title+'　'+(j.variable?'出目 × ':'')+yen(j.rates[i])).join('\n');
   const detail=j.id===6?'給料日2回ごとに転職カードが届きます。':(j.degree?'大卒限定　':'')+B.attrs[j.skill]+'　'+'★'.repeat(j.stars)+'　合格率 '+odds*10+'％';
   const extra=j.retire?'\n'+j.retire[0]+'歳で'+B.jobs[j.retire[1]].name+'へ。現役中は昇格50％・維持20％・降格30％。':j.id===6?'':'\n給料日ごとに昇格30％・維持60％・降格10％。';
   const again=()=>jobMenu(change,j.id);
   const reason=change&&s.job===j.id?'現在の仕事です。':j.degree&&!s.degree?'大学を卒業すると応募できます。':!odds?'今は応募条件を満たしていません。':'';
   if(reason)return modal(j.name,reason+'\n\n'+labels+extra,[],again);
   const comparison=change?'\n現在の給料　'+salary()+'\n転職後の初任給　'+(j.variable?'出目 × ':'')+yen(j.rates[0]):'';
   modal(j.name,detail+comparison+'\n\n'+labels+extra+(j.id===6?'':'\n最下位で降格すると解雇、最高役職なら判定はありません。')+'\n\n'+(change?'転職カードを1枚使います。不合格でも今の仕事を続けられます。':j.id===6?'応募すれば必ず採用されます。':'不合格の場合はフリーターから再出発します。'),[
    [change?'転職カードで応募':'この仕事に応募',()=>exam(j.name+'　採用試験',odds,n=>{
       const yes=B.apply(s,j.id,n,change),job=B.jobs[s.job];
       stamp(yes?job.name+'に'+(change?'転職':'就職'):j.name+'に不合格　'+job.name+'へ');
       s.prepared=true;save();hud();
       const body=yes?'届いた封筒には、採用の二文字！\n最初の給料は'+salary()+'。新しい暮らしがいよいよ始まる。':change?'今回は縁がなかった。これまでと同じ職場で、もう少し腕を磨こう。\n今の役職と給料はそのままだ。':'今回は不採用。まずはフリーターとして働こう。\n給料日を2回迎えるたび、転職カードで別の仕事に挑戦できる。';
       scene({bg:'office',title:j.name+'の採用試験',work:true},{headline:B.position(s),mood:yes?3:5,text:body},[['次へ',home,'more']])
     })]],again)
 }
 function choose(seat){
   const entry=structuredClone(roster[seat].player);
   render('create','','',[['この人に決める',()=>{
     entry.name=field.value.trim()||Cast.names[entry.preset];
     roster[seat].player=entry;seatDetail(seat)
   }]],()=>seatDetail(seat));
   const panel=area.firstChild;
   const maker=document.createElement('div');maker.className='maker';
   maker.innerHTML='<section class="paper"><h2>きみの主人公</h2><div class="sample"><img alt=""></div><label>名前<input maxlength="6" autocomplete="off" spellcheck="false"></label><label>性別<select><option value="男">男性</option><option value="女">女性</option></select></label></section><section class="looks"><div class="tabs"><button>12人から選ぶ</button><button>顔をつくる</button></div><div class="faces"></div><div class="pieces"></div></section>';
   panel.prepend(maker);
   const bio=maker.querySelector('.sample img'),field=maker.querySelector('input'),sex=maker.querySelector('select'),tabs=[...maker.querySelectorAll('.tabs button')],list=maker.querySelector('.faces'),pieces=maker.querySelector('.pieces');
   const custom=entry.custom||Cast.defaults();const actions=[...buttons];
   function update(){
     bio.src=Cast.actor(entry);list.hidden=!!entry.custom;pieces.hidden=!entry.custom;
     tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(!!entry.custom))));
     [...list.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===entry.preset)));
     buttons=[...actions,...tabs,...(entry.custom?[]:[...list.children])];focus(Math.min(sel,buttons.length-1))
   }
   function load(i){
     if(!field.value||field.value===Cast.names[entry.preset])field.value=Cast.names[i];
     entry.preset=i;entry.sex=i<6?'男':'女';sex.value=entry.sex;entry.custom=null;update()
   }
   sex.onchange=()=>entry.sex=sex.value;
   for(let i=0;i<12;i++){
     const b=document.createElement('button'),img=new Image();img.src=Art.pictures[Art.reg.heads[i].id];img.alt='';b.append(img,Cast.names[i]);b.onclick=()=>load(i);list.append(b)
   }
   for(const [key,label,values] of Cast.parts){
     const holder=document.createElement('label'),pick=document.createElement('select');
     values.forEach(({name},i)=>pick.add(new Option(name,i)));
     pick.selectedIndex=custom[key];pick.onchange=()=>{custom[key]=Number(pick.value);update()};
     holder.append(label,pick);pieces.append(holder)
   }
   tabs.forEach((b,i)=>b.onclick=()=>{entry.custom=i?custom:null;update()});
   field.value=entry.name;sex.value=entry.sex;sel=0;update()
 }
 function credits(prev=settings){
   modal('素材・クレジット','背景　みんちりえ（みんちり）／ゲームまてりあるず（くらげさん）\n図柄　Delapouite、Skoll、Lorc、Zajkonur（Game-icons.net）\nCC BY 3.0 ／ 表示色・サイズを変更し、台紙と組み合わせています。\n3D表示　Three.js（MIT）',[],prev);
   const links=document.createElement('div');links.className='sources';
   for(const [label,url] of [['Creative Commons BY 3.0','https://creativecommons.org/licenses/by/3.0/'],...Art.credits]){
      const a=document.createElement('a');a.href=url;a.textContent=label;a.target='_blank';a.rel='noopener noreferrer';links.append(a)
   }
   area.querySelector('.pane').append(links)
 }
 function face(src,cls=''){
   const pic=new Image();pic.alt='';pic.src=src;pic.className=cls;return pic
 }
 function status(){
   render('profile','','',[
     ['家族と住まい',familyPage],['交友録　'+Object.keys(s.contacts).length+'人',()=>contacts(false)],
     ['お宝　'+T.count(s)+'枚',treasureBox],['人生の節目',()=>modal('人生の節目',s.milestones.join('\n')||'これからのお楽しみ',[],status)]
   ],home);
   const sheet=area.firstChild,actions=panelClass('','profileNav');actions.append(...sheet.children);
   const head=panelClass('','identity'),person=panelClass('','who');
   person.append(panelClass(ageText()+'　・　'+B.modes[s.mode][0],'overline'),panelClass(s.player.name,'personName'),panelClass(B.position(s),'position'));
   const wallet=panelClass('','wallet');wallet.append(panelClass('所持金','overline'),panelClass(yen(s.cash),'personName'));
   head.append(face(Cast.actor(s.player,0,false,s)),person,wallet);
   const meters=panelClass('','meterRow');
   s.stats.forEach((v,i)=>{
     const g=B.grade(v),p=g===5?100:100*(v-bounds[g])/(bounds[g+1]-bounds[g]);
     const card=panelClass('','meterBox'),bar=panelClass('','meter');
     const width=panelClass('','');width.style.width=p+'%';bar.append(width);
     card.append(panelClass(B.attrs[i],'attr'),panelClass(grades[g],'letter'),bar);meters.append(card)
   });
   const income=s.age>=65?'年金':s.job==null?'お小遣い':'給料';
   const more=s.age>=65?'これからは年金生活':s.job==null?s.club>=0&&!s.student?'放課後　'+B.clubs[s.club]:'給料日には必ずストップ':s.job===6?'転職カードまであと'+(2-s.tenure%2)+'回':s.rank===3?'最高役職に到達！':'次の給料日に昇格判定';
   const summary=panelClass('','careerSummary');summary.append(panelClass(income+'　'+salary()),panelClass(more));
   const log=panelClass('','recent');log.append(panelClass('最近の出来事','overline'));
   const rows=s.history.slice(-3).reverse();if(!rows.length)rows.push('新しい生活の始まり');
   rows.forEach((r,i)=>log.append(panelClass((s.turn-i>0?'第'+(s.turn-i)+'手　':'')+r)));
   sheet.append(head,meters,summary,log,actions)
 }
 function treasureBox(){
   modal('お宝　'+T.count(s)+'枚',T.count(s)?'価値はゴールしてからのお楽しみ！':'まだお宝を見つけていません。',[],status);
   if(!T.count(s))return;
   const shelf=panelClass('','shelf');
   for(const name of new Set(s.items)){
     const row=panelClass('','relic');row.append(face(Art.pictures[Stories.items[name].art]),panelClass(name),panelClass('× '+s.items.filter(x=>x===name).length));shelf.append(row)
   }
   for(const x of s.autographs){const row=panelClass('','relic');row.append(face(Cast.actor(match.players[x.id].player)),panelClass(x.by+'のサイン'),panelClass(B.jobs[x.job].name));shelf.append(row)}
   area.querySelector('.buttons').before(shelf)
 }
 function cards(){showDeck()}
 function contacts(date,card=false,initial=0){
   const people=Object.keys(s.contacts).map(id=>Stories.contact(s,Number(id)));
   if(!people.length){modal('交友録','学校や街で出会った人のことを、ここで振り返れます。',[],status);return}
   const exit=date?()=>openLove(card,true):status;
   let current=initial;
   const invite=()=>{
     const pal=people[current];
     if(s.age>=18){askPartner(pal,card,()=>contacts(date,card,current));return}
     const e=Stories.date(s,pal);
     e.cardVisit=card;e.cancel=()=>contacts(date,card,current);
     land({k:'h'},e)
   };
   const entries=people.map((pal,i)=>[pal.name,()=>{current=i;display(i);if(date)invite()},'personRow']);
   if(date)entries.push(['この人に連絡',invite,'invite']);
   render('directory','','',entries,exit);
   const panel=area.firstChild;panel.ariaLabel=date?'誰に連絡する？':'交友録';
   const grid=panelClass('','book'),left=panelClass('','roster'),right=panelClass('','bio'),bottom=panelClass('','bookActions');
   const quote=panelClass('','quote');
   const roster=Array.from(panel.querySelectorAll('.personRow'));
   left.append(...roster);bottom.append(...panel.children);
   const top=panelClass('','bookTitle');top.append(panelClass(date?'誰に連絡する？':'交友録'),panelClass(s.player.name+'　／　'+ageText()+'　'+yen(s.cash),'owner'));
   grid.append(left,right);panel.append(top,grid,quote,bottom);
   const portraits=people.map(pal=>Cast.actor(pal,0,true,s));
   function display(i){
     const pal=people[i],pct=s.contacts[pal.id],student=s.age<18||s.student;
     const details=panelClass('','bioData');right.replaceChildren(details,face(portraits[i],'guest'));
     details.append(panelClass(pal.name,'guestName'),panelClass('★'.repeat(pal.stars)+'☆'.repeat(3-pal.stars),'stars'),
       panelClass('性格　'+pal.trait,'bioLine'));
     if(student)details.append(panelClass('部活　'+pal.club,'bioLine'));
     else details.append(panelClass('職業　'+pal.job,'bioLine'),panelClass((s.age>=65?'年金　':'給料　')+yen(s.age>=65?[200,500,1000][pal.stars-1]:pal.wage),'bioLine'));
     const love=panelClass('','affection'),heart=panelClass('','heartFill');
     heart.innerHTML='<svg viewBox="0 0 100 92" aria-hidden="true"><defs><linearGradient id="aff" x1="0" x2="0" y1="1" y2="0"><stop offset="'+pct+'%" stop-color="#ff5e96"/><stop offset="'+pct+'%" stop-color="#3d284a"/></linearGradient></defs><path d="M50 86C5 52 3 43 3 28C3 2 34 -6 50 15C66 -6 97 2 97 28C97 43 95 52 50 86Z" stroke="#ffecf3" stroke-width="3" fill="url(#aff)"/></svg>';
     love.append(panelClass('好感度　'+pct+'％'),heart);details.append(love);
     quote.textContent=pal.name+'　「'+pal.voice+'」';
     roster.forEach((b,k)=>{b.classList.toggle('current',i===k);b.setAttribute('aria-pressed',String(k===i))})
   }
   roster.forEach((b,i)=>{
     b.prepend(face(portraits[i]));b.append(panelClass('♥ '+s.contacts[people[i].id]+'％','tinyLove'));
     b.preview=()=>{if(current!==i){current=i;display(i)}};b.onfocus=()=>focus(i)
   });
   display(current);focus(current)
 }
 function commitLove(){
   if(s.used||s.loveCard<1)throw Error('恋愛カードを使えません');
   s.loveCard--;s.used=true
 }
 function openLove(card=false,skip=false){
   if(s.spouse!=null){marriedDate(card);return}
   const known=Object.keys(s.contacts).length,available=12-s.blocked.length;
   const intro={romantic:true,title:card?'恋愛カード':'恋の予感',bg:'home',mood:7,
     text:known?'次の休み、誰かと一緒に出かけたいな。\n気になる人に連絡してみようか。それとも、新しい出会いを探してみようか。':'せっかくの休日だし、今日は少し遠くまで出かけてみよう。\nどんな人に会えるかな？'};
   if(known===available)intro.text='待ちに待った休日。今日は誰を誘ってみようかな？';
   function reveal(){
     const speech=area.querySelector('.speech');speech.querySelector('.continue')?.remove();
     speech.onclick=null;speech.classList.add('reading');
     const menu=panelClass('','choose romanceActions'),opts=[];
     if(known)opts.push(['連絡する',()=>contacts(true,card)]);
     if(known<available)opts.push(['新しい出会いを探す',()=>{
       const e=Stories.introduction(s,Stories.newcomer(s));
       if(card){commitLove();e.cardVisit=true}
       land({k:'h'},e)
     }]);
     if(card){opts.push(['戻る',cards,'back']);back=cards}
     fillButtons(menu,opts,'theater',++generation);area.querySelector('.window').append(menu);
     focus(0);readyAt=performance.now()+230
   }
   scene(intro,null,[['次へ',reveal,'more']]);if(skip)reveal()
 }
 const dial=el('dial'),c=dial.getContext('2d'),colors=['#fc494e','#ff842e','#ffbc1d','#86bd24','#00b78f','#0eafdc','#3168df','#6354c9','#af49cd','#ef4c99'];
 function wheelArt(test){
  c.clearRect(0,0,800,800);c.save();c.translate(400,400);
  if(test?.pct!=null){
    for(let i=0;i<10;i++){
      const start=i*10,win=Math.min(10,Math.max(0,test.pct-start));c.save();c.rotate(i*Math.PI/5);
      for(const [a,b,color,label] of [[0,win,'#e11b64','成功'],[win,10,'#494b85','失敗']]){
        if(a===b)continue;
        c.fillStyle=win===10||!win?colors[i]:color;c.beginPath();c.moveTo(0,0);c.arc(0,0,398,Math.PI*(-.6+a/50),Math.PI*(-.6+b/50));c.fill();
        if(b-a>=4){c.save();c.rotate(Math.PI*((a+b)/100-.1));c.fillStyle='white';c.font='900 '+Math.min(54,9*(b-a))+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(label==='成功'?'◎':'×',0,-321);c.restore()}
      }
      c.rotate(.1*Math.PI);c.fillStyle='white';c.beginPath();c.arc(0,-385,8,0,Math.PI*2);c.fill();c.restore()
    }
  }else for(let i=0;i<10;i++){
   c.save();c.rotate(i*Math.PI/5);c.fillStyle=colors[i];
   c.beginPath();c.moveTo(0,0);c.arc(0,0,398,-Math.PI*.6,-Math.PI*.4);c.fill();
   c.fillStyle='white';c.textAlign='center';c.textBaseline='middle';c.font=test?'1000 '+(test.title.endsWith('昇格試験')?63:test.labels[i].length>4?39:54)+'px sans-serif':'1000 102px Arial';c.fillText(test?(test.title.endsWith('昇格試験')?test.labels[i]:dialText(test,i)):i+1,0,-316,166);
   c.rotate(Math.PI*.1);c.beginPath();c.arc(0,-385,9,0,Math.PI*2);c.fill();c.restore()
  }
  let grad=c.createLinearGradient(0,-230,0,230);grad.addColorStop(0,test?'#fffab2':'#fff');grad.addColorStop(.45,test?'#ffdb42':'#f4fbff');grad.addColorStop(1,test?'#da8202':'#d3ddeb');c.fillStyle=grad;c.beginPath();c.arc(0,0,242,0,Math.PI*2);c.fill();
  for(let i=0;i<10;i++){c.rotate(Math.PI/5);c.fillStyle=colors[i];c.fillRect(-6,169,12,56)}
  c.restore();
 }
 function wheel(test){if(test)return dissolve(()=>showWheel(test));showWheel()}
 function showWheel(test){
  const board=test?wheelStage(test):null;
  disc.hidden=false;document.body.classList.add('spin');view.mode('wheel');wheelArt(test);
  let a=0,last=0,tick=-1;const move=v=>{a=v;dial.style.transform='rotate('+a+'deg)';if(board)board.highlight(a);let n=Math.floor((a+18)/36);if(n!==tick&&spin){tick=n;tone(670,.028)}};
  function loop(t){move(a+Math.min(70,t-(last||t))*(spin?.77:.023));last=t;frame=requestAnimationFrame(loop)}
  frame=requestAnimationFrame(loop);
  function close(){board?.close();disc.onclick=null;spin=false;cancelAnimationFrame(frame);disc.hidden=true;document.body.classList.remove('spin');view.mode('normal')}
  function stop(){
   blank();cancelAnimationFrame(frame);
   const start=a,t=performance.now(),time=pace(test?1950:1020),n=test?.pick?test.pick():T.roll();
   const extra=(test?540:230),sector=test?.pct!=null?(n-.5)*3.6-18:(n-1)*36,dist=extra+((360-sector-(a+extra)%360)%360+360)%360;
   function brake(now){
    const f=Math.min(1,(now-t)/time);move(start+dist*(1-(1-f)**2.35));
    if(f<1){requestAnimationFrame(brake);return}
    spin=false;tone(980,.26);tag.hidden=false;tag.textContent=test?test.labels[n-1]:n;if(board)board.result(n);
    setTimeout(()=>{if(test)dissolve(()=>{close();test.done(n)});else{close();walk(n)}},pace(950))
   }requestAnimationFrame(brake)
  }
  disc.onclick=()=>buttons[0]?.click();
  render('wheel','','',[['回す',()=>{spin=true;render('wheel','','',[['止める',stop]])}]],test?null:()=>{close();home()})
 }
 function hop(a,b,n){
   return new Promise(done=>{let start=performance.now();tag.hidden=false;tag.textContent='あと '+n;
    function step(now){const f=Math.min(1,(now-start)/pace(245));view.pose(a,b,f,Math.sin(Math.PI*f)*.29);
     if(f<1)requestAnimationFrame(step);else{tone(420+(10-n)*44,.075);done()}}
    requestAnimationFrame(step)
   })
 }
 async function walk(n,path=B.track(s.pos,n)){
  blank();view.mode('normal');view.setFocus();
  for(let dest of path){await hop(tiles[s.pos],tiles[dest],n);s.pos=dest;n--}
  const t=tiles[s.pos];view.pose(t);
  if(n>0&&t.roads){
    fork(t,n);return
  }
  arriving({...t,k:B.effective(s,t.k)})
 }
 function fork(t,n){
    const ways=[0,1].map(r=>B.track(t.id,n,r));
    const lanes=[0,1].map(r=>B.track(t.id,Math.max(5,n),r));
    const side=t.roads[1],love=side==='恋愛通り',left=t.turn<0;
    const names=['本線',love&&!T.canLove(s)?(s.age<15?'交流通り':'家族通り'):side],colors=['#1263be',love&&s.age>=15?'#cf175c':side==='波乱の道'?'#b3440d':'#6538ba'];
    const arrows=['↑',left?'←':'→'];
    const sections=[0,1].map(r=>B.track(t.id,80,r).map(id=>B.effective(s,tiles[id].k)));
    const actions=ways.map((p,i)=>[arrows[i]+' '+names[i],()=>walk(n,p),'routeChoice']);
    render('dialog forks','あと '+n+' マス　どちらへ進む？','',actions);
    const panel=area.firstChild;
    buttons.forEach((b,i)=>{
      b.style.setProperty('--path',colors[i]);b.prepend(panelClass(i?'B':'A','routeKey'));
      const k=i?(love&&s.age>=15?'h':side==='波乱の道'?'l':'g'):'g',count=sections[i].filter(x=>x===k).length;
      const studying=love&&s.age>=6&&(s.age<18||s.student);
      const feature=studying?(i?(s.age<15?(hasNewFriend(s)?'出会い重視':'友だち全員と交流済み'):T.canLove(s)?'恋愛重視':'家族重視'):'成長の三択多め'):i&&side==='近道'?'近道':i&&side==='波乱の道'?'星'+count+'・トラブル'+sections[i].filter(x=>x==='r'||x==='x').length:tileName(k)+count+'個';
      b.append(panelClass(tileName('p')+'まで'+sections[i].length+'マス ・ '+feature,'routeHint'),panelClass('今回の到着先　'+stopLabel(ways[i].at(-1)),'landingType'))
    });
    if(left)panel.querySelector('.buttons').classList.add('leftBranch');
    const canvas=document.createElement('canvas');canvas.className='routeOverlay';canvas.ariaHidden='true';area.prepend(canvas);
    const ctx=canvas.getContext('2d');
    function draw(project){
      if(!canvas.isConnected)return;
      const w=innerWidth,h=innerHeight,z=Math.min(devicePixelRatio,2),u=Math.max(11,Math.min(w,h)*.022);
      if(canvas.width!==Math.round(w*z)||canvas.height!==Math.round(h*z)){canvas.width=Math.round(w*z);canvas.height=Math.round(h*z)}
      ctx.setTransform(z,0,0,z,0,0);ctx.clearRect(0,0,w,h);ctx.lineCap='round';ctx.lineJoin='round';
      for(let i of [1-sel,sel]){
        const [x0,y0]=project(t.id),points=lanes[i].map(id=>project(id)),[x1,y1]=points[0];
        const coords=[[x0*.35+x1*.65,y0*.35+y1*.65],...points.slice(0,n)];
        const scale=sel===i?1:.78;
        function line(color,width,dash){
          ctx.beginPath();ctx.moveTo(...coords[0]);for(const pt of coords.slice(1))ctx.lineTo(...pt);
          ctx.strokeStyle=color;ctx.lineWidth=u*width*scale;ctx.setLineDash(dash);ctx.stroke()
        }
        line('#fffffff5',.63,[]);line(colors[i],.39,[]);line('#ffffff',.12,[u*.26,u*.7]);ctx.setLineDash([]);
        const [tx,ty]=coords.at(-1);
        ctx.fillStyle=colors[i];ctx.strokeStyle='#fff';ctx.lineWidth=u*.16;
        ctx.beginPath();ctx.arc(tx,ty,u*.52,0,2*Math.PI);ctx.fill();ctx.stroke();
        const x=x1+(i===1?(left?-1:1)*u*1.7:0),y=y1-(i?1.5:2.6)*u;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x1,y1);ctx.lineWidth=u*.32;ctx.stroke();
        const r=u*(sel===i?1.33:1.14);
        ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.lineWidth=u*.2;ctx.strokeStyle=sel===i?'#ffdf54':'white';ctx.stroke();
        ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 '+(r*1.16)+'px Arial';ctx.fillText(i?'B':'A',x,y+1)
      }
    }
    view.mode('fork');view.setFocus(lanes.map(p=>p.at(-1)));view.guide(draw);
    for(const b of buttons)b.preview=()=>draw(view.project);
    readyAt=performance.now()+380
 }
 function stopLabel(id){
   const lane=B.studyLane(s,id);
   return lane==='meet'&&hasNewFriend(s)?'出会いのイベント':lane==='study'?'成長チャンス':tileName(B.effective(s,tiles[id].k))+'マス'
 }
 function hasNewFriend(p){return Object.keys(p.contacts).length+p.blocked.length<12}
 function arriving(t){
   // A fork is a navigation pause. Only a real stop gets a banner.
   blank();tag.hidden=true;
   const cut=panelClass('','arrival'),sash=panelClass('','sash'),seal=panelClass('','seal');
   const {icon,color}=view.tileArt(t.k);
   cut.style.setProperty('--tile',color);
   const copy=document.createElement('canvas');copy.width=copy.height=256;
   copy.getContext('2d').drawImage(icon,0,0);copy.setAttribute('aria-hidden','true');
   seal.append(copy);
   const title=panelClass(t.k==='f'?'～ ゴール！ ～':'～ '+tileName(t.k)+'マス ～','landingName');
   sash.append(seal,title);cut.append(sash);
   for(const [x,y,size] of [[12,40,1],[19,65,.6],[83,31,.65],[88,58,1.2],[76,69,.5]]){
     const star=panelClass('','glint');
     star.style.cssText='left:'+x+'%;top:'+y+'%;font-size:'+size+'em';cut.append(star)
   }
   const notes={f:[523,659,784,1047],g:[523,659,784],l:[784,988,1175,1568],h:[659,784,988,1318],p:[880,1175,1480],r:[440,330,247],x:[349,247,175,131]};
   area.append(cut);
   const token=generation;
   notes[t.k].forEach((pitch,i)=>setTimeout(()=>{if(token===generation)tone(pitch,.19)},95+i*82));
   setTimeout(()=>{if(token===generation)dissolve(()=>land(t))},pace(960))
 }
 const stats=['知力','体力','魅力'];
 const sizeCaption=()=>{
   const lines=area.querySelector('.lines');if(!lines)return;
   lines.style.fontSize='';
   let size=parseFloat(getComputedStyle(lines).fontSize);
   while(lines.scrollHeight>lines.clientHeight+1&&size>13){size-=.5;lines.style.fontSize=size+'px'}
 };
 addEventListener('resize',sizeCaption);
 function panelClass(title,css=''){
   const node=document.createElement('div');node.className=css;node.textContent=title;return node
 }
 function scene(e,r,actions){
   const text=r?.text||e.text;
   const pages=text.split('\n\n');
   function show(page){
     const final=page===pages.length-1;
     const birth=final&&r?.headline?.startsWith('家族が増え'),bg=birth?'home':r?.bg||e.bg;
     const options=final?actions:[['次へ',()=>show(page+1),'more']];
     if(final&&r?.cash){
       const after=options[0][1],both=e.peers&&r.shared,people=both?[s,...e.peers]:[s];
       const extra=r.item||r.card||r.headline||e.pal||e.child||e.qid!=null||both;
       const report=()=>moneyReports8(people.map(p=>({p,cash:r.cash,title:e.title,positive:!!(r.card||e.romantic||e.child),
         message:extra?(both?'参加した全員の所持金が変わった。':r.card?'カードの代金を支払った。':r.cash<0?'費用を支払った。':'お金を受け取った。'):pages[page]})),after,options[0][0]);
       if(!extra&&options.length===1)return report();
       options[0]=[options[0][0],report,options[0][2]]
     }
     const same=area.querySelector('.window')?.dataset.location===bg;
     render('theater','','',options);
     const stage=area.firstChild;
     if(e.romantic)stage.classList.add('romantic');
     else if(r?.cash<0&&!r.card||e.mood===4)stage.classList.add('trouble8');
     else if(r?.card||r?.item)stage.classList.add('gift8');
     else if(r?.cash>0)stage.classList.add('earn8');
     const wrap=panelClass('','stage'),windowBox=panelClass('','window'),talk=panelClass('','speech'),choices=panelClass('','continue');
     windowBox.dataset.location=bg;
     if(e.title==='夜の天文台'||e.title==='真夜中の録音'||e.title==='鍵はどこへ')windowBox.classList.add('night8');
     if(same)stage.classList.add('continuing');
     choices.append(...stage.children);stage.append(wrap);wrap.append(windowBox,talk);
     const backdrop=new Image();backdrop.src=Art.pictures[bg];backdrop.className='backdrop';backdrop.alt='';windowBox.append(backdrop);
     const badge=panelClass(e.all?'島のニュース':s.player.name+'　／　'+Math.floor(s.age)+'歳','badge');
     const caption=panelClass(birth?'新しい家族':e.title,'caption');windowBox.append(badge,caption);
     function actor(src,cls){
       const shadow=panelClass('',cls),im=new Image();im.src=src;im.alt='';shadow.append(im);windowBox.append(shadow);
     }
     const mood=r?(r.mood||(r.cash<0&&!e.romantic&&!r.card?5:3)):(e.mood||2);
     actor(Cast.actor(s.player,mood,!e.work&&!['office','awards'].includes(bg),e.wedding?{...s,formal:true}:s),'actor mainactor mood'+mood);
     if(e.pal)actor(Cast.actor(e.pal,r?3:1,true,e.wedding?{...s,formal:true}:s),'actor pal');
     if(e.guest)actor(Cast.actor(e.guest.player,3,false,e.guest),'actor pal');
     if(birth){actor(kidFace(s.children.at(-1)),'actor newborn');celebrate(windowBox)}
     if(e.child)actor(kidFace(e.child),e.family?'actor familyKid':'actor pal little');
     if(e.peers){const group=panelClass('','peers');for(const p of e.peers)group.append(face(Cast.actor(p.player,1,true,p)));windowBox.append(group)}
     if(e.host)actor(Cast.host(e.presenter),'actor pal');
     if(r?.signing){
       const autograph=panelClass('','signed');autograph.append(panelClass('★　AUTOGRAPH　★'),panelClass(e.guest.player.name,'signedName'),panelClass(B.jobs[e.guest.job].name));windowBox.append(autograph)
     }
     if(r?.sign){
       const sign=panelClass('','shopsign '+r.sign);sign.innerHTML='<img alt=""><strong>潮風カフェ</strong>';sign.firstChild.src=Art.pictures['prop_sign_'+r.sign];windowBox.append(sign)
     }
     if(!r&&e.prop){const img=new Image();img.src=Art.pictures.prop_chest;img.className='chest';img.alt='宝箱';windowBox.append(img)}
     if(r?.item){
       const item=Stories.items[r.item],card=panelClass('','treasure');
       card.innerHTML='<small>お宝　/　'+item.no+'</small><div><img alt=""></div><strong>'+r.item+'</strong>';
       card.querySelector('img').src=Art.pictures[item.art];windowBox.append(card)
     }
     if(r&&final){
       const strip=panelClass('','reward');
       if(r.headline&&e.qid!=null)strip.append(panelClass(r.headline,r.right?'gain':'loss'));
       if(r.shield)strip.append(panelClass('お守りで無事！','gain'));
       if(r.card){
         const [name,symbol,,,,tint]=T.catalog[r.card];
         const card=panelClass('','actionCard6');card.style.setProperty('--ink',tint);
         card.append(panelClass(symbol),name+'カード');windowBox.append(card);
         strip.append(panelClass(name+'カードを入手！','gain'))
       }
       if(r.headline&&e.qid==null)strip.append(panelClass(r.headline,'gain'));
       if(strip.children.length)windowBox.append(strip);
       if(r.headline?.includes('昇格')||r.headline==='合格！'||r.headline?.includes('社長'))celebrate(windowBox)
     }
     const more=choices.querySelector('.more');
     if(more){
       more.setAttribute('aria-label','次へ');more.textContent='▼';
       talk.classList.add('narration');
       talk.onclick=ev=>{if(!ev.target.closest('button'))more.click()}
     }
     const lines=panelClass(pages[page],'lines');talk.append(lines,choices);
     // Shrink only when Japanese line breaking makes the fixed caption area too short.
     sizeCaption()
   }
   show(0)
 }
 function land(t,special){
   if(t.k==='f'){
     s.history.push('夕映え湖畔に到着');stamp('ゴール');chime();
     const last=match.players.every(p=>p===s||p.finished);
     scene({title:'夕映え湖畔のゴール',bg:'beach_sunset',mood:3,
       text:'夕日に染まる湖の向こうで灯台に明かりがともった。島をめぐった旅も、ここが終点だ。\n'+
         (last?'さあ、旅の思い出を振り返ろう！':'みんなが着くまで灯台を手伝おう。次の番から、出目×100万円のお礼がもらえる。')},
       {headline:Math.floor(s.age)+'歳でゴール！　お宝 '+T.count(s)+'個'},[[last?'決算へ':'次へ',finish,'more']]);
     celebrate(area.querySelector('.window'));return
   }
   if(t.k==='p'){paycheck();return}
   if(t.k==='h'&&!special&&T.canLove(s)){openLove(false);return}
   const run=Stories.begin(s,t,special||T.special(match,s,t)),e=run.event;
   function next(index){
     if(!run.advance(index))return;
     if(run.phase==='action'){if(e.cardVisit&&e.cancel)commitLove();if(e.qid!=null)next();else act();return}
     if(run.phase==='result'){
       const r=run.picked;
       hud();if(r.right===false||r.cash<0&&!r.love)tone(190,.35);else chime();
       const proceed=['次へ',e.cardVisit?()=>{save();home()}:finish,'more'];
       scene(e,r,[['次へ',()=>eventReports(e,r,proceed[1]),'more']])
     }
   }
   function act(){
     const r=run.picked;
     const page=e.options?{...e,text:r.action,bg:r.bg||e.bg,mood:e.mood||1}:e;
     if(e.exam&&r.challenge){
       const take=()=>wheel({title:'特別昇格試験',labels:Array.from({length:10},(_,i)=>i<T.reviewWins?'昇格':'維持'),note:'昇格 '+T.reviewWins*10+'％　維持なら奨励金 '+yen(T.reviewPay),done:n=>next(n)});
       scene(page,null,[['試験へ',take]]);return
     }
     scene(page,null,[['次へ',()=>next(),'more']])
   }
   function reveal(){
     if(run.phase!=='intro'||!run.advance())return;
     const frame=area.querySelector('.window'),speech=area.querySelector('.speech');
     speech.querySelector('.continue').remove();
     speech.onclick=null;speech.classList.add('reading');
     const menu=panelClass('',e.qid!=null?'choose quiz':'choose');
     const opts=e.options.map((r,i)=>[r.label,(r.cost>0&&r.cost>s.cash||r.love&&r.cash&&s.cash+r.cash<0)?null:()=>next(i)]);
     // Keep the text and art in place when the player opens the choices.
     if(e.cancel){opts.push(['戻る',e.cancel,'back']);back=e.cancel}
      fillButtons(menu,opts,'theater',++generation);readyAt=performance.now()+280;
     if(e.romantic)menu.classList.add('romanceActions');
      if(e.question)menu.prepend(panelClass(e.question,'prompt'));
     if(e.pal&&!e.meet)menu.prepend(panelClass(e.pal.name+'　'+'★'.repeat(e.pal.stars)+'　♥ '+s.contacts[e.pal.id]+'％　所持金 '+yen(s.cash),'relation'));
     frame.append(menu);focus(0);if(s.cpu){const plan=T.eventChoice(s,e),j=buttons.findIndex(b=>b.textContent===plan);if(j>=0)menu.dataset.plan=j}
   }
   if(run.phase==='intro')scene(e,null,[['次へ',reveal,'more']]);
   else act()
 }
 function exam(title,count,done){
   wheel({title,labels:Array.from({length:10},(_,i)=>i<count?'合格':'不合格'),note:'合格率 '+count*10+'％',done})
 }
 function paycheck(){
   const retired=s.age>=65,school=s.job==null;
   const title=retired?'年金の日':school?'お小遣いの日':'給料日';
   const bg=retired?'terrace':school?'home':'office';
   const intro='待ちに待った給料日。仕事を終えて、届いたばかりの給与明細を開いた。\n今月は何に使おうかな。まずは振り込みを確認しよう。';
   function receive(n){
     const r=T.pay(s,n);s.history.push(title+'　＋'+yen(r.cash));hud();chime();
     const text=(retired?'年金の振り込みがあった。通帳の数字を見て、これからの楽しみをあれこれ考えた。':school?s.age<1?'貯金箱がチャリンと鳴った。もう一度聞きたくて、そっと手を伸ばしてみた。':'もらったお小遣いを貯金箱に入れた。少しずつ重たくなるのがうれしい。':'報酬が口座に振り込まれた！')+(r.trial?'\n今日は人事評価も届く日だ。どきどきしてきた。':r.card?'\n求人情報と一緒に転職カードが届いた。次の手番から仕事を選び直せる！':s.age<1?'':'\n手元には'+yen(s.cash)+'。次の目的地へ出発しよう。');
     scene({title,bg,work:true},{text:r.partner||r.kids?'本人 '+yen(r.own)+'　配偶者 '+yen(r.partner)+'　子ども '+yen(r.kids)+'\n'+(r.trial?'合計を受け取った。続いて、今期の人事評価だ。':r.card?'家族分も振り込まれ、転職カードも届いた。':'家族みんなの収入が振り込まれた。'):text,cash:r.cash},[r.trial?['昇格試験へ',()=>wheel({title:'昇格試験',labels:Array.from({length:10},(_,i)=>B.prize(s,i+1)),note:B.jobs[s.job].retire?'昇格 50％ ・ 維持 20％ ・ '+(s.rank?'降格':'解雇')+' 30％':'昇格 30％ ・ 維持 60％ ・ '+(s.rank?'降格':'解雇')+' 10％',done:promotion})]:[T.shopDue(s)?'ショップへ':'次へ',paydayEnd,T.shopDue(s)?'':'more']])
   }
   if(B.variable(s))wheel({money:true,title:retired||school?title:B.jobs[s.job].name+'の給料日',labels:Array.from({length:10},(_,i)=>yen(B.income(s,i+1))),note:school&&!retired?'基本額 '+yen(B.rate(s))+' × 出目':retired?'本人分の平均 '+yen(B.rate(s))+'（出目に応じて端数調整）':salary(),done:receive});
   else scene({title,text:intro,bg,work:true},null,[['次へ',()=>receive(1),'more']])
 }
 function promotion(n,decision){
   const fate=B.prize(s,n);
   if(s.mentor&&(fate==='降格'||fate==='解雇')&&!decision){
     modal('仕事のお守りを使う？',fate+'の判定が出ました。1枚使うと、今の仕事と役職を守れます。',[['お守りで役職を守る',()=>promotion(n,'keep')],['使わずに進む',()=>promotion(n,'accept')]]);
     return
   }
   const keep=decision==='keep';
   if(keep)s.mentor--;
   const r=keep?'維持':B.promote(s,n);
   const message={昇格:'努力が実って、新しい役職を任された！',降格:'今回は一つ前の役職に戻ることになった。次の機会に備えよう。',解雇:'仕事を失ってしまった。しばらくはフリーターとして働きながら、次の仕事を探そう。',維持:'今の役職で、もう少し経験を積むことになった。'}[r];
   if(r==='昇格')chime();else if(r!=='維持')tone(196,.35);
   if(r!=='維持')stamp(r+'　'+B.position(s));hud();
   s.history[s.history.length-1]+='　／　試験 '+r;
   scene({title:'昇格試験',bg:'office',work:true},{text:(keep?'仕事のお守りで今の役職を守れた！':message)+'\n次の給料は'+salary()+'。'+(s.rank===3?'最高の役職に到達した！':''),headline:r+'　'+B.position(s),mood:r==='昇格'?3:r==='維持'?1:5},[[T.shopDue(s)?'ショップへ':'次へ',paydayEnd,T.shopDue(s)?'':'more']])
 }
 function finish(){if(checkHearts(finish))return;dissolve(()=>{T.turnEnd(match,s);save();advance()})}
 document.addEventListener('keydown',e=>{
   if(changing){e.preventDefault();return}
   if(cpuPlaying()){if(!e.repeat&&(e.key==='Escape'||e.key===' ')){e.preventDefault();pauseCPU()}return}
   if(e.isComposing||e.repeat||locked||e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.target.matches('input,select,a')){if(e.key==='Escape'||e.key==='Enter')e.target.blur();return}
   if(e.key==='Tab')return;
   if(e.key.startsWith('Arrow')&&navigate8(e.key)){e.preventDefault();if(e.target.matches('button'))e.target.blur();return}
   const long=area.querySelector('.record .kin,.record .shelf')||area.querySelector('.record p');
   if(long&&long.scrollHeight>long.clientHeight&&['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();long.scrollBy(0,(e.key==='ArrowUp'?-1:1)*long.clientHeight*.67);return}
   if(['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Enter',' ','Escape'].includes(e.key))e.preventDefault();else return;
   if(e.key==='Enter'||e.key===' '){const t=performance.now();if(t-lastPress<320)return;lastPress=t}
   if(area.querySelector('.forks')&&e.key.startsWith('Arrow')){
      const dir=tiles[s.pos].turn;
      focus(e.key==='ArrowUp'?0:e.key==='ArrowLeft'?Number(dir===-1):e.key==='ArrowRight'?Number(dir===1):1-sel);
      return
   }
   if(e.key==='Escape')fire(back);else if(e.key==='Enter'||e.key===' ')(e.target.matches("button:focus-visible")&&area.contains(e.target)?e.target:buttons[sel])?.click();else {if(e.target.matches('button'))e.target.blur();focus(sel+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1))}
 });
 Cast.ready.then(()=>{el('load').remove();welcome()}).catch(()=>{el('load').textContent='人物の画像を読み込めませんでした。ファイルを開き直してください。'})
})();

