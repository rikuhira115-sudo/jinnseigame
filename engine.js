'use strict';
const Life = (() => {
  const D=typeof module==='undefined'?LifeData:require('./data.js');
  const E=typeof module==='undefined'?Episodes:require('./stories.js');
  const {jobs,items,stats,partners,homes,projects}=D;
  const GOAL=434, ADULT=96, INTERVAL=24,SPAN=12,PRIZE=10000;
  const money=n=>Number.isInteger(n)&&n>=10000&&n%10000===0?(n/10000)+'億円':n.toLocaleString('ja-JP',{maximumFractionDigits:2})+'万円';
  const signed=n=>(n>0?'＋':'')+money(n);
  const player=s=>s.players[s.turn];
  const job=p=>jobs[p.job];
  const studying=p=>p.track==='college'&&p.age<22;
  const title=p=>p.done?'ゴール':p.age<6?'幼少期':p.age<13?'小学生':p.age<16?'中学生':p.age<19?'高校生':studying(p)?'大学生':p.age<20?(p.track==='work'?'職業体験中':p.track==='travel'?'旅の途中':'進路選び'):p.age>=65?'引退・'+(job(p)?.name||'自由人'):job(p)?.name||'求職中';
  const family=p=>p.married?'既婚'+(p.kids.length?'・子ども'+p.kids.length+'人':''):p.partner>=0?'交際中':'独身';
  const collection=p=>p.items.reduce((sum,id)=>sum+items[id].value,0);
  const base=p=>p.cash+homes[p.home][2]+collection(p);
  const total=p=>(base(p)*60+p.prize)/60;
  const ranking=s=>s.players.slice().sort((a,b)=>total(b)-total(a));
  const awards=[
    ['長生きで賞','歳','sun',p=>p.age],
    ['カード王で賞','枚','cards',p=>p.items.length],
    ['子だくさんで賞','人','people',p=>p.kids.length],
    ['大きなお家で賞','', 'home',p=>p.home],
    ['お仕事がんばったで賞','回','case',p=>p.effort],
    ['ものしりで賞','', 'book',p=>p.skill[0]],
    ['スポーツ王で賞','', 'leaf',p=>p.skill[1]],
    ['人気者で賞','', 'heart',p=>p.skill[2]],
    ['優勝いっぱいで賞','勝','trophy',p=>p.wins],
    ['カード博士で賞','種類','gem',p=>new Set(p.items).size]
  ].map(([name,unit,icon,score],id)=>({name,unit,icon,score,id}));
  function candidates(s){
    return awards.filter(a=>!s.honors.some(h=>h.id===a.id)).map(a=>a.id+1);
  }
  function present(s,n){
    const a=awards[n-1],high=Math.max(...s.players.map(a.score));
    const winners=s.players.filter(p=>a.score(p)===high);
    // Sixtieths of a 万円 keep all possible splits (1–6 winners) exact.
    const units=PRIZE*60/winners.length;
    winners.forEach(p=>{p.prize+=units;log(p,a.name+'　'+money(units/60))});
    const record={id:a.id,winners:winners.map(p=>p.id),score:high,share:units/60};
    s.honors.push(record);
    const recipient=winners.length===s.players.length&&winners.length>1?'全員が同率1位！':winners.map(p=>p.name).join('・')+' が受賞！';
    report(s,'show',a.name,recipient);
    s.card.honor=record;
    s.queue.push(s.honors.length===4?'results':'raffle');
  }
  // Everyone follows the same road. Six optional paths rejoin the common road without stopping.
  const forks=[120,168,216,264,312,360];
  const lifeStage=age=>age<6?0:age<20?1:age<65?2:3;
  const forkAt=pos=>forks.find(v=>pos>=v&&pos<v+SPAN);
  const activePath=(p,pos=p.pos)=>p.paths?.[forkAt(pos)];
  const roadTitle=(p,pos=p.pos)=>p.route==='summit'?'星降り岬':p.route==='port'?'思い出の港':
    activePath(p,pos)?.lane?(p.age<20?'友だちの小道':p.married?'家族の小道':'恋の小道'):'みんなの道';
  function junction(s){
    const p=player(s),kid=p.age<20;
    const label=kid?'友だちの小道':p.married?'家族の小道':'恋の小道';
    const take=(!p.married&&p.partner>=0)||((p.age+p.id+p.items.length)%3===0);
    choice(s,'park','ちょっと寄り道する？','約2〜3手だけの寄り道。'+SPAN+'マス先で自然に合流するよ。',[
      opt('みんなの道','そのまま街を進む',{lane:0,icon:'map'},take?1:6),
      opt(label,kid?'友だちと遊ぶ機会が多い':p.married?'家族の時間が多い':'出会いやデートが多い',{lane:1,icon:'heart'},take?6:1)
    ],{grid:'roads'});
  }
  function tile(pos,age,route='',paths={},laneOverride,student=false){
    if(pos>=GOAL)return 'goal';
    if(pos===0)return 'start';
    if(pos===420)return route==='summit'?'summit':'gift';
    if(route==='summit'&&pos===432)return 'story';
    if(pos%INTERVAL===0)return 'pay';
    const k=pos%INTERVAL,block=Math.floor(pos/INTERVAL);
    if(k===11||k===21)return 'all';
    if(k===4||k===16)return 'find';
    if(age<6)return k%3===0?'rest':k%3===2?'learn':'story';
    const start=forkAt(pos),side=start!==undefined&&(laneOverride??paths[start]?.lane);
    if(side&&(k%3!==0||k===6))return age<20?'friend':'heart';
    const ring=['story','show','heart','home','work','market','story','rest','learn','work','heart','story','show','learn','market','work','story','home','rest','work','story','heart','learn'];
    const t=ring[(k-1+block*7)%ring.length];
    if(age===19)return t==='show'||t==='work'||t==='heart'||t==='home'||t==='market'?'story':t;
    if(age<20)return ({work:'learn',heart:'friend',home:'story',market:'story'}[t]||t);
    if(student&&(t==='work'||t==='home'))return 'learn';
    if(age>=65&&t==='work')return 'story';
    return t;
  }
  // A tile is defined by the age on arrival, including the forecast and map.
  const tileFor=(p,pos,age=p.age+1,lane)=>tile(pos,age,p.route,p.paths,lane,p.track==='college'&&age<22);
  const create=(members,adult=false,control='share')=>{
    if(members.length<1||members.length>6)throw RangeError("1〜6人で遊べます");
    const players=members.map(({name,cpu},id)=>({
      id,name:name.trim().slice(0,12)||D.names[id],cpu:!!cpu,age:adult?20:0,pos:adult?ADULT:0,
      cash:adult?520:10,skill:adult?[8,8,8]:[0,0,0],home:0,items:[],paths:{},wins:0,effort:0,prize:0,episodes:{},
      job:-1,rank:0,partner:-1,married:false,bond:0,kids:[],done:false,
      history:[],lastPay:0,route:'',award:0,turns:0,exes:[],children:[],dream:0,dates:0,track:'',seen:{},houseAt:null,joined:0,meetings:0,firstRoll:0,cleaned:false
    }));
    const s={version:5,players,honors:[],shared:0,turn:0,year:1,adult,control,phase:'ready',queue:[],card:null,annual:'',last:0};
    begin(s);return s;
  };
  function begin(s){
    const p=player(s);
    s.vignette=null;s.newCard=null;s.annual='';s.last=0;s.card=null;s.queue=[];s.phase='ready';
    if(!p.turns&&p.age===20&&p.job<0){
      s.queue.push('ready');career(s,true);announce(s,'20歳からの旅へ','flag');
    }
    if(!p.turns&&p.age===0)log(p,'海辺の町で誕生！');
  }
  function announce(s,label,icon='flag'){
    s.card.notice={label,icon};
    log(player(s),label);
  }
  const opt=(label,detail,e={},cpu=1)=>({label,detail,e,cpu});
  function card(s,phase,scene,heading,text,options=[],extra={}){
    s.phase=phase;s.card={scene,heading,text,options,...extra};
    if(phase==='report'&&s.newCard!=null){s.card.item=s.newCard;s.newCard=null}
  }
  const choice=(s,...arg)=>card(s,'choice',...arg);
  const report=(s,scene,heading,text,positive=true)=>card(s,'report',scene,heading,text,[],{positive});
  const spin=(s,scene,heading,text,test)=>card(s,'spin',scene,heading,text,[],{test});
  function gain(s,p,e){
    const parts=[];
    if(e.cash){p.cash+=e.cash;parts.push(signed(e.cash))}
    if(e.stat!==undefined){p.skill[e.stat]+=e.plus||1;parts.push(stats[e.stat]+'＋'+(e.plus||1))}

    if(e.study){p.skill[0]++;parts.push('知力＋1')}
    if(e.bond){p.bond+=e.bond;parts.push('絆＋'+e.bond)}
    if(e.rank){p.rank++;parts.push('昇進！ 基本給＋15万円')}
    if(e.item!==undefined){
      const id=e.item;p.items.push(id);
      s.newCard=id;
      parts.push('「'+items[id].name+'」カードを獲得！');
    }
    if(e.win)p.wins++;
    return parts.join('　');
  }
  function log(p,msg){p.history.push(p.age+'歳　'+msg)}
  function career(s,initial=false){
    const p=player(s);
    const list=jobs.map(j=>{
      const now=p.job===j.id, locked=p.skill[j.stat]<j.need;
      const detail=locked?stats[j.stat]+j.need+'で解放':now?'今の仕事':'';
      return {...opt(j.name,detail,{job:j.id},j.pay+j.unit*5.5+j.charm*18+((p.age+p.id+p.pos+p.items.length+j.id*7)%11)*31+(p.track==='work'&&j.stat===1?86:0)),disabled:locked||now};
    });
    if(!initial)list.unshift(opt('今の仕事を続ける','',{stat:job(p).stat,plus:2},job(p).pay+5.5*job(p).unit+p.rank*15+45));
    choice(s,'city',initial?'最初の職業を選ぼう':'転職フェア',initial?'どんな仕事をして暮らす？ 職業ごとに収入や出会いが変わるよ。':'転職すると昇進はリセット。能力を伸ばすと新しい仕事も選べる。',list,{grid:'jobs',initial});
  }
  function love(s){
    const p=player(s),mate=partners[p.partner];
    if(!mate){
      const used=new Set(s.players.map(q=>q.partner));
      const pool=partners.map((_,i)=>i).filter(i=>!used.has(i)&&!p.exes.includes(i));
      const start=pool.length?p.meetings++*3%pool.length:0;
      const list=pool.slice(start).concat(pool.slice(0,start)).slice(0,6).map(i=>{
        const [name,intro,stat]=partners[i];
        return opt(name,intro,{date:i},8+Math.min(p.skill[stat],12)+(p.pos+i*5+p.age)%11);
      });
      const dreams=[
        ['旅の写真を撮る','島の景色を一枚ずつ撮りため始めた。','camera',26],
        ['写真集を作る','旅で集めた写真から、小さな写真集が完成！','book',28],
        ['個展を開く','写真集を読んだ人が、会場いっぱいに集まった！','camera',25],
        ['写真を教える','初めてカメラを持つ子に、好きな景色を撮ってもらった。','camera',22],
        ['次の撮影地を探す','旅先で見つけた絶景を、新しい一冊に残した。','book',16]
      ];
      const [label,ending,prop,item]=dreams[Math.min(p.dream,dreams.length-1)];
      list.push(opt(label,'自分の夢を追う',{stat:2,plus:2,scene:'sea',prop,ending,item,dream:true},(p.firstRoll===9||p.firstRoll===10||((p.pos+p.age+p.id*3)%5===0))?40:2));
      choice(s,'love',list.length>1?'運命の出会い':'自分の時間',list.length>1?'気になる人を誘う？ 自分の夢を追いかけてもいいよ。':'旅の写真で、次の一歩を踏み出そう。',list,{grid:'dates'});
    }else{
      const plans=[['星空を見に行く','望遠鏡で土星の輪を見つけた。'],['海沿いを走る','波の音に合わせて並んで走った。'],['音楽カフェへ','好きな曲をリクエストして、一緒に口ずさんだ。'],['海辺を散歩する','波打ち際で色とりどりの貝殻を拾った。'],['夕焼けの港へ','ふたりで船を見送った。'],['似顔絵を描く','少し似ている絵を交換して笑い合った。']];
      const [label,note]=plans[(p.partner+p.dates)%plans.length];
      const date=opt(label,'費用 30万円',{dateTime:true,bond:2,stat:2,cash:-30,ending:mate[0]+'と'+note},4);
      if(!p.married){
        const options=[date,opt('別々の道を歩む','交際を終える',{breakup:true,scene:'park',prop:'letter',stat:1,ending:'お互いに感謝を伝え、別々の道へ。'},0)];
        if(p.dates>0&&p.age>p.togetherSince)options.unshift(opt('プロポーズする','',{propose:true},8));
        return choice(s,'love',mate[0]+'との休日',p.dates?'ふたりのこれからを考えてみよう。':'まずはふたりで思い出を作ろう。',options);
      }
      const list=[date,opt('家族で島を旅する','費用 45万円',{scene:'sea',prop:'boat',bond:2,stat:1,plus:2,cash:-45,ending:'家族の旅の一枚がアルバムに増えた。',item:26},3)];
      if(p.kids.length<3&&p.age<58)list.unshift(opt('子どもを迎える','独立まで収入マスごとに養育費72万円',{child:true},(p.age+p.kids.length+p.id)%3?6:2));
      else list.unshift(opt('記念日の贈り物','',{item:15,bond:1,ending:'これまでの家族写真を額に入れて贈った。'},p.bond%3?2:6));
      choice(s,'home',mate[0]+'と家族の時間','今日はどうやって過ごそう？',list);
    }
  }
  function romance(s,id,propose){
    const p=player(s),mate=partners[id],charm=job(p)?.charm||0;
    const bonus=charm+Math.floor(p.skill[2]/22)+Math.floor(p.skill[mate[2]]/25)+(propose?p.bond:0);
    const target=Math.max(2,(propose?10:8)-bonus);
    spin(s,'love',propose?'一生をともに':'ふたりの帰り道',mate[0]+'に気持ちを伝えよう。職業＋'+charm+'、能力・絆＋'+(bonus-charm)+'。'+target+'以上で成功！',{kind:'love',target,id,propose});
  }
  function outing(s){
    const p=player(s);
    choice(s,'shop','港のマルシェ','テントがずらり。気になるのはどのお店？',[
      opt('旅の写真館','',{item:26,prop:'camera',ending:'写真家が思い出の一枚を撮ってくれた。'},4),
      opt('海辺のパン屋','',{cash:35,prop:'bread',ending:'大行列の整理を手伝って、お礼をもらった。'},2),
      opt('手作り雑貨の屋台','',{stat:0,plus:2,ending:'見よう見まねで、自分だけの作品ができた。'},3)]);
  }
  function house(s){
    const p=player(s),sell=homes[p.home][2];
    const list=homes.map(([name,cost,value,rent],home)=>({
      ...opt(name,cost>sell?'支払い '+money(cost-sell):'今の家を下取り',{home,cash:sell-cost},rent*Math.max(0,Math.floor((408-p.pos)/24))-(cost-value)),
      disabled:p.home===home||p.cash+sell<cost
    }));
    list.push(opt('今の家で暮らす','',{cash:40},homes[p.home][3]*Math.max(0,Math.floor((408-p.pos)/24))+40));
    choice(s,'home','海の見える不動産屋','住み替えには費用がかかるよ。今の家は下取りに出せる。',list);
  }
  const fields=[
    [0,1,3,13,16,20,22],[0,1,2,3,4,5,6,8,9,10,11,12,13,15,16,17,18,19,20,21,22,23],
    [0,1,2,4,5,9,10,11,12,13,15,16,17,18,19,20,21,22,23],[0,1,2,3,4,9,12,13,16,17,18,19,20,21,22,23],
    [2,4,5,6,12],[0,1,2,3,4,5,6,8,9,10,11,12,13,15,16,17,18,19,20,21,22,23],
    null,[0,1,2,3,5,6,7,8,11,12,13,14,16,19,20,21,23],null,[0,1,3,4,9,10,13,16,20,21,22,23],
    null,[2,5,6,7,8,11,12,14,19,20],null,[0,1,2,3,5,6,7,8,11,12,13,14,16,19,23],null,
    [2,4,5,6,12],null,[0,1,2,13,21,23],null,[2,4,5,6,12]
  ];
  function jobStory(s){
    const p=player(s),j=job(p),[head,text,a,ending,b,other]=E.work[j.id];
    s.vignette=['paper','model','shop','book','shop','flower','bread','book','shirt','book','mic','dog','bread','model','baton','mic','book','tower','mic','book','scope','camera','model','camera'][j.id];
    choice(s,'city',j.name+'・'+head,text,[
      opt(a,'',{ending,stat:j.stat,item:[9,16,22].includes(p.job)?11:27},(p.pos+p.id)%3?4:1),
      opt(b,'',{ending:other,stat:2,cash:35},3)]);
  }
  function story(s,focus='story'){
    const p=player(s),stage=lifeStage(p.age);
    const book=studying(p)?'campus':['nursery','school','adult','senior'][stage],all=E[book];
    const sequence=p.episodes[book]||0;
    const offset=sequence*7+p.id*3;
    const available=i=>{
      if(book==='nursery')return i===p.age-1;
      if(book==='school'){
        if(p.age===19)return false;
        if((p.age<13)!==(i<9))return false;
        if(i===6&&p.age<10)return false;
        if(i===15||i===17)return p.age===18;
        if(focus==='friend'&&![0,1,3,4,7,8,9,11,12,15,17].includes(i))return false;
      }
      if(book==='adult'){
        if(fields[i]&&!fields[i].includes(p.job))return false;
        if([0,7].includes(i)&&p.age-p.joined<2)return false;
        if(focus==='rest'&&![6,8,10,14,18].includes(i))return false;
      }
      return !p.seen[book+i];
    };
    const possible=all.map((_,i)=>(i+offset)%all.length).filter(available);
    const i=possible[0];p.episodes[book]=sequence+1;
    if(i===undefined){
      const recurring=[
        ['砂浜の一日','波が引いた砂の上に、何を残す？','sea','大きな絵を描く','通りがかった人が拍手をくれた。',2,'砂の塔を作る','波が来る前にてっぺんまで完成した。',1],
        ['町の図書館','返却されたばかりの本を選ぼう。','school','島の歴史を読む','いつも歩く道に古い名前があると知った。',0,'旅の本を読む','友達と次の旅の計画を立てた。',2],
        ['海風の公園','気持ちのいい風が吹いてきた。','park','丘まで散歩する','海の向こうに小さな島を発見。',1,'雲を写生する','珍しい形の雲を絵日記に残した。',0]
      ];
      const [h,t,scene,a,end,x,b,end2,y]=recurring[sequence%3];
      return choice(s,scene,h,t,[opt(a,'',{stat:x,ending:end}),opt(b,'',{stat:y,ending:end2},2)]);
    }
    p.seen[book+i]=true;
    if(book==='adult'&&i===6)p.cleaned=true;
    const [head,text,scene,left,leftEnd,lstat,right,rightEnd,rstat]=all[i];
    const artwork={
      nursery:['shoe','duck',null,'boot','bread'],
      school:['pudding','dog','flower','baton','rabbit','book','camera','mic','book','ghost','paper','book','mic','scope','bread','camera','clock','letter'],
      adult:['book','calendar','boat','model','bread','letter','leaf','letter','cat','mic','shop','shirt','tower','paper','box','shop','calendar','model','clock','shop'],
      senior:['camera','shoe','book','camera','pudding','tower','fruit','camera'],campus:['book','mic','camera']
    };
    s.vignette=artwork[book][i];
    const souvenirs={nursery:{0:29,3:30},school:{2:30,7:5,9:25,13:22,15:7},campus:{0:31,1:25,2:31},adult:{0:31,3:28,4:9,6:1,10:28,12:26,17:28},senior:{0:25,2:31,4:7,5:18,7:26}};
    const decision=(name,ending,stat,index)=>{
      const e={ending,stat,plus:focus==='learn'?2:1};
      if(book==='school'&&i===5)e.item=index?13:7;
      else if(book==='adult'&&i===13&&!index&&p.cleaned)e.ending='港の清掃を手伝ったときのお礼だった。あの日の海を思い出した。';
      else if(souvenirs[book][i]!=null)e.item=souvenirs[book][i];
      if(focus==='learn'&&stat!==0)e.study=true;
      return opt(name,'',e,stat===p.id%3?5:2+index);
    };
    choice(s,scene,head,text,[decision(left,leftEnd,lstat,0),decision(right,rightEnd,rstat,1)]);
  }
  function school(s){
    const p=player(s),a=p.age;
    if(a===19){
      choice(s,'school','高校卒業！','卒業後の道を決めよう。就職の時期が変わるよ。',[
        opt('大学へ進学','22歳で就職',{track:'college',stat:0,plus:3,item:7,ending:'大学の入学式へ。これからゼミで島の暮らしを研究する。'},p.pos%3===0?6:1),
        opt('職業体験へ','20歳で就職',{track:'work',stat:1,plus:2,item:7,ending:'工房の職業体験で、道具の使い方を教わった。'},p.pos%3===1?6:1),
        opt('卒業旅行へ','20歳で就職',{track:'travel',stat:2,plus:2,item:7,scene:'sea',prop:'boat',ending:'仲間と船で島を巡り、いつか再会する約束をした。'},p.pos%3===2?6:1)
      ]);
      return announce(s,'高校を卒業！','book');
    }
    const labels=a===6?['黒板の絵を描く','校庭を探検する','隣の席の子と話す']:['科学部を見学する','運動部で体験入部','演劇部の舞台に立つ'];
    const h=({6:'小学校に入学！',13:'中学校に入学！',16:'高校に入学！'})[a];
    choice(s,'school',h,'新しい一歩を、どこから踏み出そう？',labels.map((v,i)=>opt(v,'',{stat:i,plus:2,item:a===6?21:4},p.id%3===i?6:1)));
    announce(s,h,'book');
  }
  function together(s){
    const len=E.shared.length;
    const deck=s.sharedDeck??=Array.from({length:len},(_,i)=>i);
    if(!deck.length)deck.push(...E.shared.map((_,i)=>i));
    let pick=(s.last-1+deck.length)%deck.length;
    if(deck[pick]===s.prevShared)pick=(pick+1)%deck.length;
    const seq=deck.splice(pick,1)[0];s.shared++;s.prevShared=seq;
    const [name,description,scene,kind]=E.shared[seq];
    const reward=kind==='cards'?{item:[22,null,null,23,null,null,null,24][seq%E.shared.length]}:kind==='money'?{cash:player(s).age<20?5:45}:{stat:{sport:1,study:0,friends:2}[kind]};
    const group=s.players.filter(q=>!q.done);
    let text;
    for(const q of group){
      text=gain(s,q,reward);
      log(q,'全員イベント「'+name+'」 '+text);
    }
    report(s,scene,name,description+'　旅の途中のみんなに '+text);
    s.card.shared=true;s.card.cast=group.map(q=>({id:q.id,age:q.age}));
  }
  function challenge(s,final=false){
    const p=player(s);
    if(final){
      const gap=Math.max(0,...s.players.map(q=>total(q)-total(p)));
      spin(s,'show','星降り岬の大舞台','今の首位との差は'+money(gap)+'。8で4割、9で7割、10で全額分の賞金。1〜7は参加賞のみ。',{kind:'summit',target:8,gap});return;
    }
    const [name,text,scene,stat]=projects[(p.age<20?0:3)+(p.pos+p.age)%(p.age<20?3:6)];
    const target=Math.max(3,8-Math.floor(p.skill[stat]/14));
    const prize=p.age<20?15:90;
    choice(s,scene,name,text,[
      opt('優勝を目指す','',{contest:{target,prize,stat}},6),
      opt('運営側に回る','',{cash:Math.round(prize/4),stat},target>6?7:3)
    ]);
  }
  function work(s){
    const p=player(s),j=job(p);
    p.effort++;
    if(!p.seen['job'+j.id]){p.seen['job'+j.id]=true;return jobStory(s)}
    if(p.effort%3===0)return story(s,'work');
    choice(s,'city',j.name+'の仕事の日','責任のある役割を任された。次は何をしよう？',[
      opt('昇進試験へ','',{promotion:true},p.rank<4&&p.age<52?9:1),
      opt('特別プロジェクト','',{pay:true},7),
      opt('転職を考える','職業一覧へ',{career:true},p.rank<1&&p.age%3===0?10:2)]);
  }
  function event(s,t){
    const p=player(s);
    switch(t){
      case 'story':return story(s);
      case 'learn':return story(s,'learn');
      case 'friend':return story(s,'friend');
      case 'work':return work(s);
      case 'heart':return love(s);
      case 'home':return house(s);
      case 'market':return outing(s);
      case 'all':return together(s);
      case 'show':return challenge(s);
      case 'find':{
        const pool=p.age<6?[0,1,29,2]:p.age<19?[4,30,13,22]:[0,1,2,3,13,14,16,17,18,19,22,24,26,28,30,31];
        return spin(s,'sea','思い出の一枚','どんなカードが出るかな？',{kind:'treasure',pool});
      }
      case 'rest':return story(s,'rest');
    }
    throw Error('Unknown event '+t);
  }
  function applyChoice(s,i){
    const p=player(s),c=s.card,o=c.options[i];
    if(!o||o.disabled)return;
    const e={...o.e};
    if(e.lane!==undefined){
      p.paths[p.pos]={lane:e.lane};
      log(p,roadTitle(p)+'を選んだ');
      return dispatch(s);
    }
    if(e.reconsider){s.queue.unshift('fork');return dispatch(s)}
    if(e.route==='summit'&&!e.confirm){
      return choice(s,'sea','本当に星降り岬へ進む？','カード'+p.items.length+'枚（合計'+money(collection(p))+'）をすべて失います。最後の収入はなく、寿命が短くなります。現金と家は残ります。',[
        opt('分かれ道に戻る','カードはまだ残ります',{reconsider:true},0),
        opt('カードを手放して進む','この決定は取り消せません',{route:'summit',confirm:true},10)]);
    }
    if(e.route){
      if(e.route==='summit'){
        p.discarded=collection(p);p.lostItems=p.items.length;
        log(p,'カード'+p.lostItems+'枚を手放した（評価額'+money(p.discarded)+'）');
        p.items=[];
      }
      p.route=e.route;
      const name=p.route==='summit'?'星降り岬':'思い出の港';
      log(p,name+'ルートを選択');
      return report(s,'sea',name+'へ出発！',p.route==='summit'?'カードを手放して近道へ。残り9マス。最後の収入は受け取れない。':'思い出の港を経由して、最後の収入マスへ向かおう。');
    }

    if(e.date!==undefined)return romance(s,e.date,false);
    if(e.propose)return romance(s,p.partner,true);
    if(e.career)return career(s);
    if(e.promotion){
      const j=job(p),target=Math.max(2,7-Math.floor(p.skill[j.stat]/15));
      return spin(s,'city','昇進試験',stats[j.stat]+'を活かそう。'+target+'以上で毎年の基本給が15万円アップ。',{kind:'promotion',target});
    }
    if(e.pay)return spin(s,'city','特別ボーナス',job(p).name+'の腕の見せどころ。出目×'+(Math.ceil(job(p).unit/5))+'万円！',{kind:'pay'});
    if(e.contest)return spin(s,c.scene,c.heading,e.contest.target+'以上で優勝！ 10なら賞金は3倍。',{kind:'contest',...e.contest});
    if(e.job!==undefined){
      const change=p.job>=0;
      p.job=e.job;p.rank=0;p.joined=p.age;

      const label=job(p).name+(change?'に転職！':'に就職！');
      report(s,'city',label,(change?'新しい職場へ。':gain(s,p,{item:8})+'　')+'年収 '+job(p).pay+'＋出目×'+job(p).unit+'万円。');
      announce(s,label,'case');return;
    }
    if(e.breakup){p.exes.push(p.partner);p.partner=-1;p.bond=0;p.dates=0}
    if(e.track)p.track=e.track;
    if(e.dateTime)p.dates++;
    if(e.dream)p.dream++;
    if(e.child){
      const n=p.kids.length,child={name:['ひなた','あさひ','すず','なつ','ゆず','はると','わかば','かなた'][(p.id*3+n)%8],id:(p.id+n+2)%8,dream:['絵本作家','音楽家','宇宙飛行士','料理人'][(p.id+n)%4]};
      p.kids.push(p.age);p.children.push(child);p.bond+=2;
      report(s,'baby','家族が増えました！',child.name+'が小さな手で指をぎゅっと握った。絆＋2。');
      s.card.child={...child,age:0};announce(s,child.name+'が家族に！','people');return;
    }
    if(e.home!==undefined){p.home=e.home;p.houseAt=p.home?p.pos:null;if(p.home)e.item=10;else log(p,'賃貸に引っ越し')}
    const detail=gain(s,p,e);
    if(e.prop)s.vignette=e.prop;
    report(s,e.scene||c.scene,o.label,(e.ending?e.ending+'　':'')+(detail||'次の一年へ。'));
    if(c.child)s.card.child=c.child;
    if(e.home){s.card.text+='　家の評価額 '+money(homes[p.home][2])+'。収入マスごとに住居費を'+money(homes[p.home][3])+'節約。';announce(s,homes[e.home][0]+'に引っ越し','home')}
    if(e.track==='college')announce(s,'大学に入学！','book');
    if(e.track&&e.track!=='college')log(p,e.track==='work'?'職業体験に参加':'仲間と卒業旅行へ');
  }
  function resolve(s,n,test){
    const p=player(s);
    const ok=n>=test.target;
    switch(test.kind){
      case 'honor':return present(s,n);
      case 'love':{
        const name=partners[test.id][0];
        if(!ok){
          if(test.propose)p.bond++;
          return report(s,'love','もう少し時間をかけよう',name+'と夕暮れまで話した。'+gain(s,p,{stat:2})+(test.propose?' ・ 絆＋1':''),false);
        }
        if(!test.propose){p.partner=test.id;p.bond=1;p.dates=0;p.togetherSince=p.age;report(s,'love','ふたりの物語が始まる',name+'も同じ気持ちだった！ 次の縁結びではデートに出かけよう。');announce(s,name+'と交際開始','heart');return}
        p.married=true;p.bond+=3;
        report(s,'wedding','結婚おめでとう！',name+'と海のチャペルで誓いを交わした。お祝い '+gain(s,p,{cash:500,item:15}));announce(s,name+'と結婚！','heart');return;
      }
      case 'promotion':return report(s,'city',ok?'新しい肩書き！':'次に向けて特訓',gain(s,p,ok?{rank:true}:{stat:job(p).stat,plus:2}),ok);
      case 'pay':return report(s,'city',job(p).name+'の特別賞与',gain(s,p,{cash:n*(Math.ceil(job(p).unit/5))}));
      case 'treasure':{
        const id=test.pool[((p.pos+p.age)%Math.ceil(test.pool.length/4))*4+(n===10?3:n>=8?2:n>=5?1:0)];
        return report(s,'treasure',items[id].name+'を見つけた！',gain(s,p,{item:id}));
      }
      case 'contest':return report(s,'show',n===10?'伝説のパフォーマンス！':ok?'優勝おめでとう！':'悔しさをバネに',gain(s,p,ok?{cash:test.prize*(n===10?3:1),win:true,item:6}:{stat:test.stat,plus:2}),ok);
      case 'summit':{
        const rate=n===10?1:n===9?.7:n===8?.4:0;
        p.award=Math.round(test.gap*rate)+50;p.cash+=p.award;
        log(p,'島の大舞台で'+money(p.award));
        return report(s,'show',n===10?'大逆転の特別大賞！':ok?'堂々の金賞！':'挑戦をたたえる拍手',signed(p.award)+'（参加賞50万円を含む）。',ok);
      }
      case 'salary':{
        const {age}=test, child=age<20||studying(p), retired=age>=65,j=job(p);
        const gross=child?(studying(p)?25+n*3:age<6?2+n:8+2*n):retired?580+32*n:4*(j.pay+j.unit*n+p.rank*15);
        const cost=child?0:retired?480:740;
        const family=p.married?Math.min(270,120+6*p.bond)-72*p.kids.filter(b=>age-b<18).length:0;
        const rent=homes[p.home][3], change=gross-cost+family+rent;
        p.cash+=change;p.lastPay=change;
        s.annual=(studying(p)?'学生の生活費':child?'おこづかい':retired?'年金':'給与')+'　'+signed(change);
        const notes=child?'大切に使おう。':'支給 '+money(gross)+' − 生活費 '+money(cost)+' ／ 家族・住居費の節約 '+signed(family+rent);
        return report(s,child?'home':'city',s.annual,notes,change>=0);
      }
    }
  }

  function dispatch(s){
    const p=player(s),a=p.age;
    const task=s.queue.shift();
    s.vignette=null;
    s.card=null;
    switch(task){
      case 'ready':s.phase='ready';return;
      case 'road':return junction(s);
      case 'raffle':return spin(s,'show','特別賞の抽選　'+(s.honors.length+1)+' / 4','当たった賞のトップに1億円。同率なら山分け！',{kind:'honor',eligible:candidates(s)});
      case 'results':s.phase='results';return;
      case 'salary':{
        const age=a,j=job(p);
        const label=studying(p)?'学生の生活費':age<20?'おこづかいの日':age>=65?'年金の日':j.name+'の給料日';
        const detail=studying(p)?'25＋出目×3万円':age<20?(age<6?'2＋出目':'8＋出目×2')+'万円':age>=65?'580＋出目×32万円':'（基本給'+(j.pay+p.rank*15)+'＋出目×'+j.unit+'）×4年分';
        return spin(s,age<20?'home':'city',label,'収入マスで必ずストップ！ '+detail+'。',{kind:'salary',age});
      }
      case 'school':return school(s);
      case 'firstJob':
        career(s,true);
        if(p.track==='college')announce(s,'大学を卒業！','book');
        return;
      case 'love':return love(s);
      case 'career':return career(s);
      case 'retire':
        report(s,'city','第二の人生へ',job(p).name+'を引退。退職金 '+gain(s,p,{cash:650+60*p.rank})+'。これからは収入マスで年金を受け取る。');
        announce(s,'仕事を引退','case');return;
      case 'child':{
        const idx=s.childQueue.shift(),child=p.children[idx],age=p.age-p.kids[idx];
        if(age===18){
          report(s,'baby',child.name+'、いってらっしゃい！',child.name+'が独立。'+child.dream+'を目指して新しい町へ。'+gain(s,p,{item:15,bond:3}));
          announce(s,child.name+'が独立！','people');
        }else if(age===25){
          report(s,'baby',child.name+'からの便り','「'+child.dream+'として初めての仕事が決まったよ！」あの頃の夢がかなった。'+gain(s,p,{item:24,bond:1}));
          announce(s,child.name+'の夢が実現！','star');
        }else{
          choice(s,'baby',child.name+'・'+age+'歳',age===5?'「大きくなったら'+child.dream+'になりたい！」どう応援する？':child.dream+'の仕事を調べて、学校で発表するそうだ。どう手伝う？',[
            opt(age===5?'一緒にまねをする':'発表の練習につきあう','',{stat:1,plus:2,bond:2,ending:child.name+'と笑いながら何度も練習した。'},4),
            opt('本を一緒に選ぶ','費用 1万円',{cash:-1,item:31,bond:1,ending:child.name+'が気になったことをノートに書き始めた。'},3)]);
        }
        s.card.child={...child,age};return;
      }
      case 'fork':{
        const gap=Math.max(0,...s.players.map(q=>total(q)-total(p)));
        return choice(s,'sea','最後の分かれ道','首位との差は'+money(gap)+'。星降り岬ではカード'+p.items.length+'枚（計'+money(collection(p))+'）をすべて失い、最後の収入もなし。近道で寿命も短くなる。',[
          opt('思い出の港　｜　残り26マス','いつもの道を最後まで進む',{route:'port'},5),
          opt('星降り岬　｜　残り9マス','大舞台で逆転に挑む',{route:'summit'},gap>Math.max(4400,collection(p)*1.35)||gap>13500?9:1)]);
      }
      case 'summit':return challenge(s,true);
      case 'gift':
        p.award=1500;log(p,'港の記念盾カードを受賞');
        return report(s,'treasure','思い出の港の記念盾','町への貢献が認められた！ '+gain(s,p,{item:20}));
      case 'landing':return event(s,s.landing);
      case 'finish':{
        p.done=true;log(p,'ゴール ／ '+money(base(p)));
        report(s,'sunset',a+'歳の旅立ち','大切な思い出に包まれ、穏やかに生涯を終えた。思い出カードは'+p.items.length+'枚。');announce(s,'人生のゴール','flag');return;
      }
      case undefined:return next(s);
    }
  }
  function next(s){
    if(s.players.every(q=>q.done)){s.queue.push('raffle');return dispatch(s)}
    do {
      s.turn=(s.turn+1)%s.players.length;
      if(!s.turn)s.year++;
    }while(player(s).done);
    begin(s);
  }
  // The cape has nine playable spaces. Skipped positions never consume a step.
  const cape=[403,404,405,406,407,408,417,418,419,420,430,431,432,433,434];
  function trail(p,n=10,stop=true){
    const path=[];
    let at=p.pos;
    while(at<GOAL&&path.length<n){
      if(p.route==='summit'&&at>=408)at=cape.find(k=>k>at);
      else at++;
      path.push(at);
      if(stop&&(at===420||tile(at,p.age,p.route)==='pay'))break;
    }
    return path;
  }
  const destination=(p,n)=>trail(p,n).at(-1)??p.pos;
  function arrive(s){
    const p=player(s);
    if(!p.turns)p.firstRoll=s.last;
    p.pos=destination(p,s.last);
    s.landing=tileFor(p,p.pos);
    p.age++;p.turns++;s.annual='';s.childQueue=[];
    const a=p.age,t=s.landing;
    if(t==='goal')s.queue.push('finish');
    else{
      if([6,13,16,19].includes(a))s.queue.push('school');
      if((a===20&&!studying(p)||a===22)&&p.job<0)s.queue.push('firstJob');
      if(a===65)s.queue.push('retire');
      if(t==='pay')s.queue.push('salary');
      // The landing and every birthday event coexist, even on the same turn.
      if(!['pay','summit','gift'].includes(t))s.queue.push('landing');
      if([25,32,40,52,62,76].includes(a)&&t!=='heart')s.queue.push('love');
      if([30,45,55].includes(a)&&t!=='work')s.queue.push('career');
      p.kids.forEach((b,i)=>{if([5,12,18,25].includes(a-b)){s.childQueue.push(i);s.queue.push('child')}});
      if(forks.includes(p.pos))s.queue.push('road');
      if(p.pos===408)s.queue.push('fork');
      if(p.pos===420)s.queue.push(t);
    }
    dispatch(s);
  }
  // Pick the value at the brake press and persist it before displaying the result.
  function act(s,action,value){
    if(action==='startSpin'&&['ready','spin'].includes(s.phase)){
      s.moving=s.phase==='ready';s.phase='rolling';s.value=null;
    }else if(action==='brake'&&s.phase==='rolling'&&s.value==null){
      const list=s.card?.test?.eligible||[1,2,3,4,5,6,7,8,9,10];
      const initial=list.indexOf(draw(s));
      s.value=list[(initial+Math.abs(Math.trunc(value||0)))%list.length];
    }else if(action==='draw'&&['ready','spin'].includes(s.phase)){
      if(!Number.isInteger(value)||value<1||value>10)throw Error('出目は1〜10');
      if(s.card?.test?.kind==='honor'&&!s.card.test.eligible.includes(value))return s;
      s.moving=s.phase==='ready';s.phase='rolling';s.value=value;
    }else if(action==='stop'&&s.phase==='rolling'){
      if(s.value==null)act(s,'brake',0);
      if(s.moving){s.phase='walking';s.last=s.value}
      else resolve(s,s.value,s.card.test);
    }else if(action==='arrive'&&s.phase==='walking')arrive(s);
    else if(action==='choose'&&s.phase==='choice')applyChoice(s,value);
    else if(action==='continue'&&s.phase==='report')dispatch(s);
    return s;
  }
  function cpu(s){
    let best=-Infinity,idx=0;
    s.card.options.forEach((o,i)=>{if(!o.disabled&&o.cpu>best){best=o.cpu;idx=i}});
    return idx;
  }
  function draw(s){
    const eligible=s?.card?.test?.eligible;
    if(eligible&&!eligible.length)throw Error('抽選できる賞がありません');
    const bytes=new Uint8Array(1);
    let n;
    do{crypto.getRandomValues(bytes);n=bytes[0]%10+1}while(bytes[0]>=250||(eligible&&!eligible.includes(n)));
    return n;
  }
  function cpuStep(s){
    if(s.phase==='choice')return act(s,'choose',cpu(s));
    if(['ready','spin'].includes(s.phase))return act(s,'draw',draw(s));
    return act(s,({rolling:'stop',walking:'arrive',report:'continue'})[s.phase]);
  }
  function simulate(s){
    for(let steps=0;s.phase!=='results';steps++){
      if(steps>=20000)throw Error('進行エラー');
      cpuStep(s);
    }
    return s;
  }
  return {GOAL,ADULT,INTERVAL,SPAN,forks,studying,cape,trail,destination,create,player,title,job,family,money,signed,base,total,collection,ranking,tile,tileFor,act,cpu,draw,awards,candidates,activePath,roadTitle,forkAt,lifeStage,simulate};

})();
if(typeof module!=='undefined')module.exports=Life;
