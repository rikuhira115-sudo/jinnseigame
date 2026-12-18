'use strict';
const Life = (() => {
  const D=typeof module==='undefined'?LifeData:require('./data.js');
  const C=typeof module==='undefined'?Chapters:require('./chapters.js');
  const J=typeof module==='undefined'?Journey:require('./journey.js');
  const E=typeof module==='undefined'?Episodes:require('./stories.js');
  const Quiz=typeof module==='undefined'?IslandQuiz:require('./quiz.js');
  const {jobs,items,stats,partners,homes,projects}=D;
  const R=typeof module==='undefined'?Rules:require('./rules.js');
  const GOAL=434,ADULT=96,INTERVAL=24,SPAN=12,PRIZE=R.prize;
  const clamp=(v,lo=0,hi=100)=>Math.max(lo,Math.min(hi,v));
  const money=n=>n===0?'0円':Number.isInteger(n)&&n>=10000&&n%10000===0?(n/10000)+'億円':n.toLocaleString('ja-JP',{maximumFractionDigits:2})+'万円';
  const signed=n=>(n>0?'＋':n<0?'−':'')+money(Math.abs(n));
  const player=s=>s.players[s.turn];
  const job=p=>jobs[p.job];
  const studying=p=>p.track==='college'&&p.age<22;
  const working=p=>p.job>=0&&p.age<65&&!p.done;
  const adultWorker=p=>working(p)&&p.age>=20;
  const title=p=>p.done?'ゴール':p.age<6?'幼少期':p.age<12?'小学生':p.age<15?'中学生':p.age<18?'高校生':studying(p)?'大学生':p.age>=65?'引退・'+role(p):role(p)||'進路選び';
  const family=p=>p.married?'既婚'+(p.kids.length?'・子ども'+p.kids.length+'人':''):p.partner>=0?'交際中':'独身';
  const collection=p=>p.items.reduce((sum,id)=>sum+items[id].value,0);
  const base=p=>J.cars[p.car||0][2]+p.cash+homes[p.home][2]+collection(p);
  const total=p=>(base(p)*60+p.prize)/60;
  const ranking=s=>s.players.slice().sort((a,b)=>total(b)-total(a));
  const awards=[
    ['長生きで賞','歳','sun',p=>p.age],
    ['カード王で賞','枚','cards',p=>p.items.length],
    ['子だくさんで賞','人','people',p=>p.kids.length],
    ['大きなお家で賞','', 'home',p=>p.home],
    ['お仕事がんばったで賞','回','case',p=>p.effort],
    ['ものしりで賞','', 'book',p=>C.levels[C.level(p.skill[0])]],
    ['スポーツ王で賞','', 'leaf',p=>C.levels[C.level(p.skill[1])]],
    ['人気者で賞','', 'heart',p=>C.levels[C.level(p.skill[2])]],
    ['優勝いっぱいで賞','勝','trophy',p=>p.wins],
    ['カード博士で賞','種類','gem',p=>new Set(p.items).size]
  ].map(([name,unit,icon,score],id)=>({name,unit,icon,score,id}));
  function candidates(s){
    return awards.filter(a=>!s.honors.some(h=>h.id===a.id)).map(a=>a.id+1);
  }
  function present(s,n){
    const prior=ranking(s).map(p=>p.id),a=awards[n-1],high=Math.max(...s.players.map(a.score));
    const winners=s.players.filter(p=>a.score(p)===high);
    // Sixtieths of a 万円 keep all possible splits (1–6 winners) exact.
    const units=PRIZE*60/winners.length;
    winners.forEach(p=>{p.prize+=units;log(p,a.name+'　'+money(units/60))});
    const record={prior,id:a.id,winners:winners.map(p=>p.id),score:high,share:units/60};
    s.honors.push(record);
    const recipient=winners.length===s.players.length&&winners.length>1?'全員が同率1位！':winners.map(p=>p.name).join('・')+' が受賞！';
    report(s,'show',a.name,recipient);
    s.card.honor=record;
    s.queue.push(s.honors.length===4?'results':'raffle');
  }
  // Everyone follows the same road. Six optional paths rejoin the common road without stopping.
  const forks=[120,168,216,264,312,360];
  // Two roads at four junctions, three at the two remaining junctions.
  const lanes=v=>[168,264].includes(v)?[0,1,2]:[216,360].includes(v)?[0,2]:[0,1];
  const lifeStage=age=>age<6?0:age<18?1:age<65?2:3;
  const forkAt=pos=>forks.find(v=>pos>=v&&pos<v+SPAN);
  const activePath=(p,pos=p.pos)=>p.paths?.[forkAt(pos)];
  const roadTitle=(p,pos=p.pos)=>p.route==='summit'?'星降り岬':p.route==='port'?'思い出の港':
    activePath(p,pos)?.lane===2?J.roads[forks.indexOf(forkAt(pos))][0]:activePath(p,pos)?.lane?(p.age<18||studying(p)?'友だちの小道':p.married?'家族の小道':'恋の小道'):'みんなの道';
  function junction(s){
    const p=player(s),kid=p.age<18||studying(p);
    const label=kid?'友だちの小道':p.married?'家族の小道':'恋の小道';
    const [theme,hint,icon]=J.roads[forks.indexOf(p.pos)];
    const take=(!p.married&&p.partner>=0)||((p.age+p.id+p.items.length)%3===0);
    const options=[
      opt('みんなの道','日常の出来事や大会を巡る',{lane:0,icon:'map'},take?1:6),
      opt(label,kid?'友だちと遊ぶ機会が多い':p.married?'家族の時間が多い':'出会いや再会が多い',{lane:1,icon:'heart'},take?6:1),
      opt(theme,hint,{lane:2,icon},(p.id+p.firstRoll+forks.indexOf(p.pos))%3===0?8:2)
    ];
    choice(s,'park','ちょっと寄り道する？','少し先で合流。どの道を通る？　道の色で見分けよう。',lanes(p.pos).map(i=>options[i]),{grid:'roads'});
  }
  const ring=['story','learn','heart','cash','work','bad','show','rest','work','learn','all','friend','show','bad','rest','story','heart','learn','work','cash','all','work','story'];
  // The story selector is independent from the four board symbols.
  function space(kind){
    if(kind==='friend'||kind==='heart')return 'heart';
    if(kind==='bad'||kind==='pay')return kind;
    return 'good';
  }
  function tile(pos,age,route='',paths={},laneOverride,student=false,stride=1){
    if(pos>=GOAL)return 'goal';
    if(pos===0)return 'start';
    if(route==='summit'&&pos>408)return 'summit';
    if(pos===420)return 'gift';
    if(pos%24===0)return 'pay';
    const k=pos%24,block=Math.floor(pos/24),base=forkAt(pos);
    const side=base!=null?(laneOverride??paths[base]?.lane):0;
    if(side===2)return 'detour';
    if(side===1&&k<11)return age<20||student?'friend':'heart';
    if(k===4)return 'find';
    if(k===16&&age>=6)return 'quiz';
    let t=ring[(k-1+block*7)%23];
    if(k===8)t=['work','cash','heart','learn','bad'][block%5];
    if(k===12&&stride===4)t=['all','show','learn','work'][block%4];
    if(k===20&&stride===4)t=['bad','heart','work','cash','show'][block%5];
    if(age<6)return k%3===0?'rest':k%3===2?'learn':'story';
    if(age<18||student)return t==='work'?'learn':t==='heart'?'friend':t;
    if(t==='heart'&&age<20)return 'friend';
    if(t==='work'&&age>=65)return 'story';
    return t;
  }
  function ageAt(p,v){
    if(v<=p.pos)return p.age;
    if(p.route==='summit'||p.pos>=408)return p.age+1;
    const stride=p.stride||1,offset=p.start||0;
    const expected=(v-offset)/24*({1:4.95,2:2.79,4:1.61}[stride]);
    const age=Math.round(v*5/24+clamp(((p.turns||0)+1-expected)*.8,-5,6));
    const min=p.age+1;
    if(v===408)return clamp(Math.max(min,age),80,93);
    return Math.max(p.age,Math.min(Math.ceil(v*5/24)+6,Math.max(min,age)));
  }
  const tileFor=(p,pos,age=ageAt(p,pos),lane)=>tile(pos,age,p.route,p.paths,lane,p.track==='college'&&age<22,p.stride);
  const create=(members,adult=false,control='share',mode='normal')=>{
    if(!R.modes[mode])throw RangeError('時間設定');
    if(members.length<1||members.length>6)throw RangeError("1〜6人で遊べます");
    const players=members.map(({name,cpu,gender},id)=>({
      promises:[],gender:(gender??id%2)===1?1:0,car:0,stage:0,reel:[],origins:[],
      id,name:name.trim().slice(0,12)||D.names[id],cpu:!!cpu,age:adult?20:0,pos:adult?ADULT:0,
      start:adult?ADULT:0,stride:R.modes[mode].stride,used:false,hand:{},friends:[],tutorials:[],
      cash:adult?600:50,skill:adult?[8,8,8]:[0,0,0],home:0,items:[],paths:{},wins:0,effort:0,prize:0,episodes:{},
      job:-1,partner:-1,married:false,kids:[],done:false,gifts:{},lastTrouble:-10,
      history:[],lastPay:0,route:'',award:0,turns:0,children:[],dream:0,dates:0,track:'',seen:{},houseAt:null,joined:0,firstRoll:0
    }));
    const s={version:11,mode,chapters:[],asked:[],players,honors:[],shared:0,turn:0,year:1,adult,control,phase:'ready',queue:[],card:null,last:0};
    players.forEach(q=>remember(q,adult?'20歳、新しい町へ':'海辺の町で誕生！',adult?'city':'babyPlay',adult?null:'shoe'));
    begin(s);return s;
  };

  function begin(s){
    const p=player(s);
    p.used=false;s.pending=null;s.vignette=null;s.newCard=null;s.last=0;s.card=null;s.queue=[];s.phase='ready';
    if(!p.turns){
      if(p.age===20&&p.job<0){
        if(!s.chapters.includes(20))s.queue.push('chapter20');
        s.queue.push('hire','ready');return dispatch(s);
      }
      log(p,'海辺の町で誕生！');
    }
  }
  function tip(s,key){
    const p=player(s);
    if(p.cpu||p.tutorials.includes(key))return;
    p.tutorials.push(key);s.card.tip=key;
  }
  function announce(s,label,icon='flag'){
    s.card.notice={label,icon};log(player(s),label);
    remember(player(s),label,s.card.scene,s.vignette,s.card.child);
  }
  const opt=(label,detail,e={},cpu=1)=>({label,detail,e,cpu});
  function card(s,phase,scene,heading,text,options=[],extra={}){
    s.phase=phase;s.card={scene,heading,text,options,...extra};
    if(phase==='report'&&s.newCard!=null){s.card.item=s.newCard;s.newCard=null}
  }
  const choice=(s,...arg)=>card(s,'choice',...arg);
  const report=(s,scene,heading,text,positive=true)=>card(s,'report',scene,heading,text,[],{positive});
  const spin=(s,scene,heading,text,test)=>card(s,'spin',scene,heading,text,[],{test});
  function modify(p,i,delta){
    const old=p.skill[i];p.skill[i]=Math.max(0,old+delta);
    return p.skill[i]-old;
  }
  function gain(s,p,e){
    const parts=[];
    if(e.cash){p.cash+=e.cash;parts.push(signed(e.cash))}
    if(Number.isInteger(e.stat)){
      const delta=modify(p,e.stat,e.plus??1);
      parts.push(stats[e.stat]+(delta>0?'アップ':delta<0?'ダウン':'は変化なし'));
    }
    if(e.item!=null){
      p.items.push(e.item);origin(p,e.item,e.source||s.card?.heading||roadTitle(p));
      if(p===player(s))s.newCard=e.item;
      parts.push('「'+items[e.item].name+'」カードを獲得！');
    }
    if(e.win)p.wins++;
    return parts.join('　');
  }
  function log(p,msg){p.history.push(p.age+'歳　'+msg)}
  function remember(p,label,scene,prop,child,group){
    p.reel.push({age:p.age,job:p.job,partner:p.partner,label,scene,prop,child,group,house:p.home,car:p.car});
  }
  function role(p){return p.stage?J.careers[p.job][p.stage-1]:job(p)?.name||''}
  const active=s=>s.players.filter(q=>!q.done&&q.route!=='summit');
  const cast=list=>list.map(({id,age,gender})=>({id,age,gender}));
  function origin(p,id,source){
    p.origins.push({id,age:p.age,source});

  }
  function trade(s,id,give,take,yes){
    const p=player(s),q=s.players[id],dupe=(a,k)=>a.items.filter(x=>x===k).length>=2;
    if(s.phase!=='ready'||p.cpu||p.done||!q||q.done||p===q||p.traded===p.turns||give===take||
      !dupe(p,give)||!dupe(q,take)||!yes||(q.cpu&&items[give].value<items[take].value&&q.items.includes(give)))return false;
    for(const [a,b,out,get] of [[p,q,give,take],[q,p,take,give]]){
      a.items.splice(a.items.lastIndexOf(out),1,get);
      const k=a.origins.findLastIndex(x=>x.id===out);
      if(k>=0)a.origins.splice(k,1);
      origin(a,get,b.name+'と交換');log(a,b.name+'と交換して「'+items[get].name+'」を手に入れた');
    }
    p.traded=p.turns;return true;
  }
  function odds(count){return clamp(count,1,9)}
  function applyRate(p,j){
    if(j.base===10)return 10;
    return odds(j.base+C.level(p.skill[j.stat])+(p.degree?1:0)+(p.job===24?2:0));
  }
  const examRate=p=>odds(4+C.level(p.skill[0]));
  const payText=(j,i=0)=>(j.fixed?'固定 ':'出目×')+money(j.pay[i]);
  function nextYear(p){
    if(!working(p)||p.stage>=3)return null;
    let due=p.joined+R.promotionYears[p.stage];
    if(p.job===12&&p.stage===0&&C.level(p.skill[1])>=3)due-=3;
    due=Math.max(due,p.retryPromotion||0,p.lastPromotion!=null?p.lastPromotion+1:0);
    return due>=(p.job===14?35:65)?null:due;
  }
  function nextPromotion(p){
    const y=nextYear(p);
    return y?y+'歳に'+J.careers[p.job][p.stage]+'の昇格試験':p.job===14?'35歳でコーチへ':p.age<65?'65歳で引退':'年金生活';
  }
  function unlock(p){
    if(!p.employed){
      p.employed=true;
      Object.assign(p.hand,{house:1,car:1,career:1});
    }
    if(adultWorker(p))p.hand.social=1;
  }
  function enter(s,id,initial,success=true){
    const p=player(s);
    if(!initial&&!success){
      report(s,'city','今回は不採用',role(p)+'の仕事と勤続年数はそのまま。転職カードを1枚使いました。',false);
      announce(s,jobs[id].name+'への転職に再挑戦しよう','case');return;
    }
    p.job=success?id:24;p.stage=0;p.retryPromotion=0;p.lastPromotion=null;p.joined=p.age;unlock(p);
    p.firstJob??=p.job;
    const j=job(p),label=j.name+(initial?'に就職！':'に転職！');
    report(s,'city',label,(!success?jobs[id].name+'は不採用。フリーターから再挑戦しよう。':j.work+'。')+
      (initial?'住宅購入券・自動車購入券・転職カードを受け取りました。':'新しい仕事に挑戦！'));
    s.card.feature=payText(j)+' ／ 収入日ごと';
    if(initial){tip(s,'work');if(adultWorker(p))s.card.text+=' 恋愛カードで友人も誘えます。'}
    if(!success)remember(p,jobs[id].name+'の就活で不採用','city','letter');
    announce(s,label,'case');
  }
  function promotionExam(s){
    const p=player(s),j=job(p);
    const level=C.level(p.skill[j.stat]);
    const target=odds(5+level-p.stage);
    const name=J.careers[p.job][p.stage];
    testRoll(s,'city',name+'への昇格試験',target,'promotion','昇格','今の役職を継続');
    s.card.odds=stats[j.stat]+' '+C.grade(p.skill[j.stat]);
  }
  function promote(s){
    const p=player(s),j=job(p);p.stage++;p.effort++;p.retryPromotion=0;p.lastPromotion=p.age;
    const item=p.job<24?32+p.job:67+p.job-24;
    const r=J.careers[p.job],label=role(p)+'に昇進！';
    report(s,'city',label,r[p.stage+2]+(p.stage===3?' '+gain(s,p,{item,source:label}):''));
    s.card.feature=j.name+'　'+payText(j,p.stage);announce(s,label,'case');
  }
  function career(s,initial=false){
    const p=player(s);
    const list=D.openings.filter(id=>id!==p.job).map(id=>{
      const j=jobs[id],rate=applyRate(p,j),late=id===14&&p.age>=35;
      const score=(j.pay[0]*(j.fixed?1:5.5)+(j.hit||0)/10)*(.27+.073*rate)
        +(id===D.openings[(p.id*3+p.firstRoll)%D.openings.length]?2600:0)+(p.id*11+id*5+p.age)%13*70;
      return {...opt(j.name,late?'35歳で引退':rate*10+'%　'+payText(j),{job:id,rate},score),disabled:late};
    });
    choice(s,'city',initial?'希望する仕事を選ぼう':'転職カードを使う',initial?'不採用ならフリーターとして出発。職業を選ぶと詳しく比較できます。':'不採用なら今の仕事を継続。応募するとカードを1枚使います。',list,{grid:'jobs',initial});
  }
  function studyPath(s,failed=false){
    const p=player(s),rate=examRate(p);
    const list=[opt('就職する','今から就活。不採用ならフリーター',{track:'work',icon:'case'},5),
      opt('フリーター','採用100％・出目×310万円／転職しやすい',{track:'part',icon:'bag'},p.firstRoll===1?7:1)];
    if(!failed)list.splice(1,0,opt('大学を受験','合格 '+rate*10+'％・学費 −'+money(R.tuition)+'／不合格なら再選択',{track:'college',icon:'book'},p.firstRoll%2===0?8:3));
    choice(s,'school',failed?'不合格。次の一歩を決めよう':'高校卒業、その先は？',failed?'学費の支払いはありません。今から仕事を始めよう。':'大学は22歳で卒業。専門能力を磨き、就職率＋10ポイント。学費は残高不足でも進学可能です。',list);
    if(!failed){announce(s,'高校を卒業！','book');tip(s,'exam')}
    else remember(p,'大学受験で不合格','school','letter');
  }
  function testRoll(s,scene,title,rate,kind,yes,no,other={}){
    const test={kind,target:rate,...other};
    if(rate===10)return resolve(s,1,test);
    spin(s,scene,title,(rate===1?'1':'1〜'+rate)+'で'+yes+'。'+(rate===9?'10':rate+1+'〜10')+'で'+no+'。',test);
  }
  function contact(p,id){
    return p.friends.find(f=>f.id===id);
  }
  const stars=id=>'★'.repeat(D.partnerJobs[id].stars);
  const affection=(id,base)=>Math.round(base*[0,1.25,1,.75][D.partnerJobs[id].stars]);
  function meet(s,preferOld=false){
    const p=player(s),pool=partners.map((_,i)=>i).filter(i=>partners[i][4]!==p.gender);
    const fresh=pool.filter(i=>!contact(p,i)),old=p.friends;
    const k=p.id+p.firstRoll+p.pos+old.length;
    const repeat=old.length&&(!fresh.length||preferOld||s.last%3===0);
    const id=repeat?old[k%old.length].id:fresh[k%fresh.length];
    const name=partners[id][0];
    let f=contact(p,id);
    if(!f){f={id,age:p.age,affinity:0,dates:0,retry:0};p.friends.push(f)}
    f.affinity=clamp(f.affinity+affection(id,repeat?15:20));
    const title=repeat?name+'と再会！':name+'と友だちに！';
    const story=repeat?f.age+'歳で出会ったあの日の話で盛り上がった。':p.age<18||studying(p)?'同じクラスで隣の席になった。将来の夢を語り合った。':'町の集まりで意気投合。今度また会う約束をした。';
    report(s,p.age<18?'school':'park',title,story+'　'+stars(id));
    s.card.friend=id;announce(s,title,'people');tip(s,'friend');
  }
  const relation=(p,id)=>p.partner===id?p.married?'結婚':'交際中':'友人';
  function loveRate(p,f,kind){
    const level=C.level(p.skill[2]);
    if(kind==='date')return odds(5+Math.floor(f.affinity/25)+Math.floor(level/2));
    return odds((kind==='marry'?0:1)+Math.floor(f.affinity/20)+Math.min(f.dates,2)+Math.floor(level/2));
  }
  function available(s,p,f){
    return !!f&&partners[f.id][4]!==p.gender&&(!s.players.some(q=>q!==p&&q.partner===f.id))&&
      (p.partner===-1||p.partner===f.id);
  }
  function cardReason(p,id){
    if(p.done||p.route==='summit')return 'この道では使用できません';
    if(p.used)return 'この手番は使用済み';
    if(!p.hand[id])return '未所持';
    if(id==='social'&&!adultWorker(p))return '20〜64歳の社会人限定';
    if(['career','house','car'].includes(id)&&!working(p))return '就職後〜64歳';
    if(id==='house'&&p.home||id==='car'&&p.car)return '購入済み';
    if(id==='house'&&p.cash<homes[1][1]||id==='car'&&p.cash<J.cars[1][1])return '資金不足';
    return '';
  }
  function consume(s,id){
    const p=player(s);
    if(s.pending!==id||cardReason(p,id))return false;
    if(id!=='social')p.hand[id]--;
    p.used=true;s.pending=null;s.queue=['ready'];log(p,R.cards[id][0]+'を使用');return true;
  }
  function meetList(s){
    const p=player(s);
    const list=p.friends.map(f=>{
      const name=partners[f.id][0],ok=available(s,p,f);
      return {...opt(name,ok?stars(f.id)+'　'+relation(p,f.id):'ほかの人と交際中',{person:f.id},20+f.affinity),disabled:!ok};
    });
    if(p.partner>=0)return meetMenu(s,p.partner);
    list.push(opt('交流会に行く','費用0円・友人と出会うか再会する',{meet:true,icon:'people'},1));
    choice(s,'park','誰と過ごす？','気になる人を選ぼう。交流会で新しい出会いを探すこともできます。',list,{grid:'dates'});
  }
  function meetMenu(s,id){
    const p=player(s),f=contact(p,id);if(!available(s,p,f))return;
    const list=[{...opt('デートに誘う','行き先と費用を選ぶ',{plan:id,icon:'heart'},6),disabled:p.cash<R.outings[0][1]}];
    if(!p.married){
      const kind=p.partner===id?'marry':'confess',rate=loveRate(p,f,kind);
      const need=kind==='marry'&&f.affinity<60;
      const cooldown=f.retry>p.age;
      list.push({...opt(kind==='marry'?'プロポーズ':'告白する',
        cooldown?f.retry+'歳から再挑戦':need?'もっと仲良くなってから':rate*10+'％で'+(kind==='marry'?'結婚＋お祝い':'交際開始')+'／失敗は2年後に再挑戦',
        {romance:kind,id,rate,icon:'heart'},rate>=5||f.affinity>=75?12:3),disabled:need||cooldown});
    }else{
      list.push(opt('家族旅行',p.car===1?'無料':'−45万円',{trip:true,icon:'map'},3));
      if(p.kids.length<3&&p.age<=55)list.push(opt('子どもを迎える','誕生祝い／入学時 −120万円・25歳から収入',{birth:true,icon:'people'},p.kids.length<1+p.id%3?14:1));
    }
    if(s.pending==='heart'||p.cash<R.outings[0][1])list.push(opt('今日は散歩する','ふたりでゆっくり過ごす',{walkTogether:id,icon:'leaf'},0));
    choice(s,'love',partners[id][0]+'と過ごす',relation(p,id)+'　'+stars(id)+'　デート '+f.dates+'回。今日はどう過ごす？',list,{friend:id});
  }
  function dateMenu(s,id){
    const p=player(s),f=contact(p,id),rate=loveRate(p,f,'date');
    const list=R.outings.map(([label,fee,plus],i)=>({...opt(label,'−'+money(fee),{romance:'date',id,rate,place:i},i+1),disabled:p.cash<fee}));
    choice(s,'love','デートに誘おう',rate*10+'％で成立。断られたら支払いなし。',list,{friend:id});
  }
  function loveResult(s,test,ok){
    const {kind,id,place}=test,p=player(s),f=contact(p,id),name=partners[id][0];
    if(!ok){
      if(kind!=='date')f.retry=p.age+2;
      report(s,'park',kind==='date'?'今日は予定が合わなかった':'相手の気持ちを尊重した',kind==='date'?'今日は別々の予定を楽しもう。支払いはありません。':name+'の気持ちを受け止めた。関係はそのまま。再挑戦は'+f.retry+'歳から。',false);
      remember(p,s.card.heading,'park','letter');return;
    }
    if(kind==='date'){
      const [label,fee,plus,scene,prop]=R.outings[place],old=f.affinity;
      f.affinity=clamp(old+affection(id,plus));p.cash-=fee;f.dates++;p.dates=f.dates;
      s.vignette=prop;
      report(s,scene,name+'と'+label+'へ',['同じケーキを選んで、二人で笑った。','帰り道、心に残ったせりふを語り合った。','観覧車の上で夕日を眺めた。','潮風を浴びて島の岬を巡った。'][place]+' 少し距離が縮まった。');
      s.card.friend=id;remember(p,s.card.heading,scene,prop);return;
    }
    if(kind==='confess'){
      p.partner=id;p.dates=f.dates;f.affinity=clamp(f.affinity+affection(id,10));
      report(s,'love','ふたりの物語が始まる',name+'も同じ気持ちだった！ 仲が深まるとプロポーズできます。');
      announce(s,name+'と交際開始','heart');return;
    }
    p.married=true;p.marriedAt=p.age;
    report(s,'wedding','結婚おめでとう！',name+'と海辺のチャペルで永遠の愛を誓った。'+gain(s,p,{item:15,source:'結婚式'}));
    s.card.guests=cast(s.players.filter(q=>q!==p));s.card.feature=name+'の給与も給料日ごとに＋'+money(D.partnerJobs[id].wage);
    announce(s,name+'と結婚！','heart');s.queue.unshift('gift:wedding');
  }
  function birth(s){
    const p=player(s),n=p.kids.length,name=['ひなた','あさひ','すず','ゆず','りく','なつ'][(2*p.id+n)%6];
    const child={name,id:(p.id+n+2)%8,personality:['好奇心いっぱい','のんびり屋','負けず嫌い'][n],dream:R.family.dreams[(p.id+n)%3],wage:R.family.wages[(p.id+n)%3]};
    p.kids.push(p.age);p.children.push(child);
    report(s,'baby','家族が増えました！',name+'の小さな手が指をぎゅっと握った。6歳の入学時に教育費'+money(R.family.education)+'。');
    s.card.child={...child,age:0};s.card.feature='ようこそ、'+name+'！';announce(s,name+'が家族に！','people');
    s.queue.unshift('gift:birth'+n);
  }
  function transfer(s,key,n){
    const p=player(s);if(p.gifts[key])return dispatch(s);
    const due=n*(key==='wedding'?R.gifts.wedding:R.gifts.birth);
    const payments=s.players.filter(q=>q!==p).map(q=>{
      const v=Math.min(Math.max(0,q.cash),due);
      q.cash-=v;log(q,p.name+'へお祝い −'+money(v));
      return {id:q.id,amount:v};
    });
    const amount=payments.reduce((a,q)=>a+q.amount,0);
    p.cash+=amount;p.gifts[key]={payments,amount,due};
    report(s,'show',key==='wedding'?'結婚祝い':'誕生祝い','1人につき最大 '+money(due)+'。所持金が足りない人は残高分を贈りました。');
    s.card.transfer=p.gifts[key];log(p,s.card.heading+'　'+signed(amount));
  }
  function shop(s,id){
    const p=player(s),house=id==='house',data=house?homes:J.cars;
    const options=data.slice(1).map(([label,cost,value,rent],i)=>{
      const k=i+1,feature=house?'収入日ごと＋'+money(rent):['家族旅行が無料','大会優勝時＋220万円','寄り道の後日談で＋160万円'][i];
      return {...opt(label,feature,{[house?'home':'car']:k,cost,value},k),disabled:cost>p.cash};
    });
    choice(s,house?'home':'city',R.cards[id][0],'一生に1回。所持金 '+money(p.cash)+'。商品を選び、購入を確定した時点で券を使います。',options,{grid:'dates',shop:id});
  }
  function openCard(s,id){
    const p=player(s);
    if(s.phase!=='ready'||!Object.hasOwn(R.cards,id)||cardReason(p,id))return;
    s.pending=id;
    if(id==='house'||id==='car')return shop(s,id);
    if(id==='career')return career(s);
    if(id==='social')return meetList(s);

  }
  function cpuCard(p){
    const can=id=>!cardReason(p,id);

    if(can('career')&&(p.job===24||p.age<33&&p.id%4===2&&p.age-p.joined>=3))return 'career';
    if(can('house')&&(p.cash>=homes[1+p.id%3][1]||p.age>=58))return 'house';
    if(can('car')&&p.cash>1400)return 'car';

    if(can('social')&&p.id%4!==3&&p.cash>=150&&(!p.married||p.kids.length<1+p.id%3&&p.age<=55||p.age%6===0))return 'social';
  }
  function memory(s){
    const p=player(s);
    if(!p.past){
      s.vignette='book';
      return choice(s,'school','放課後の寄り道','明日は休み。夕焼けの通学路で何をする？',[
        opt('迷子の犬を助ける','',{past:0,prop:'dog',stat:1,ending:'交番まで一緒に走った。飼い主さんと会えて、しっぽがちぎれそう！'},p.id%3===0?6:1),
        opt(p.earlyComic?'漫画の新作を描く':'漫画を描いてみる','',{past:1,stat:0,ending:'主人公は空飛ぶパン屋さん。先生が学級新聞に載せてくれた。'},p.id%3===1?6:1),
        opt('転校生を案内する','',{past:2,stat:2,ending:'知らない町で不安だったんだって。一緒に秘密の近道を見つけた。'},p.id%3===2?6:1)]);
    }
    const {id,age}=p.past;
    const [title,story,prop,item]=[
      ['あの日の飼い主さん',p.job===11?'動物病院にあの日の飼い主さんが！ 今度は犬の健康を見守ることに。':'保護犬の会であの飼い主さんに再会！ 当時の犬の写真を見せてくれた。','dog',26],
      ['学級新聞の主人公',p.job===9?'連載の担当編集者が「昔からファンです」と、あの学級新聞を取り出した！':'空飛ぶパン屋さんが母校のマスコットに！ 全校生徒が似顔絵を送ってくれた。','book',11],
      ['秘密の近道','島に新しい店を開いた社長は、あの転校生。「あの日のお礼」と最初のお客に招待された。','shop',28]
    ][id];
    s.vignette=prop;report(s,'park',title,age+'歳の思い出が今につながった。'+story+' '+gain(s,p,{item,stat:2}));
    s.card.flash={age,prop};announce(s,title,'book');
  }
  function sideTrip(s){
    const p=player(s),k=forks.indexOf(forkAt(p.pos)),path=activePath(p),r=J.roads[k];
    if(path.visited){
      if(path.visited++>1)return story(s);
      const [label,desc,prop]=[
        ['夜のキャンパス','観測を終えて戻る途中、実験棟の窓に星座の形の光を見つけた。','scope'],
        ['街を見下ろして','展望室から商店街に手を振ると、仲間が旗を振り返してくれた。','tower'],
        ['遺跡の休憩所','足湯につかったら、疲れも靴ずれもどこかへ飛んでいった。','boot'],
        ['楽屋の鏡','番組の出演者が鏡の隅に残した寄せ書きに、自分の名前も書き足した。','mic'],
        ['帰りの空港','旅先で会った友達に絵はがきを出した。次は島で会おう。','letter'],
        ['木陰の寄り道','昔の遊びを子どもたちに教えたら、帰るころには全員に負けていた。','camera']
      ][k];
      return everyday(s,r[3],label,desc,{stat:k%3},prop);
    }
    path.visited=1;s.vignette=r[4];
    choice(s,r[3],r[5],r[6],[0,1].map(i=>opt(r[7+2*i],C.outings[k][i],{side:k,branch:i,stat:C.detours[k][i][3],ending:r[8+2*i]},(p.firstRoll+k)%2===i?4:2)));
  }
  function quiz(s){
    const p=player(s),q=Quiz.next(s,p);
    const knows=(s.last*3+p.age+p.id+q.question.length)%10<7+Math.min(2,Math.floor(C.level(p.skill[0])/2));
    s.vignette='book';
    choice(s,'school','島のクイズ',q.question,q.options.map(label=>
      opt(label,'',{answer:label},(label===q.answer)===knows?2:1)),{quiz:q});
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
    s.vignette=['paper','model','shop','book','shop','flower','bread','book','shirt','book','mic','dog','bread','model','baton','mic','book','tower','mic','book','scope','camera','model','camera','shop','camera','baton','mic'][j.id];
    choice(s,'city',j.name+'・'+head,text,[
      opt(a,C.commissions[j.id][0],{project:'craft',ending,stat:j.stat},(p.pos+p.id)%3?4:1),
      opt(b,C.commissions[j.id][1],{project:'team',ending:other,stat:2,cash:35},3)]);
  }
  function story(s,focus='story'){
    const p=player(s),stage=lifeStage(p.age);
    const book=studying(p)?'campus':['nursery','school','adult','senior'][stage],all=E[book];
    const sequence=p.episodes[book]||0;
    const offset=sequence*7+p.id*3;
    const available=i=>{
      if(book==='nursery')return i===p.age-1;
      if(book==='school'){
        if(p.age===17&&i!==15&&i!==17||p.age===11&&i===8)return false;
        if((p.age<12)!==(i<9))return false;
        if(i===6&&p.age<10)return false;
        if((i===15||i===17)&&p.age!==17)return false;
        if(focus==='friend'&&![0,1,3,4,7,8,9,11,12,15,17].includes(i))return false;
      }
      if(book==='senior'&&i===0&&p.dream>=3)return false;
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
        ['浜辺の砂絵','引き潮の砂浜に描いたクジラ。散歩する人が次々に魚を描き足した。','sea','camera',2],
        ['町の古い地図','図書館で借りた地図に、いつも歩く通りの昔の名前を見つけた。','school','book',0],
        ['海風の公園','坂道を登りきると、遠くに小さな島が見えた。','park','scope',1],
        ['朝のパン屋','焼きたての香りに誘われて一番乗り。おまけのパンを家族と分けた。','shop','bread',2],
        ['海辺のベンチ','潮風で傷んだベンチを仲間と直した。夕方にはもう先客がいた。','park','model',1],
        ['旅人からの手紙','以前に道を教えた旅人から、遠い国の切手を貼ったお礼の手紙が届いた。','sea','letter',0]
      ];
      const [h,t,scene,prop,stat]=recurring[sequence%recurring.length];
      if(p.age===17)return everyday(s,'school','最後の文化祭','校門の前で記念撮影。仲間と来年の春も会おうと約束した。',{stat:2},'camera');
      return everyday(s,scene,h,t,{stat},prop);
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
    const decision=(name,ending,stat,index)=>{
      const e={ending,stat};
      if(book==='school'&&i===8&&index&&!p.past)e.earlyComic=true;
      if(book==='adult'&&i===13&&!index&&p.cleaned)e.ending='港の清掃を手伝ったときのお礼だった。あの日の海を思い出した。';
      return opt(name,'',e,stat===p.id%3?5:2+index);
    };
    const pair=[decision(left,leftEnd,lstat,0),decision(right,rightEnd,rstat,1)];
    if(focus==='learn'&&p.age>=6)return choice(s,scene,head,text,pair);
    const personal=p.club??p.childhood??p.firstRoll%3;
    const selected=pair.find(o=>o.e.stat===personal)||pair[(s.last-1)%2]||pair[0];
    const e=selected.e;
    if(e.earlyComic)p.earlyComic=p.age;
    if(book==='senior'&&i===0)p.seen.personalShow=true;
    return everyday(s,scene,head,text+' '+e.ending,e);
  }
  function everyday(s,scene,heading,text,e={},prop){
    const p=player(s);
    if(prop)s.vignette=prop;
    // Routine stories never award a card. Only a study or a restful day trains a skill.
    const effect=gain(s,p,{cash:e.cash,stat:['learn','rest'].includes(s.landing)?e.stat:undefined,source:heading});
    report(s,scene,heading,text);
    s.card.brief=true;
    s.card.effect=effect;
  }
  function school(s){
    const p=player(s),a=p.age;
    if(a===6){
      const first=C.memories[p.childhood??(p.firstRoll%3)];
      s.vignette=first[3];
      report(s,'school','ぴかぴかの一年生',first[2]);
      gain(s,p,{stat:p.childhood??p.firstRoll%3});
      s.card.item=s.newCard;s.newCard=null;
      announce(s,'小学校に入学！','book');return;
    }
    if(a===12){
      choice(s,'school','どの部活に入る？','これからの放課後は仲間と一緒。高校まで活動を続けよう。',C.classes.map((r,i)=>opt(r[1],r[2],{club:i,stat:i,plus:2,prop:r[9],ending:['部室の古い発電機を見つけた。いつか自分たちの手で動かしてみたい。','同じ記録で走る仲間ができた。二人の目標は県大会の決勝だ。','初めてもらった役は「木」。たった一言のせりふで客席が沸いた。'][i]},(p.childhood??p.firstRoll%3)===i?6:1)));
      tip(s,'club');return announce(s,'中学校に入学！','book');
    }
    const i=p.club??(p.firstRoll%3),r=C.classes[i];
    p.club=i;s.vignette=r[9];
    report(s,'school','高校でも、仲間と一緒', ['中学で見つけた発電機を持ち込み、風で電気を作る実験が始まった。','中学からのライバルと同じ高校へ。今度はリレーの仲間として走る。','「木」を演じたあの日から3年。高校の舞台は照明も大道具も自分たちで作る。'][i]+' '+gain(s,p,{stat:i}));
    return announce(s,'高校に入学！','book');
  }
  function clubFinal(s){
    const p=player(s),r=C.classes[p.club];
    s.vignette=r[9];
    choice(s,'school',r[3],r[4],[0,1].map(i=>opt(r[5+2*i],'',{stat:r[10+i],plus:2,ending:r[6+i*2],item:[31,6,25][p.club],finalClub:i},p.firstRoll%2===i?5:2)));
  }
  function callback(s){
    const p=player(s),m=p.promises.shift();
    if(!m)return dispatch(s);
    let [title,story,prop,stat,item,cash]=C.detours[m.k][m.pick];
    if(p.car===3){story+=' 旅の記事も雑誌に載った。';cash=(cash||0)+160}
    s.vignette=prop;
    report(s,J.roads[m.k][3],title,story+' '+gain(s,p,{stat,item:item??undefined,cash,source:title}));
    s.card.cause=m.age+'歳・'+m.choice;
    remember(p,title,s.card.scene,prop);
  }
  function together(s){
    const len=E.shared.length;
    const deck=s.sharedDeck??=Array.from({length:len},(_,i)=>i);
    if(!deck.length)deck.push(...E.shared.map((_,i)=>i));
    let pick=(s.last-1+deck.length)%deck.length;
    if(deck[pick]===s.prevShared)pick=(pick+1)%deck.length;
    const seq=deck.splice(pick,1)[0];s.shared++;s.prevShared=seq;
    const [name,description,scene,kind]=E.shared[seq];
    const reward=kind==='cards'?(seq===0?{item:22}:{cash:player(s).age<20?3:30}):kind==='money'?{cash:player(s).age<20?5:45}:{stat:{sport:1,study:0,friends:2}[kind]};
    const group=active(s);
    let text;
    for(const q of group){
      text=gain(s,q,{...reward,source:name});
      log(q,'全員イベント「'+name+'」 '+text);
    }
    report(s,scene,name,description+'　旅の途中のみんなに '+text);
    s.card.shared=true;s.card.cast=cast(group);
  }
  function challenge(s){
    const p=player(s);
    const index=(p.age<18?0:3)+(p.pos+p.age)%(p.age<18?3:6);
    const [,,scene,stat]=projects[index], [name,text,enter,assist]=C.tournaments[index];
    s.vignette=['paper','boot','mic','model','boat','mic','book','camera','mic'][index];
    const target=odds(3+C.level(p.skill[stat])),percent=target*10,detail=stats[stat]+C.grade(p.skill[stat]);
    const prize=p.age<20?15:90;
    choice(s,scene,name,text,[
      opt(enter,stats[stat]+C.grade(p.skill[stat])+' ・ 優勝の確率 '+percent+'%',{contest:{target,prize,stat,index,detail},icon:'trophy'},6),
      opt(assist,'運営からお礼を受け取る',{cash:Math.round(prize/4),stat,icon:'people',ending:['飛行機が着地するたび、仲間と巻き尺を伸ばした。新記録の発表に大歓声！','最後のひとりが着くまで、笑顔でスタンプを押した。','最初のひとことで会場が和んだ。最後まで笑い声が絶えなかった。','実演に合わせて発明品の仕組みを紹介。見学の列が伸びていった。','浜辺で名前を呼ぶと、仲間が最後の力で泳ぎきった。','歌声に合わせて舞台を星空に染めた。','自分の声で物語の世界に引き込むと、会場が静まり返った。','風の変化を伝えるたび、色とりどりの気球が向きを変えた。','手作りの旗が通りを彩る中、みんなで新しい町の歌を聴いた。'][index]},target>6?7:3)
    ]);
  }
  function work(s){
    const p=player(s),j=job(p);if(!working(p))return story(s);
    p.effort++;
    if(!p.seen['job'+j.id]){p.seen['job'+j.id]=true;return jobStory(s)}
    if(p.effort%2===0)return story(s);
    choice(s,'city',j.name+'の仕事の日','仲間と一緒に働く一日。どちらを引き受ける？',[
      opt('後輩と特訓','',{stat:j.stat,plus:2,ending:'教えるうちに自分も上達した。'},3),
      opt('町の相談に応える','',{cash:160,stat:2,ending:'町の人から感謝の手紙と謝礼が届いた。'},p.age%2?4:1)]);
  }
  function trouble(s){
    const p=player(s);
    if(p.turns-p.lastTrouble<=2)return everyday(s,'park','雨上がりの虹','雨宿りのおかげで、海にかかる虹を見つけた。',{stat:1},'camera');
    let list=[['夜ふかしした','寝不足で一日ぼんやり。',{stat:1,plus:-2},'clock']];
    if(p.friends.length)list.push(['友人とけんか','すれ違ってしまった。明日はまっすぐ謝ろう。',{stat:2,plus:-1},'letter']);
    if(p.age<18||studying(p))list.push(['試験でうっかり','苦手な問題を後回しにしてしまった。',{stat:0,plus:-2},'book'],['落とし物','お気に入りの鉛筆を買い直した。',{cash:-1},'paper']);
    else list.push(['家電の故障','冷蔵庫が動かない。急いで修理を頼んだ。',{cash:-20},'home'],['財布を落とした','駅の窓口で財布は戻ったけれど、中身が減っていた。',{cash:-5},'bag']);
    if(working(p))list.push(['仕事を詰め込みすぎた','次は仲間を頼ってみよう。',{stat:1,plus:-3},'calendar']);
    if(p.car)list.push(['車を修理','島の整備工場でタイヤを交換した。',{cash:-30},'model']);
    if(p.home)list.push(['屋根の修理','海風で傷んだ家の屋根を張り替えた。',{cash:-50},'home']);
    const available=list.filter(([, ,e])=>e.cash||p.skill[e.stat]>0);
    if(!available.length)return story(s);
    const [label,text,e,prop]=available[(p.pos+s.last+p.id)%available.length];
    p.lastTrouble=p.turns;s.vignette=prop;gain(s,p,e);report(s,'park',label,text,false);s.card.trouble=true;
  }
  function windfall(s){
    const p=player(s),i=(Math.floor(p.pos/24)*2+(p.pos%24<12?0:1))%4;
    const [head,story,prop]=p.age<6?['お祝いの封筒','遊びに来た親せきが、お祝いを届けてくれた。','letter']:p.age<18||studying(p)?[
      ['お手伝い日和','窓をピカピカに磨いたら、家族からお小遣いをもらった。','home'],
      ['絵が切手に！','町の絵画コンクールで入賞。描いた島の絵が切手になった。','letter'],
      ['フリーマーケット','家族と並べたおもちゃが完売。売り上げを分けてもらった。','shop'],
      ['お年玉','久しぶりに会った親せきから、お年玉をもらった。','letter']
    ][i]:[
      ['港のポストカード','海辺で撮った夕焼けが観光はがきに。写真の使用料が届いた。','camera'],
      ['島のレシピ大賞','地元の果物を使ったパイが入賞！ 副賞を受け取った。','bread'],
      ['週末の青空市','屋根裏で見つけた古い時計を、収集家が買い取ってくれた。','clock'],
      ['わが町の案内役','遊歩道を訪れた旅行者に島を案内して、観光協会から謝礼が届いた。','tower']
    ][i];
    everyday(s,'treasure',head,story,{cash:p.age<6?1:p.age<18||studying(p)?3:30},prop);
    s.card.windfall=true;
  }
  function event(s,t){
    const p=player(s);
    switch(t){
      case 'quiz':return quiz(s);
      case 'cash':return windfall(s);
      case 'detour':return sideTrip(s);
      case 'story':return story(s);
      case 'learn':return story(s,'learn');
      case 'heart':
      case 'friend':
        if(p.age<18||studying(p))return meet(s);
        s.pending='heart';
        return meetList(s);
      case 'work':return work(s);
      case 'bad':return trouble(s);
      case 'find':{
        const pick=(Math.floor(p.pos/24)+p.id)%4;
        if(pick===1&&working(p)&&!p.hand.career){
          const id='career';
          p.hand[id]=(p.hand[id]||0)+1;
          report(s,'treasure',R.cards[id][0]+'を入手！',R.cards[id][2]+'。移動前に「カードを見る」から使えます。');
          s.card.got=id;return;
        }
        const pool=p.age<6?[0,1,29,2]:p.age<18?[4,30,13,22]:[0,1,2,3,13,14,16,17,18,19,22,24,26,28,30,31];
        return spin(s,'sea','思い出の一枚','止まった数字で収集カードが決まります。',{kind:'treasure',pool});
      }
      case 'all':return together(s);
      case 'show':return challenge(s);
      case 'rest':return story(s,'rest');
    }
    throw Error('Unknown event '+t);
  }
  function applyChoice(s,i){
    const p=player(s),c=s.card,o=c.options[i];
    if(!o||o.disabled)return;
    const e={...o.e};
    if(c.quiz){
      const correct=e.answer===c.quiz.answer;
      const amount=correct?(p.age<20?8:80):0;
      if(correct){
        p.correct=(p.correct||0)+1;
        gain(s,p,{cash:amount,stat:0,plus:2});
      }
      report(s,'school',correct?'正解！':'おしい！','答えは「'+c.quiz.answer+'」。'+c.quiz.why,correct);
      s.card.explanation=true;
      return;
    }
    if(e.track){
      if(e.track==='college')return testRoll(s,'school','大学入試',examRate(p),'exam','合格・学費 −'+money(R.tuition),'進路を再選択');
      p.track=e.track;
      if(e.track==='part')return enter(s,24,true);
      return career(s,true);
    }
    if(e.job!=null){
      if(!D.openings.includes(e.job)||p.age>=65||e.job===14&&p.age>=35||p.job===e.job)return;
      if(!c.initial&&!consume(s,'career'))return;
      return testRoll(s,'city',jobs[e.job].name+'の採用試験',applyRate(p,jobs[e.job]),'hire','採用',c.initial?'フリーターに':'今の仕事を継続',{id:e.job,initial:c.initial});
    }
    if(e.home||e.car){
      const house=!!e.home,id=house?'house':'car',k=e.home||e.car,data=(house?homes:J.cars)[k];
      if(!data||p.cash<data[1]||!consume(s,id))return;
      p.cash-=data[1];
      if(house){p.home=k;p.houseAt=p.pos}else p.car=k;
      const label=data[0]+'を購入！';
      report(s,house?'home':'city',label,'決算の評価額 '+money(data[2])+'。'+o.detail+'。');
      if(house)s.card.house=k;else s.card.car=k;
      announce(s,label,house?'home':'flag');return;
    }
    if(e.person!=null)return meetMenu(s,e.person);
    if(e.plan!=null)return dateMenu(s,e.plan);
    if(e.meet||e.romance||e.birth||e.trip||e.walkTogether!=null){
      if(e.romance==='date'&&p.cash<R.outings[e.place][1])return;
      if(s.pending==='heart')s.pending=null;
      else if(!consume(s,'social'))return;
      if(e.walkTogether!=null){
        const f=contact(p,e.walkTogether);
        f.affinity=clamp(f.affinity+affection(f.id,5));
        return report(s,'love','海辺を散歩','波の音を聞きながら、'+partners[f.id][0]+'と近況を語り合った。');
      }
      if(e.meet)return meet(s);
      if(e.birth)return birth(s);
      if(e.trip){
        const fee=p.car===1?0:45;
        gain(s,p,{cash:-fee,stat:2,plus:2});s.vignette='boat';
        report(s,'sea','家族旅行','夕暮れの船から、暮らしている町の明かりを探した。');announce(s,'家族で島を一周！','map');return;
      }
      const labels={date:['デート成立','支払いなし'],confess:['交際開始','2年後から再挑戦'],marry:['結婚','2年後から再挑戦']};
      return testRoll(s,'love',partners[e.id][0]+'・'+o.label,e.rate,e.romance,...labels[e.romance],{id:e.id,place:e.place});
    }
    if(e.use&&!consume(s,e.use))return;
    if(e.contest)return testRoll(s,c.scene,c.heading,e.contest.target,'contest','優勝・'+signed(e.contest.prize+(p.car===2?220:0)),stats[e.contest.stat]+'アップ',e.contest);
    if(e.past!=null)p.past={id:e.past,age:p.age};
    if(e.earlyComic)p.earlyComic=true;
    if(e.side!=null){
      (p.promises??=[]).push({k:e.side,pick:e.branch,age:p.age,until:forkAt(p.pos)+SPAN,choice:o.label});
    }
    if(e.club!=null)p.club=e.club;
    if(e.childhood!=null)p.childhood=e.childhood;
    if(e.lane!==undefined){
      p.paths[p.pos]={lane:e.lane};
      log(p,roadTitle(p)+'を選んだ');
      return dispatch(s);
    }
    if(e.reconsider){s.queue.unshift('fork');return dispatch(s)}
    if(e.route==='summit'&&!e.confirm){
      return choice(s,'sea','本当に星降り岬へ進む？','手札と収集カード'+p.items.length+'枚をすべて失います。最後の収入はなく、寿命が短くなります。3回とも5以下で合計3億円。',[
        opt('分かれ道に戻る','カードはまだ残ります',{reconsider:true},0),
        opt('カードを手放して進む','この決定は取り消せません',{route:'summit',confirm:true},10)]);
    }
    if(e.route){
      if(e.route==='summit'){
        p.behind=total(p)<Math.max(...s.players.map(total));p.award=0;p.attempts=0;
        p.discarded=collection(p);p.lostItems=p.items.length;
        log(p,'カード'+p.lostItems+'枚を手放した');
        p.hand={};p.items=[];p.origins=[];
      }
      p.route=e.route;
      const name=p.route==='summit'?'星降り岬':'思い出の港';
      log(p,name+'ルートを選択');
      return report(s,'sea',name+'へ出発！',p.route==='summit'?'残り4マス。1年に1マスずつ、3回挑戦してゴールへ。毎回1〜5で1億円、6〜10は0円。':'思い出の港を経由して、最後の収入マスへ向かおう。');
    }
    if(e.stat!=null)e.plus=e.plus??2;
    if(e.prop)s.vignette=e.prop;
    if(e.project)p.project={job:p.job,choice:o.label,craft:e.project==='craft',age:p.age};
    gain(s,p,{...e,source:c.heading+'・'+o.label});
    report(s,c.scene,o.label,e.ending||'次の一年へ。');
    if(e.side!=null)s.card.next='合流後にこの続きが届きます。';
    if(e.project)s.card.next='次の収入日に仕事の続報が届きます。';
    if(e.club!=null||e.past!=null||e.finalClub!=null||e.childhood!=null||e.focus||e.project)remember(p,o.label,c.scene,s.vignette);
  }
  const familyWages=p=>p.children.filter((ch,i)=>p.age-p.kids[i]>=25).map(ch=>({name:ch.name,amount:ch.wage}));
  function payday(s,n){
    const p=player(s),j=job(p),workingNow=working(p),retired=p.age>=65;
    const pay=workingNow?j.pay[p.stage]:0;
    const gross=workingNow?pay*(j.fixed?1:n):retired?650:studying(p)?120:p.age<6?5:35;
    const label=workingNow?j.name+'の'+(j.fixed?'固定給':'給与'):retired?'年金':studying(p)?'学生の生活費':'おこづかい';
    const rows=[[workingNow&&!j.fixed?n+'×'+money(pay):label,gross]];
    const hit=workingNow&&j.hit&&n===10;
    if(hit)rows.push([p.job===9?'映画化':p.job===27?'全国ツアー':'動画ヒット',j.hit]);
    if(p.married&&p.partner>=0){
      const wage=D.partnerJobs[p.partner].wage;
      rows.push([partners[p.partner][0]+'の給与',wage]);
      p.spouseEarnings=(p.spouseEarnings||0)+wage;
    }
    for(const ch of familyWages(p))rows.push([ch.name+'の給与',ch.amount]);
    if(p.home)rows.push(['住居費の節約',homes[p.home][3]]);
    const change=rows.reduce((a,[,v])=>a+v,0);
    p.childEarnings=(p.childEarnings||0)+familyWages(p).reduce((a,v)=>a+v.amount,0);
    p.cash+=change;p.lastPay=change;p.payCount=(p.payCount||0)+1;
    if(workingNow&&p.job===24&&!p.hand.career)p.hand.career=1;
    report(s,workingNow?'city':'home',label+'　'+signed(change),rows.map(([k,v])=>k+' '+signed(v)).join(' ／ '));
    s.card.payroll={lines:rows,change,fixed:!!(workingNow&&j.fixed),lead:hit?rows[1][0]+'！':''};
    if(hit){s.card.feature=rows[1][0]+'　'+signed(j.hit);announce(s,rows[1][0]+'！','star')}
  }
  function resolve(s,n,test){
    const p=player(s),ok=n<=test.target;
    switch(test.kind){
      case 'honor':return present(s,n);
      case 'promotion':{
        if(ok)return promote(s);
        p.retryPromotion=p.age+2;
        const next=nextYear(p);
        return report(s,'city','今回は昇格見送り','今の役職と給料を継続。'+
          (next?next+'歳にもう一度挑戦しよう。':'次の試験の前に引退を迎えます。'),false);
      }
      case 'exam':
        if(!ok)return studyPath(s,true);
        p.track='college';p.cash-=R.tuition;
        report(s,'school','大学合格！','入学金と学費をまとめて支払いました。22歳で卒業し、就活に挑みます。');
        announce(s,'大学に入学！','book');return;
      case 'hire':return enter(s,test.id,test.initial,ok);
      case 'date':case 'confess':case 'marry':return loveResult(s,test,ok);
      case 'gift':return transfer(s,test.key,n);
      case 'treasure':{
        const id=test.pool[((p.pos+p.age)%Math.ceil(test.pool.length/4))*4+(n===10?3:n>=8?2:n>=5?1:0)];
        return report(s,'treasure',items[id].name+'を見つけた！',gain(s,p,{item:id}));
      }
      case 'contest':{
        const story=C.tournaments[test.index]?.[ok?4:5]||(ok?'会場から拍手が響いた。':'仲間と次の作戦を練った。');
        const sponsor=ok&&p.car===2;
        const caption=story+(sponsor?' スポンサーからもお祝いが届いた！':'');
        const effect=ok?{cash:test.prize+(sponsor?220:0),win:true}:{stat:test.stat};
        gain(s,p,effect);report(s,'show',ok?'優勝おめでとう！':'次の大会を目指して',caption,ok);
        remember(p,C.tournaments[test.index][0]+(ok?'で優勝！':'で惜敗'),'show');return;
      }
      case 'summit':{
        const success=n<=5,amount=success?PRIZE:0;
        p.attempts=(p.attempts||0)+1;p.award+=amount;p.cash+=amount;
        const status=p.attempts+' / 3回　合計 '+money(p.award);
        remember(p,'星降り岬　'+status,'show');
        report(s,'show',success?'星が輝いた！ 1億円獲得':'今回は0円',status+(p.attempts===3?'　次はゴール！':'　残り'+(3-p.attempts)+'回！'),success);
        s.card.capeResult=true;return;
      }
      case 'salary':return payday(s,n,test);
    }
  }
  // Age tasks are serialized, including birthdays crossed in one short-mode move.
  function birthday(s,a){
    const p=player(s);p.age=a;
    const tasks=[];
    if(R.chapters.some(row=>row[0]===a)&&!s.chapters.includes(a)&&s.players.every(q=>q.age>=a))tasks.push('chapter'+a);
    if(a===2)tasks.push('first');
    if([6,12,15].includes(a))tasks.push('school');
    if(a===7)tasks.push('meet');
    if(a===11||a===34&&p.past)tasks.push('memory');
    if(a===17)tasks.push('clubFinal');
    if(a===18)tasks.push('path');
    if(a===19||a===21)if(studying(p))tasks.push('major');
    if(a===20&&working(p)){unlock(p);tasks.push('adult')}
    if(a===22&&p.track==='college')tasks.push('graduate');
    if(a===25)tasks.push('reunion');
    if(a===35&&p.job===14)tasks.push('coach');
    else if(a===65)tasks.push('retire');
    else if(nextYear(p)!=null&&nextYear(p)<=a)tasks.push('promotion');
    if([30,45,55].includes(a)&&working(p)&&!p.hand.career){p.hand.career=1;log(p,'転職カードを受け取った')}
    if(p.married&&[10,25,50].includes(a-p.marriedAt))tasks.push('anniversary');
    p.kids.forEach((b,i)=>{if([6,18,25].includes(a-b))tasks.push('child'+i)});
    s.queue.unshift(...tasks);
  }
  function dispatch(s){
    const p=player(s);
    s.vignette=null;s.card=null;
    while(s.queue[0]?.startsWith('age'))birthday(s,Number(s.queue.shift().slice(3)));
    const task=s.queue.shift(),a=p.age;
    if(task?.startsWith('chapter')){
      const id=Number(task.slice(7));if(s.chapters.includes(id))return dispatch(s);
      s.chapters.push(id);
      const [,name,text,scene,prop]=R.chapters.find(r=>r[0]===id);
      s.vignette=prop;report(s,scene,name,text);s.card.chapter=id;s.card.shared=true;s.card.cast=cast(s.players);return;
    }
    if(task?.startsWith('gift:')){
      const key=task.slice(5);
      if(p.gifts[key]||s.players.length===1)return dispatch(s);
      const wedding=key==='wedding',fee=wedding?R.gifts.wedding:R.gifts.birth;
      spin(s,'show',wedding?'結婚祝い':'誕生祝い','ほかの全員から 出目×'+money(fee)+'ずつ。所持金が足りない人は残高まで。',{kind:'gift',key});return;
    }
    if(task?.startsWith('child')){
      const i=Number(task.slice(5)),ch=p.children[i],age=a-p.kids[i];
      const [title,story]=age===6?['小学校に入学','新しい通学かばんを背負って出発。教材と学用品に'+money(R.family.education)+'。']:
        age===18?['卒業・独立','高校を卒業し、'+ch.dream+'を目指して新しい町へ。']:
        ['就職！',ch.dream+'になった。これから収入日ごとに給与'+money(ch.wage)+'が全額家計に入ります。'];
      if(age===6)p.cash-=R.family.education;
      report(s,'baby',ch.name+'、'+title,story);
      s.card.child={...ch,age};announce(s,s.card.heading,'people');return;
    }
    switch(task){
      case 'first':return choice(s,'babyPlay','小さなころのお気に入り','家族が残したアルバム。何に夢中な姿を写そう？',C.memories.map(([label,ending,,prop],i)=>opt(label,['読み聞かせの時間','外で遊ぶ時間','一緒に歌う時間'][i],{childhood:i,ending,stat:i,prop},i===p.firstRoll%3?5:1)));
      case 'clubFinal':return clubFinal(s);
      case 'callback':return callback(s);
      case 'memory':return memory(s);

      case 'school':return school(s);
      case 'meet':return meet(s);
      case 'reunion':return meet(s,true);
      case 'path':return studyPath(s);
      case 'major':return choice(s,'school','大学の専門ゼミ','実習で得意なことを磨こう。',['研究室で実験','体育実習','舞台制作'].map((v,i)=>opt(v,'',{stat:i,plus:4,focus:true,ending:['論文が学内で表彰された。','練習の成果が記録に表れた。','仲間と満席の劇場を見渡した。'][i]},p.id%3===i?5:1)));
      case 'graduate':
        p.degree=true;s.queue.unshift('hire');
        report(s,'school','卒業証書を受け取った','大学で学んだ経験が就活の強みに。就職成功率が10ポイント上がります（上限90％、確定職は100％）。');
        announce(s,'大学を卒業！','book');return;
      case 'hire':return career(s,true);
      case 'adult':
        report(s,'love','恋愛カードを入手','移動前に、今まで出会った友人を誘えます。');tip(s,'love');return;
      case 'promotion':return promotionExam(s);
      case 'coach':
        p.job=26;p.stage=0;p.retryPromotion=0;p.lastPromotion=null;p.joined=a;
        report(s,'city','ピッチからベンチへ','35歳で現役を引退。次は教え子を育てよう。');
        s.card.feature='サッカーコーチ　'+payText(job(p));announce(s,'サッカーコーチに転身！','case');return;
      case 'retire':{
        const gift=2000+(p.job===3?(65-p.joined)*100:0);
        p.cash+=gift;
        report(s,'city','第二の人生へ',role(p)+'を引退。退職金 '+money(gift)+'。収入日には年金650万円が入ります。');
        s.card.feature='退職金　'+signed(gift);tip(s,'pension');announce(s,'仕事を引退','case');return;
      }
      case 'anniversary':
        report(s,'love','結婚'+(a-p.marriedAt)+'周年',partners[p.partner][0]+'と海辺のチャペルを再訪。あの日と同じ場所で一枚。');
        announce(s,s.card.heading,'heart');return;
      case 'project':{
        const m=p.project;p.project=null;if(!m)return dispatch(s);
        const [, ,lesson,request]=C.commissions[m.job];
        report(s,'city',m.craft?'あの日の工夫が手本に':'もう一度お願いしたい！',m.craft?'「'+lesson+'」で紹介された。'+gain(s,p,{stat:jobs[m.job].stat}):request+' '+gain(s,p,{cash:220}));
        s.card.cause=m.age+'歳・'+m.choice;remember(p,s.card.heading,'city','letter');return;
      }
      case 'ready':s.phase='ready';return;
      case 'road':return junction(s);
      case 'raffle':return spin(s,'show','特別賞の抽選　'+(s.honors.length+1)+' / 4','当たった賞のトップに1億円。同率なら山分け！',{kind:'honor',eligible:candidates(s)});
      case 'results':s.phase='results';return;

      case 'salary':{
        const j=job(p);
        if(!working(p)||j.fixed)return payday(s,0);
        return spin(s,'city',j.name+'の給料日',payText(j,p.stage)+(j.hit?'。10なら別途 '+signed(j.hit)+'！':''),{kind:'salary'});
      }
      case 'fork':{
        const gap=Math.max(0,...s.players.map(q=>total(q)-total(p)));
        const cost=collection(p)+1800+familyWages(p).reduce((sum,q)=>sum+q.amount,0);
        return choice(s,'sea','最後の分かれ道','どちらの道でゴールを目指す？ 岬では全カードと最後の収入を失い、寿命が短くなる。',[ 
          opt('思い出の港 ｜ 残り26マス','カードを残して最後の収入へ',{route:'port'},5),
          opt('星降り岬 ｜ 残り4マス','3回挑戦・毎回50％で1億円',{route:'summit'},gap>0&&(gap>cost*1.3||gap>2500&&cost<6000&&p.id%2)?9:1)]);
      }
      case 'summit':
        spin(s,'show','星降り岬　'+((p.attempts||0)+1)+' / 3回目','1〜5で1億円、6〜10は0円。これまでの合計 '+money(p.award)+'。',{kind:'summit',target:5});
        return;
      case 'gift':
        p.award=1500;log(p,'港の記念盾カードを受賞');
        return report(s,'treasure','思い出の港の記念盾','町への貢献が認められた！ '+gain(s,p,{item:20,source:'思い出の港の記念盾'}));
      case 'landing':return event(s,s.landing);
      case 'finish':{
        p.done=true;log(p,'人生のゴール');
        report(s,'sunset','人生のゴール　'+a+'歳','大切な思い出に包まれ、穏やかに生涯を終えた。思い出カードは'+p.items.length+'枚。');announce(s,'人生のゴール','flag');return;
      }
      case undefined:return next(s);
    }
  }
  function next(s){
    if(s.players.every(q=>q.done)){if(!s.chapters.includes(0))s.queue.push('chapter0');s.queue.push('raffle');return dispatch(s)}
    do {
      s.turn=(s.turn+1)%s.players.length;
      if(!s.turn)s.year++;
    }while(player(s).done);
    begin(s);
  }
  // The cape has three guaranteed stops followed directly by the goal.
  const cape=[403,404,405,406,407,408,417,420,432,434];
  const mandatory=t=>['pay','gift','summit','goal'].includes(t);
  function trail(p,n=10,stop=true){
    const path=[];let at=p.pos;
    while(at<GOAL&&path.length<n){
      if(p.route==='summit'&&at>=408)at=cape.find(k=>k>at);
      else at=Math.min(GOAL,at+(at>=408?1:p.stride||1));
      path.push(at);
      if(stop&&mandatory(tile(at,p.age,p.route)))break;
    }
    return path;
  }
  const destination=(p,n)=>trail(p,n).at(-1)??p.pos;
  function arrive(s){
    const p=player(s),pos=destination(p,s.last),end=ageAt(p,pos),t=tileFor(p,pos,end);
    if(!p.turns)p.firstRoll=s.last;
    p.turns++;p.pos=pos;s.landing=t;s.queue=[];
    for(let i=p.age+1;i<=end;i++)s.queue.push('age'+i);
    if(t==='goal')s.queue.push('finish');
    else if(t==='summit'||t==='gift')s.queue.push(t);
    else{
      if(p.promises?.[0]?.until<=pos)s.queue.push('callback');
      if(t==='pay'){
        if(p.project)s.queue.push('project');
        s.queue.push('salary');
      }else s.queue.push('landing');
      if(forks.includes(pos))s.queue.push('road');
      if(pos===408)s.queue.push('fork');
    }
    dispatch(s);
  }
  function advanceState(s,action,value){
    if(action==='card'){openCard(s,value);return s}
    if(action==='cancel'&&s.pending&&s.phase==='choice'){
      if(s.card.parent)s.card=s.card.parent;
      else if(s.pending!=='heart'){s.pending=null;s.card=null;s.phase='ready';s.vignette=null}
      return s;
    }
    if(player(s).route==='summit'&&s.phase==='ready'&&['startSpin','draw'].includes(action)){
      s.last=1;s.phase='walking';s.moving=true;return s;
    }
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
  function act(s,action,value){
    // Attach a receipt to the actual transition. A reload never awards the same effect twice.
    const before=player(s),prior=s.card;
    if(!['choose','arrive','continue','stop'].includes(action))return advanceState(s,action,value);
    const {cash}=before,skill=before.skill.slice();
    const selected=action==='choose'?prior?.options?.[value]:null;
    advanceState(s,action,value);
    const p=player(s),c=s.card;
    if(p!==before||!c||c===prior)return s;

    if(selected&&s.pending&&s.phase==='choice')c.parent=prior;
    if(s.phase!=='report'||c.honor||c.chapter!=null)return s;
    const out=[];
    if(cash!==p.cash)out.push(['coin',signed(p.cash-cash),p.cash<cash]);
    p.skill.forEach((v,i)=>{
      const diff=v-skill[i];if(!diff)return;
      const up=C.level(v)>C.level(skill[i]);
      if(up)(c.upgrades??=[]).push(stats[i]+' '+C.grade(skill[i])+' → '+C.grade(v));
      out.push([['book','leaf','star'][i],stats[i]+(diff>0?'アップ':'ダウン')+(up?' → '+C.grade(v):''),diff<0,up]);
    });
    c.receipt=out;
    if(c.upgrades)log(p,c.upgrades.join(' ／ '));
    if(!c.shared){
      const detail=out.map(x=>x[1]).filter(t=>!c.heading.includes(t)&&!c.text.includes(t)).join(' ／ ');
      if(!c.transfer)log(p,c.heading+'　'+c.text+(detail?'　'+detail:''));
    }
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

    if(s.phase==='ready'){
      const id=cpuCard(player(s));if(id)return act(s,'card',id);
    }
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

  const resume=s=>{
    if(!s||![10,11].includes(s.version))return null;
    if(s.version===10){
      for(const p of s.players){delete p.hand.growth;delete p.hand.bonus}
      if(['growth','bonus'].includes(s.pending)){s.pending=null;s.phase='ready';s.card=null}
      if(s.card?.got&&!R.cards[s.card.got]){s.card.got=null;s.card.heading='思い出の一枚';s.card.text='旅の続きを楽しもう。'}
      s.version=11;
    }
    return s;
  };
  return {space,stars,affection,resume,cpuCard,cpuStep,cardReason,relation,contact,available,loveRate,working,adultWorker,applyRate,examRate,nextYear,nextPromotion,payText,ageAt,
    familyWages,lanes,mandatory,trade,role,GOAL,ADULT,INTERVAL,SPAN,forks,studying,cape,trail,destination,create,player,title,job,family,money,signed,base,total,
    collection,ranking,tile,tileFor,act,cpu,draw,awards,candidates,activePath,roadTitle,forkAt,lifeStage,simulate};
})();
if(typeof module!=='undefined')module.exports=Life;
