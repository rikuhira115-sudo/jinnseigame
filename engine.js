'use strict';
const Life = (() => {
  const D=typeof module==='undefined'?LifeData:require('./data.js');
  const {jobs,items,stats,sets,partners,homes,stories,boards,projects,types}=D;
  const GOAL=31*boards.length, ADULT=98, INTERVAL=24;
  const money=n=>n.toLocaleString('ja-JP')+'万円';
  const signed=n=>(n>0?'＋':'')+money(n);
  const player=s=>s.players[s.turn];
  const job=p=>jobs[p.job];
  const title=p=>p.done?'ゴール':p.age<6?'幼少期':p.age<13?'小学生':p.age<16?'中学生':p.age<19?'高校生':p.age<20?'進学・就職準備':p.age>=65?'引退・'+(job(p)?.name||'自由人'):job(p)?.name||'求職中';
  const family=p=>p.married?'既婚'+(p.kids.length?'・子ども'+p.kids.length+'人':''):p.partner>=0?'交際中':'独身';
  const setCount=(p,k)=>p.items.filter(i=>Math.floor(i/4)===k).length;
  const sum=arr=>arr.reduce((a,b)=>a+b,0);
  const collection=p=>(p.route==='port'?p.award:0)+sum(p.items.map(i=>items[i].value))+sets.filter((_,i)=>setCount(p,i)===4).length*3600;
  const total=p=>p.cash+homes[p.home][2]+p.equity+collection(p);
  const ranking=s=>s.players.slice().sort((a,b)=>total(b)-total(a));
  const tile=(pos,age,route='')=>{
    if(pos>=GOAL)return 'goal';
    if(pos===0)return 'start';
    if(pos===420)return route==='summit'?'summit':'gift';
    if(route==='summit'&&pos===432)return 'story';
    if(pos%INTERVAL===0)return 'pay';
    const t=boards[Math.floor(pos/31)][pos%31];
    if(age<6)return ['story','learn','story','story','find'][pos%5];
    if(age<20)return ({work:'learn',heart:'story',home:'rest'}[t]||t);
    return age>=65&&t==='work'?'show':t;
  };
  const create=(members,adult=false,control='share')=>{
    if(members.length<1||members.length>6)throw RangeError("1〜6人で遊べます");
    const players=members.map(({name,cpu},id)=>({
      id,name:name.trim().slice(0,12)||D.names[id],cpu:!!cpu,age:adult?20:0,pos:adult?ADULT:0,
      cash:adult?520:10,skill:adult?[8,8,8]:[0,0,0],home:0,equity:0,items:[],
      job:-1,rank:0,partner:-1,married:false,bond:0,kids:[],dream:0,pass:2,done:false,
      history:[],lastPay:0,route:"",award:0,seen:0,turns:0
    }));
    const s={version:3,players,turn:0,year:1,adult,control,phase:'ready',queue:[],card:null,annual:'',last:0};
    begin(s);return s;
  };
  function begin(s){
    const p=player(s);
    s.vignette=null;s.annual='';s.last=0;s.card=null;s.queue=[];s.phase='ready';
    if(p.age===20&&p.job<0)career(s,true);
  }
  const opt=(label,detail,e={},cpu=1)=>({label,detail,e,cpu});
  function card(s,phase,scene,heading,text,options=[],extra={}){
    s.phase=phase;s.card={scene,heading,text,options,...extra};
  }
  const choice=(s,...arg)=>card(s,'choice',...arg);
  const report=(s,scene,heading,text,positive=true)=>card(s,'report',scene,heading,text,[],{positive});
  const spin=(s,scene,heading,text,test)=>card(s,'spin',scene,heading,text,[],{test});
  function gain(p,e){
    const parts=[];
    if(e.cash){p.cash+=e.cash;parts.push(signed(e.cash))}
    if(e.stat!==undefined){p.skill[e.stat]+=e.plus||1;parts.push(stats[e.stat]+'＋'+(e.plus||1))}
    if(e.pass&&p.pass<5){p.pass++;parts.push('寄り道券＋1')}
    if(e.dream){p.dream+=e.dream;parts.push('夢の実績＋'+e.dream)}
    if(e.bond){p.bond+=e.bond;parts.push('絆＋'+e.bond)}
    if(e.rank){p.rank++;parts.push('昇進！ 基本給＋15万円')}
    if(e.item!==undefined){
      const item=items[e.item];
      if(p.items.includes(e.item)){p.cash+=item.value;parts.push('同じ品を売却 '+signed(item.value))}
      else{
        p.items.push(e.item);parts.push('「'+item.name+'」を収集');
        if(setCount(p,e.item>>2)===4)parts.push(sets[e.item>>2]+'完成！ 評価額＋3,600万円');
      }
    }
    return parts.join('　');
  }
  function log(p,msg){p.history.push(p.age+'歳　'+msg)}
  function career(s,initial=false){
    const p=player(s);
    const list=jobs.map(j=>{
      const now=p.job===j.id, locked=p.skill[j.stat]<j.need;
      const detail=(locked?stats[j.stat]+j.need+'で解放　':'')+j.pay+'＋出目×'+j.unit+'万　♡＋'+j.charm;
      return {...opt(j.name,detail,{job:j.id},j.pay+j.unit*(p.id%2?6:5)+j.charm*(p.id%3)*22),disabled:locked||now};
    });
    if(!initial)list.unshift(opt('今の仕事を続ける','昇進を維持 ／ '+stats[job(p).stat]+'＋2',{stat:job(p).stat,plus:2},job(p).pay+5.5*job(p).unit+p.rank*15+45));
    choice(s,'city',initial?'最初の職業を選ぼう':'転職フェア',initial?'収入マスで4年分を支給。年収は基本給＋専用の出目×単価。♡は恋愛の成功補正。':'転職すると昇進はリセット。能力を伸ばすと新しい仕事も選べる。',list,{grid:'jobs',initial});
  }
  function love(s){
    const p=player(s),mate=partners[p.partner];
    if(!mate){
      const list=partners.map(([name,intro,stat,color],i)=>opt(name,intro+' ／ '+stats[stat]+'重視',{date:i},p.skill[stat]+(p.id%6===i?5:0)));
      list.push(opt('自分の夢を追う','夢の実績＋2 ・ 魅力＋1',{dream:2,stat:2},p.id%4===3?100:0));
      choice(s,'love','運命の出会い','気になる人を誘おう。相手の好みと職業、魅力で成功の範囲が広がる。',list,{grid:'dates'});
    }else if(!p.married){
      choice(s,'love',mate[0]+'との休日','絆を深めるとプロポーズが成功しやすくなる。',[
        opt('プロポーズする','成功すれば結婚式へ',{propose:true},p.bond>=2?8:2),
        opt('星空デート','絆＋2 ・ 魅力＋1 ／ 30万円',{bond:2,stat:2,cash:-30},4),
        opt('別々の道を歩む','交際を終えて夢の実績＋2',{breakup:true,dream:2},0)]);
    }else{
      const list=[
        opt('家族で島を旅する','絆＋2 ・ 体力＋2 ／ 45万円',{bond:2,stat:1,plus:2,cash:-45},4),
        opt('ふたりの夢を実現','夢の実績＋2 ・ 魅力＋1',{dream:2,stat:2},3)];
      if(p.kids.length<3&&p.age<58)list.unshift(opt('子どもを迎える','家族が増える。独立まで収入マスごとに72万円',{child:true},6));
      else list.unshift(opt('記念日の贈り物','絆に応じて記念品を入手',{item:(p.bond+p.id)%16,bond:1},6));
      choice(s,'home',mate[0]+'と家族の時間','絆は収入マスでの家族の応援にもつながる。',list);
    }
  }
  function romance(s,id,propose){
    const p=player(s),mate=partners[id],charm=job(p)?.charm||0;
    const bonus=charm+Math.floor(p.skill[2]/22)+Math.floor(p.skill[mate[2]]/25)+(propose?p.bond:0);
    const target=Math.max(2,(propose?10:8)-bonus);
    spin(s,'love',propose?'一生をともに':'ふたりの帰り道',mate[0]+'に気持ちを伝えよう。職業＋'+charm+'、能力・絆＋'+(bonus-charm)+'。'+target+'以上で成功！',{kind:'love',target,id,propose});
  }
  function shop(s){
    const p=player(s);
    const list=items.filter(x=>!p.items.includes(x.id)).map(x=>({
      ...opt(x.name,x.cost+'万 → 評価 '+x.value+'万',{item:x.id,cash:-x.cost},x.value-x.cost+setCount(p,x.id>>2)*450),
      disabled:p.cash<x.cost
    }));
    list.push(opt('お店を手伝う','手当をもらう',{cash:p.age<20?4:35},25));
    choice(s,'shop','島の宝物市','4点ずつそろえると、シリーズごとに評価額が3,600万円アップ。',list,{grid:'market'});
  }
  function house(s){
    const p=player(s),sell=homes[p.home][2]+p.equity;
    const list=homes.map(([name,cost,value,rent],home)=>({
      ...opt(name,signed(sell-cost)+' ／ 収入時＋'+rent+'万',{home,cash:sell-cost},rent*100),
      disabled:p.home===home||p.cash+sell<cost
    }));
    list.push(opt('今の家で暮らす','ご近所の手伝いで＋40万円',{cash:40},homes[p.home][3]*100+50));
    choice(s,'home','海の見える不動産屋','持ち家は今の評価額で下取り。庭や部屋を貸すと収入マスで追加収入。',list);
  }
  function story(s){
    const p=player(s);
    let a=p.age<6?0:p.age<20?0:p.age<65?9:18;
    if(p.age<6){
      const baby=['はじめての一歩','おしゃべりに夢中','積み木の大きなお城','お気に入りの長ぐつ','初めてのおつかい'][p.age-1];
      return learn(s,baby);
    }
    const idx=a+((p.seen++*7+p.id*2)%(a===9?15:9));
    const [head,text,scene,stat,action,ending]=stories[idx];
    s.vignette=idx;
    const cash=p.age<20?3:32;
    choice(s,scene,head,text,[
      opt(action,stats[stat]+'＋2 ／ '+signed(cash),{stat,plus:2,cash,ending},5),
      opt('仲間を呼ぶ','魅力＋1 ・ 寄り道券＋1',{stat:2,pass:true,ending:'助け合いの輪が広がり、島の案内人から寄り道券をもらった。'},p.pass<1?8:2),
      opt('記録を作品にする','夢の実績＋1 ・ 知力＋1',{dream:1,stat:0,ending:'この日のことを絵日記に。いつか自分の作品を発表しよう。'},p.id%3===0?6:3)]);
  }
  function learn(s,head='今年、何を磨く？'){
    const p=player(s);
    const labels=p.age<6?['絵本をめくる','公園で遊ぶ','歌ってみる']:p.age<20?['科学部','運動部','演劇部']:['資格の勉強','島一周ジョギング','交流パーティー'];
    choice(s,p.age<6?'babyPlay':p.age<20?'school':'park',head,p.age<6?'小さな発見がいっぱい。今日はどんな一日にしよう？':'能力を伸ばすと、選べる仕事が増えて挑戦や恋愛にも有利になる。',labels.map((v,i)=>opt(v,stats[i]+'＋3',{stat:i,plus:3},p.id%3===i&&p.skill[i]<30?100:40-p.skill[i])));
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
      opt('優勝を目指す',stats[stat]+'勝負 ／ '+target+'以上で'+money(prize),{contest:{target,prize,stat}},6),
      opt('運営側に回る',signed(Math.round(prize/4))+' ・ '+stats[stat]+'＋1',{cash:Math.round(prize/4),stat},target>6?7:3)
    ]);
  }
  function work(s){
    const p=player(s),j=job(p);
    choice(s,'city',j.name+'の仕事の日','スキルを磨いて昇進するか、大仕事に挑むか。',[
      opt('昇進試験へ',stats[j.stat]+'で成功率アップ ／ 基本給＋15万',{promotion:true},p.rank<4&&p.age<52?9:1),
      opt('特別プロジェクト','出目×'+(Math.ceil(j.unit/5))+'万円の賞与',{pay:true},7),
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
      case 'market':return shop(s);
      case 'show':return challenge(s);
      case 'find':return spin(s,'sea','砂の中に光るもの','波が引くたび何かが見える。大きい目ほど高価なお宝！',{kind:'treasure',group:(p.pos+p.age)%4});
      case 'rest':return choice(s,'park','木陰でひとやすみ','島じゅうにいい風が吹いている。今日はどんな休日にする？',[
        opt('遠くまで散歩','体力＋2 ・ 寄り道券＋1',{stat:1,plus:2,pass:true},p.pass<2?6:1),
        opt('作品づくり','夢の実績＋2 ・ 知力＋1',{dream:2,stat:0},4),
        opt('広場でバザー','ルーレットでお宝を発掘',{event:'find'},5)]);
    }
    throw Error('Unknown event '+t);
  }
  function applyChoice(s,i){
    const p=player(s),c=s.card,o=c.options[i];
    if(!o||o.disabled)return;
    const e=o.e;
    if(e.reconsider){s.queue.unshift('fork');return dispatch(s)}
    if(e.route==='summit'&&!e.confirm){
      return choice(s,'sea','本当に星降り岬へ進む？','お宝'+p.items.length+'点とセットボーナス（合計'+money(collection(p))+'）をすべて失います。最後の収入はなく、寿命が短くなります。現金と家は残ります。',[
        opt('分かれ道に戻る','お宝はまだ残ります',{reconsider:true},0),
        opt('お宝を手放して進む','この決定は取り消せません',{route:'summit',confirm:true},10)]);
    }
    if(e.route){
      if(e.route==='summit'){
        p.discarded=collection(p);p.lostItems=p.items.length;
        log(p,'お宝'+p.lostItems+'点を手放した（評価額'+money(p.discarded)+'）');
        p.items=[];
      }
      p.route=e.route;
      const name=p.route==='summit'?'星降り岬':'思い出の港';
      log(p,name+'ルートを選択');
      return report(s,'sea',name+'へ出発！',p.route==='summit'?'お宝を手放して近道へ。残り9マス。最後の収入は受け取れない。':'お店や寄り道を楽しもう。420マス目で記念品を受け取れる。');
    }
    if(e.event){
      if(e.passCost)p.pass--;
      return event(s,e.event);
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
      if(c.initial)s.queue.unshift('ready');
      return report(s,'city',job(p).name+'に就職！','新しい名刺を受け取った。年収 '+job(p).pay+'＋出目×'+job(p).unit+'万円。');
    }
    if(e.breakup){p.partner=-1;p.bond=0}
    if(e.child){
      p.kids.push(p.age);p.bond+=2;log(p,'子どもを迎えた');
      return report(s,'baby','家族が増えました！','小さな手が指をぎゅっと握った。絆＋2。これから18年間、成長を見守ろう。');
    }
    if(e.home!==undefined){p.home=e.home;p.equity=0;log(p,homes[p.home][0]+'に引っ越し')}
    const detail=gain(p,e);
    report(s,c.scene,e.ending||o.label,detail||'次の一年へ。');
  }
  function resolve(s,n,test){
    const p=player(s);
    const ok=n>=test.target;
    switch(test.kind){
      case 'love':{
        const name=partners[test.id][0];
        if(!ok){
          if(test.propose)p.bond++;
          return report(s,'love','もう少し時間をかけよう',name+'と夕暮れまで話した。'+gain(p,{stat:2})+(test.propose?' ・ 絆＋1':''),false);
        }
        if(!test.propose){p.partner=test.id;p.bond=1;log(p,name+'と交際開始');return report(s,'love','ふたりの物語が始まる',name+'も同じ気持ちだった！ 次の縁結びでデートかプロポーズを選ぼう。')}
        p.married=true;p.bond+=3;log(p,name+'と結婚！');
        return report(s,'wedding','結婚おめでとう！',name+'と海のチャペルで誓いを交わした。お祝い '+gain(p,{cash:500}));
      }
      case 'promotion':return report(s,'city',ok?'新しい肩書き！':'次に向けて特訓',gain(p,ok?{rank:true}:{stat:job(p).stat,plus:2}),ok);
      case 'pay':return report(s,'city',job(p).name+'の特別賞与',gain(p,{cash:n*(Math.ceil(job(p).unit/5))}));
      case 'treasure':{
        const id=test.group*4+(n===10?3:n>=8?2:n>=5?1:0);
        return report(s,'treasure',items[id].name+'を見つけた！',gain(p,{item:id}));
      }
      case 'contest':return report(s,'show',n===10?'伝説のパフォーマンス！':ok?'優勝おめでとう！':'悔しさをバネに',gain(p,ok?{cash:test.prize*(n===10?3:1),dream:1}:{stat:test.stat,plus:2}),ok);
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
    s.card=null;
    switch(task){
      case 'ready':s.phase='ready';return;
      case 'salary':{
        const age=a-1,j=job(p);
        const label=age<20?'おこづかいの日':age>=65?'年金の日':j.name+'の給料日';
        const detail=age<20?(age<6?'2＋出目':'8＋出目×2')+'万円':age>=65?'580＋出目×32万円':'（基本給'+(j.pay+p.rank*15)+'＋出目×'+j.unit+'）×4年分';
        return spin(s,age<20?'home':'city',label,'収入マスで必ずストップ！ '+detail+'。',{kind:'salary',age});
      }
      case 'school':return learn(s,({6:'小学校に入学！',13:'中学校の部活選び',16:'高校生活のスタート',19:'未来を決める進路選択'})[a]);
      case 'love':return love(s);
      case 'career':return career(s);
      case 'retire':log(p,'仕事を引退');return report(s,'city','第二の人生へ',title(p)+'。退職金 '+gain(p,{cash:650+60*p.rank})+'。これからは収入マスで年金を受け取る。');
      case 'family':return choice(s,'baby','家族のアルバム','子どもが、将来の夢を話してくれた。どう応援する？',[
        opt('一緒に練習する','絆＋2 ・ 体力＋2',{stat:1,plus:2,bond:2},4),
        opt('道具をそろえる','100万円で夢の実績＋3',{cash:-100,dream:3},3)]);
      case 'leave':log(p,'子どもが旅立った');return report(s,'home','いってらっしゃい！','子どもが独立。感謝の手紙と、家族の記念品が届いた。'+gain(p,{item:(p.age+p.bond)%16,bond:3}));
      case 'fork':{
        const gap=Math.max(0,...s.players.map(q=>total(q)-total(p)));
        return choice(s,'sea','最後の分かれ道','首位との差は'+money(gap)+'。星降り岬ではお宝'+p.items.length+'点とセット特典（計'+money(collection(p))+'）をすべて失い、最後の収入もなし。近道で寿命も短くなる。',[
          opt('思い出の港　｜　残り26マス','お宝を残し、記念盾1,500万円と最後の収入を受け取る',{route:'port'},5),
          opt('星降り岬　｜　残り9マス','420マス目で8・9・10なら首位との差の4割・7割・全額を獲得。1〜7は参加賞のみ',{route:'summit'},gap>Math.max(4400,collection(p)*1.35)||gap>13500?9:1)]);
      }
      case 'summit':return challenge(s,true);
      case 'gift':
        p.award=1500;log(p,'港の記念盾を受賞');
        return report(s,'treasure','思い出の港の記念盾','島への貢献が認められた！ 記念盾の評価額＋1,500万円。');
      case 'landing':{
        const t=tile(p.pos,a-1,p.route);
        if(!p.pass || a<6 || a===20)return event(s,t);
        const extra=a<20?['learn','show','market']:a>=65?['heart','market','show']:['heart','work','market','home'];
        const list=[opt(types[t][0]+'マスへ','そのまま進む',{event:t},5)];
        for(const x of extra)if(x!==t)list.push(opt(types[x][0]+'へ寄り道','寄り道券 −1',{event:x,passCost:true},x==='heart'&&!p.married&&p.id%4!==3?8:x==='market'&&p.items.length<10&&p.cash>3200?7:2));
        return choice(s,'park','どこに立ち寄る？','寄り道券は4年に1枚補充。持てるのは5枚まで。',list,{grid:'route'});
      }
      case 'finish':{
        const bonus=p.dream*55+p.bond*35+Math.max(0,100-a)*90;
        p.cash+=bonus;p.done=true;log(p,'ゴール ／ '+money(total(p)));
        return report(s,'sunset',p.name+'、'+a+'歳の旅立ち','夢 '+money(p.dream*55)+'、絆 '+money(p.bond*35)+'、到着ボーナス '+money(Math.max(0,100-a)*90)+'。思い出に包まれ、穏やかに生涯を終えた。');
      }
      case undefined:return next(s);
    }
  }
  function next(s){
    if(s.players.every(q=>q.done)){s.phase='results';s.card=null;return}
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
    if(p.turns%4===0)p.pass=Math.min(5,p.pass+1);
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
    dispatch(s);
  }
  // A drawn result is saved before animation. Reloading never grants a second draw.
  function act(s,action,value){
    if(action==='draw'&&['ready','spin'].includes(s.phase)){
      if(!Number.isInteger(value)||value<1||value>10)throw Error('出目は1〜10');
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
  function draw(){
    const bytes=new Uint8Array(1);
    do{crypto.getRandomValues(bytes)}while(bytes[0]>=250);
    return bytes[0]%10+1;
  }
  return {GOAL,ADULT,INTERVAL,cape,trail,destination,create,player,title,job,family,money,signed,total,collection,ranking,tile,act,cpu,draw};
})();
if(typeof module!=='undefined')module.exports=Life;
