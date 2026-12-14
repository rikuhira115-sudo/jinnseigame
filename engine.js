'use strict';
const Life = (() => {
  const D=typeof module==='undefined'?LifeData:require('./data.js');
  const E=typeof module==='undefined'?Episodes:require('./stories.js');
  const {jobs,items,stats,partners,homes,projects}=D;
  const GOAL=434, ADULT=96, INTERVAL=24,SPAN=48,PRIZE=10000;
  const money=n=>Number.isInteger(n)&&n>=10000&&n%10000===0?(n/10000)+'億円':n.toLocaleString('ja-JP',{maximumFractionDigits:2})+'万円';
  const signed=n=>(n>0?'＋':'')+money(n);
  const player=s=>s.players[s.turn];
  const job=p=>jobs[p.job];
  const title=p=>p.done?'ゴール':p.age<6?'幼少期':p.age<13?'小学生':p.age<16?'中学生':p.age<19?'高校生':p.age<20?'進路選び':p.age>=65?'引退・'+(job(p)?.name||'自由人'):job(p)?.name||'求職中';
  const family=p=>p.married?'既婚'+(p.kids.length?'・子ども'+p.kids.length+'人':''):p.partner>=0?'交際中':'独身';
  const collection=p=>p.items.reduce((sum,id)=>sum+items[id].value,0);
  const base=p=>p.cash+homes[p.home][2]+collection(p);
  const total=p=>base(p)+p.prize/60;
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
  const roads=[
    [['友だち','heart','近所の広場で遊ぼう'],['冒険','leaf','丘の向こうへ出かけよう'],['発見','book','知らないものを探そう']],
    [['友情','heart','クラスのみんなと過ごそう'],['部活','leaf','放課後は仲間と練習！'],['勉強','book','図書室や実験室へ']],
    [['恋愛','heart','出会いを探して花の通りへ'],['仕事','case','働く人が集まる街へ'],['勉強','book','新しい分野を学びに行こう']],
    [['家族と出会い','heart','大切な人とゆっくり過ごそう'],['旅','flag','まだ見ぬ景色を探そう'],['学び','book','第二の学生生活を始めよう']]
  ];
  const lifeStage=age=>age<6?0:age<20?1:age<65?2:3;
  const forkAt=pos=>Math.floor(pos/SPAN)*SPAN;
  const activePath=(p,pos=p.pos)=>pos>=384?null:p.paths?.[forkAt(pos)];
  const roadTitle=(p,pos=p.pos)=>{const a=activePath(p,pos);return a?roads[a.stage][a.lane][0]+'ルート':''};
  function junction(s){
    const p=player(s),stage=lifeStage(p.age);
    const preferred=(p.id+forkAt(p.pos)/SPAN)%3;
    const lane=stage===2&&!p.married&&p.id%2===0?0:preferred;
    const list=roads[stage].map(([name,icon,info],i)=>opt(name+'ルート',info,{lane:i,stage,icon},i===lane?10:1));
    choice(s,'park','どの道を進む？','48マス先で合流するよ。選んだ道で約10年を過ごそう。',list,{grid:'roads'});
  }
  function tile(pos,age,route='',paths={},laneOverride){
    if(pos>=GOAL)return 'goal';
    if(pos===0)return 'start';
    if(pos===420)return route==='summit'?'summit':'gift';
    if(route==='summit'&&pos===432)return 'story';
    if(pos%INTERVAL===0)return 'pay';
    const lane=pos<384?laneOverride??paths[forkAt(pos)]?.lane:undefined;
    const k=pos%INTERVAL;
    if(k===11||k===21)return 'all';
    if(k===4||k===16)return 'find';
    if(age<6)return lane===2?'learn':lane===1?'rest':'story';
    if((k%3!==0&&k!==23)||k===12){
      if(lane===0)return age<20?'story':'heart';
      if(lane===1)return age<20?'show':age<65?'work':k%2?'show':'find';
      if(lane===2)return 'learn';
    }
    const common=['story','show','heart','home','work','market','story','rest','learn','find'];
    const t=common[(pos*3+Math.floor(pos/24))%common.length];
    if(age<20)return ({work:'story',heart:'story',home:'learn',market:'story'}[t]||t);
    return age>=65&&t==='work'?'story':t;
  }
  const tileFor=(p,pos,age=p.age,lane)=>tile(pos,age,p.route,p.paths,lane);
  const create=(members,adult=false,control='share')=>{
    if(members.length<1||members.length>6)throw RangeError("1〜6人で遊べます");
    const players=members.map(({name,cpu},id)=>({
      id,name:name.trim().slice(0,12)||D.names[id],cpu:!!cpu,age:adult?20:0,pos:adult?ADULT:0,
      cash:adult?520:10,skill:adult?[8,8,8]:[0,0,0],home:0,items:[],paths:{},wins:0,effort:0,prize:0,episodes:{},
      job:-1,rank:0,partner:-1,married:false,bond:0,kids:[],done:false,
      history:[],lastPay:0,route:"",award:0,seen:0,turns:0
    }));
    const s={version:4,players,honors:[],shared:0,turn:0,year:1,adult,control,phase:'ready',queue:[],card:null,annual:'',last:0};
    begin(s);return s;
  };
  function begin(s){
    const p=player(s);
    s.vignette=null;s.newCard=null;s.annual='';s.last=0;s.card=null;s.queue=[];s.phase='ready';
    if(p.pos<384&&p.pos%SPAN===0&&!activePath(p)){
      s.queue.push('ready');
      if(p.age===20&&p.job<0){s.queue.unshift('road');return career(s,true)}
      return junction(s);
    }
    if(p.age===20&&p.job<0){s.queue.push('ready');career(s,true)}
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
      return {...opt(j.name,detail,{job:j.id},j.pay+j.unit*(p.id%2?6:5)+j.charm*(p.id%3)*22),disabled:locked||now};
    });
    if(!initial)list.unshift(opt('今の仕事を続ける','',{stat:job(p).stat,plus:2},job(p).pay+5.5*job(p).unit+p.rank*15+45));
    choice(s,'city',initial?'最初の職業を選ぼう':'転職フェア',initial?'どんな仕事をして暮らす？ 職業ごとに収入や出会いが変わるよ。':'転職すると昇進はリセット。能力を伸ばすと新しい仕事も選べる。',list,{grid:'jobs',initial});
  }
  function love(s){
    const p=player(s),mate=partners[p.partner];
    if(!mate){
      const list=partners.map(([name,intro,stat,color],i)=>opt(name,intro,{date:i},p.skill[stat]+(p.id%6===i?5:0)));
      list.push(opt('自分の夢を追う','',{stat:2,plus:2,scene:'sea',prop:'camera',ending:'ひとり旅の記録を写真展に出した。'},p.id%4===3?100:0));
      choice(s,'love','運命の出会い','気になる人を誘おう。相手の好みと職業、魅力で成功の範囲が広がる。',list,{grid:'dates'});
    }else if(!p.married){
      choice(s,'love',mate[0]+'との休日','絆を深めるとプロポーズが成功しやすくなる。',[
        opt('プロポーズする','成功すれば結婚式へ',{propose:true},p.bond>=2?8:2),
        opt('星空デート','費用 30万円',{bond:2,stat:2,cash:-30},4),
        opt('別々の道を歩む','交際を終える',{breakup:true,scene:'park',prop:'letter',stat:1},0)]);
    }else{
      const list=[
        opt('家族で島を旅する','費用 45万円',{bond:2,stat:1,plus:2,cash:-45},4),
        opt('ふたりの夢を実現','',{stat:2,plus:2,ending:'ふたりの写真展に、たくさんの人が来てくれた。'},3)];
      if(p.kids.length<3&&p.age<58)list.unshift(opt('子どもを迎える','独立まで収入マスごとに養育費72万円',{child:true},6));
      else list.unshift(opt('記念日の贈り物','',{item:(p.bond+p.id)%16,bond:1},6));
      choice(s,'home',mate[0]+'と家族の時間','絆は収入マスでの家族の応援にもつながる。',list);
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
      opt('旅の写真館','',{item:16+(p.pos%4),prop:'camera',ending:'写真家が思い出の一枚を撮ってくれた。'},4),
      opt('海辺のパン屋','',{cash:35,prop:'bread',ending:'大行列の整理を手伝って、お礼をもらった。'},2),
      opt('手作り雑貨の屋台','',{stat:0,plus:2,ending:'見よう見まねで、自分だけの作品ができた。'},3)]);
  }
  function house(s){
    const p=player(s),sell=homes[p.home][2];
    const list=homes.map(([name,cost,value,rent],home)=>({
      ...opt(name,cost>sell?'支払い '+money(cost-sell):'今の家を下取り',{home,cash:sell-cost},rent*100),
      disabled:p.home===home||p.cash+sell<cost
    }));
    list.push(opt('今の家で暮らす','',{cash:40},homes[p.home][3]*100+50));
    choice(s,'home','海の見える不動産屋','どんな家で暮らしたい？ 今の家は下取りに出せるよ。',list);
  }
  function story(s,focus='story'){
    const p=player(s),stage=lifeStage(p.age);
    const book=['nursery','school','adult','senior'][stage],all=E[book];
    const sequence=p.episodes[book]||0;
    const offset=sequence*7+p.id*3;
    const i=stage===0?Math.max(0,p.age-1):stage===1?(p.age<13?0:9)+offset%9:offset%all.length;
    p.episodes[book]=sequence+1;
    const [head,text,scene,left,leftEnd,lstat,right,rightEnd,rstat]=all[i];
    const artwork={
      nursery:['shoe','duck',null,'boot','bread'],
      school:['pudding','dog','flower','baton','rabbit','book','camera','mic','book','ghost','paper','book','mic','scope','bread','camera','clock','letter'],
      adult:['book','calendar','boat','model','bread','letter','leaf','letter','cat','mic','shop','shirt','tower','paper','box','shop','calendar','model','clock','shop'],
      senior:['camera','shoe','book','camera','pudding','tower','fruit','camera']
    };
    s.vignette=artwork[book][i];
    const decision=(name,ending,stat,index)=>{
      const e={ending,stat,plus:focus==='learn'?2:1};
      if(stage===0){
        const lane=activePath(p)?.lane;
        if((lane===1&&stat===1)||(lane===0&&stat===2))e.plus=2;
      }
      if(stage>0&&(sequence+index+p.id)%4===0)e.item=stage===1?4+i%4:stage===2?8+i%4:16+i%4;
      else if(stage>0&&index===i%2)e.cash=stage===1?3:25+(i%5)*5;
      if(focus==='learn'&&stat!==0)e.study=true;
      return opt(name,'',e,stat===p.id%3?5:2+index);
    };
    choice(s,scene,head,text,[decision(left,leftEnd,lstat,0),decision(right,rightEnd,rstat,1)]);
  }
  function learn(s,head){
    const p=player(s);
    if(!head)return story(s,'learn');
    const labels=p.age===6?['黒板の絵を描く','校庭を探検する','隣の席の子と話す']:p.age===19?['進学を目指す','仕事を体験する','文化祭の仲間と旅に出る']:['科学部を見学する','運動部で体験入部','演劇部の舞台に立つ'];
    choice(s,'school',head,'新しい一歩を、どこから踏み出そう？',labels.map((v,i)=>opt(v,'',{stat:i,plus:2,item:4+(p.age%4)},p.id%3===i?6:1)));
  }
  function together(s){
    const seq=s.shared++, [name,description,scene,kind]=E.shared[seq%E.shared.length];
    const reward=kind==='cards'?{item:[1,5,10,15,17][Math.floor(seq/2)%5]}:kind==='money'?{cash:player(s).age<20?5:45}:{stat:{sport:1,study:0,friends:2}[kind]};
    let text;
    for(const q of s.players){
      text=gain(s,q,reward);
      log(q,'全員イベント「'+name+'」 '+text);
    }
    report(s,scene,name,description+'　全員に '+text);
    s.card.shared=true;
    s.card.cast=s.players.map(q=>q.age);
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
    if(++p.effort%2===0)return story(s,'work');
    choice(s,'city',j.name+'の仕事の日','責任のある役割を任された。次は何をしよう？',[
      opt('昇進試験へ','',{promotion:true},p.rank<4&&p.age<52?9:1),
      opt('特別プロジェクト','',{pay:true},7),
      opt('転職を考える','職業一覧へ',{career:true},p.rank<1&&p.age%3===0?10:2)]);
  }
  function event(s,t){
    const p=player(s);
    switch(t){
      case 'story':return story(s);
      case 'learn':return learn(s);
      case 'work':return work(s);
      case 'heart':return love(s);
      case 'home':return house(s);
      case 'market':return outing(s);
      case 'all':return together(s);
      case 'show':return challenge(s);
      case 'find':return spin(s,'sea','思い出の一枚','どんなカードが出るかな？',{kind:'treasure',group:(p.pos+p.age)%5});
      case 'rest':return story(s);
    }
    throw Error('Unknown event '+t);
  }
  function applyChoice(s,i){
    const p=player(s),c=s.card,o=c.options[i];
    if(!o||o.disabled)return;
    const e=o.e;
    if(e.lane!==undefined){
      p.paths[p.pos]={lane:e.lane,stage:e.stage};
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
      p.job=e.job;p.rank=0;log(p,job(p).name+'に就職');

      return report(s,'city',job(p).name+'に就職！','新しい名刺を受け取った。年収 '+job(p).pay+'＋出目×'+job(p).unit+'万円。');
    }
    if(e.breakup){p.partner=-1;p.bond=0}
    if(e.child){
      p.kids.push(p.age);p.bond+=2;log(p,'子どもを迎えた');
      return report(s,'baby','家族が増えました！','小さな手が指をぎゅっと握った。絆＋2。これから18年間、成長を見守ろう。');
    }
    if(e.home!==undefined){p.home=e.home;log(p,homes[p.home][0]+'に引っ越し')}
    const detail=gain(s,p,e);
    if(e.prop)s.vignette=e.prop;
    report(s,e.scene||c.scene,o.label,(e.ending?e.ending+'　':'')+(detail||'次の一年へ。'));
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
        if(!test.propose){p.partner=test.id;p.bond=1;log(p,name+'と交際開始');return report(s,'love','ふたりの物語が始まる',name+'も同じ気持ちだった！ 次の縁結びでデートかプロポーズを選ぼう。')}
        p.married=true;p.bond+=3;log(p,name+'と結婚！');
        return report(s,'wedding','結婚おめでとう！',name+'と海のチャペルで誓いを交わした。お祝い '+gain(s,p,{cash:500,item:15}));
      }
      case 'promotion':return report(s,'city',ok?'新しい肩書き！':'次に向けて特訓',gain(s,p,ok?{rank:true}:{stat:job(p).stat,plus:2}),ok);
      case 'pay':return report(s,'city',job(p).name+'の特別賞与',gain(s,p,{cash:n*(Math.ceil(job(p).unit/5))}));
      case 'treasure':{
        const id=test.group*4+(n===10?3:n>=8?2:n>=5?1:0);
        return report(s,'treasure',items[id].name+'を見つけた！',gain(s,p,{item:id}));
      }
      case 'contest':return report(s,'show',n===10?'伝説のパフォーマンス！':ok?'優勝おめでとう！':'悔しさをバネに',gain(s,p,ok?{cash:test.prize*(n===10?3:1),win:true,item:(p.age<20?7:11)}:{stat:test.stat,plus:2}),ok);
      case 'summit':{
        const rate=n===10?1:n===9?.7:n===8?.4:0;
        p.award=Math.round(test.gap*rate)+50;p.cash+=p.award;
        log(p,'島の大舞台で'+money(p.award));
        return report(s,'show',n===10?'大逆転の特別大賞！':ok?'堂々の金賞！':'挑戦をたたえる拍手',signed(p.award)+'（参加賞50万円を含む）。現在の総資産は'+money(total(p))+'。',ok);
      }
      case 'salary':{
        const {age}=test, child=age<20, retired=age>=65,j=job(p);
        const gross=child?(age<6?2+n:8+2*n):retired?580+32*n:4*(j.pay+j.unit*n+p.rank*15);
        const cost=child?0:retired?480:740;
        const family=p.married?Math.min(270,120+6*p.bond)-72*p.kids.filter(b=>age-b<18).length:0;
        const rent=homes[p.home][3], change=gross-cost+family+rent;
        p.cash+=change;p.lastPay=change;
        s.annual=(child?'おこづかい':retired?'年金':'給与')+'　'+signed(change);
        const notes=child?'大切に使おう。':'支給 '+money(gross)+' − 生活費 '+money(cost)+' ／ 家族・家賃 '+signed(family+rent);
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
        const age=a-1,j=job(p);
        const label=age<20?'おこづかいの日':age>=65?'年金の日':j.name+'の給料日';
        const detail=age<20?(age<6?'2＋出目':'8＋出目×2')+'万円':age>=65?'580＋出目×32万円':'（基本給'+(j.pay+p.rank*15)+'＋出目×'+j.unit+'）×4年分';
        return spin(s,age<20?'home':'city',label,'収入マスで必ずストップ！ '+detail+'。',{kind:'salary',age});
      }
      case 'school':return learn(s,({6:'小学校に入学！',13:'中学校の部活選び',16:'高校生活のスタート',19:'未来を決める進路選択'})[a]);
      case 'love':return love(s);
      case 'career':return career(s);
      case 'retire':log(p,'仕事を引退');return report(s,'city','第二の人生へ',title(p)+'。退職金 '+gain(s,p,{cash:650+60*p.rank})+'。これからは収入マスで年金を受け取る。');
      case 'family':return choice(s,'baby','家族のアルバム','子どもが、将来の夢を話してくれた。どう応援する？',[
        opt('一緒に練習する','',{stat:1,plus:2,bond:2},4),
        opt('道具をそろえる','費用 100万円',{cash:-100,item:15},3)]);
      case 'leave':log(p,'子どもが旅立った');return report(s,'home','いってらっしゃい！','子どもが独立。感謝の手紙と、家族の記念品が届いた。'+gain(s,p,{item:(p.age+p.bond)%16,bond:3}));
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
      case 'landing':return event(s,tileFor(p,p.pos,p.age-1));
      case 'finish':{
        p.done=true;log(p,'ゴール ／ '+money(base(p)));
        return report(s,'sunset',p.name+'、'+a+'歳の旅立ち','大切な思い出に包まれ、穏やかに生涯を終えた。カードは'+p.items.length+'枚、ここまでの総資産は'+money(base(p))+'。');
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
    p.pos=destination(p,s.last);
    p.age++;p.turns++;
    const payday=tile(p.pos,p.age,p.route)==='pay';
    s.annual='';
    if(payday)s.queue.push('salary');
    
    if(p.pos===GOAL)s.queue.push('finish');
    else if(p.pos===408)s.queue.push('fork');
    else if(p.pos===420)s.queue.push(p.route==='summit'?'summit':'gift');
    else{
      if(p.kids.some(b=>p.age-b===18))s.queue.push('leave');
      if([6,13,16,19].includes(p.age))s.queue.push('school');
      else if([25,32,40,52,62,76].includes(p.age))s.queue.push('love');
      else if([30,45,55].includes(p.age))s.queue.push('career');
      else if(p.age===65)s.queue.push('retire');
      else if(p.kids.some(b=>[5,12].includes(p.age-b)))s.queue.push('family');
      else if(!payday)s.queue.push('landing');
    }
    if(p.pos%SPAN===0&&p.pos<384)s.queue.push('road');
    // A shared tile affects everybody even on a birthday with its own episode.
    if(tileFor(p,p.pos,p.age-1)==='all'&&!s.queue.includes('landing'))s.queue.push('landing');
    dispatch(s);
  }
  // A drawn result is saved before animation. Reloading never grants a second draw.
  function act(s,action,value){
    if(action==='draw'&&['ready','spin'].includes(s.phase)){
      if(!Number.isInteger(value)||value<1||value>10)throw Error('出目は1〜10');
      if(s.card?.test?.kind==='honor'&&!s.card.test.eligible.includes(value))return s;
      s.moving=s.phase==='ready';s.phase='rolling';s.value=value;
    }else if(action==='stop'&&s.phase==='rolling'){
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
  return {GOAL,ADULT,INTERVAL,SPAN,cape,trail,destination,create,player,title,job,family,money,signed,base,total,collection,ranking,tile,tileFor,act,cpu,draw,awards,candidates,activePath,roadTitle,roads,forkAt,lifeStage,simulate};

})();
if(typeof module!=='undefined')module.exports=Life;
