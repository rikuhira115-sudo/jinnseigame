'use strict';
const Life = (() => {
  const D=typeof module==='undefined'?LifeData:require('./data.js');
  const C=typeof module==='undefined'?Chapters:require('./chapters.js');
  const J=typeof module==='undefined'?Journey:require('./journey.js');
  const E=typeof module==='undefined'?Episodes:require('./stories.js');
  const Quiz=typeof module==='undefined'?IslandQuiz:require('./quiz.js');
  const {jobs,items,stats,partners,homes,projects}=D;
  const GOAL=434, ADULT=96, INTERVAL=24,SPAN=12,PRIZE=10000;
  const money=n=>n===0?'0円':Number.isInteger(n)&&n>=10000&&n%10000===0?(n/10000)+'億円':n.toLocaleString('ja-JP',{maximumFractionDigits:2})+'万円';
  const signed=n=>(n>0?'＋':'')+money(n);
  const player=s=>s.players[s.turn];
  const job=p=>jobs[p.job];
  const studying=p=>p.track==='college'&&p.age<22;
  const title=p=>p.done?'ゴール':p.age<6?'幼少期':p.age<13?'小学生':p.age<16?'中学生':p.age<19?'高校生':studying(p)?'大学生':p.age<20?(p.track==='work'?'職業体験中':p.track==='travel'?'旅の途中':'進路選び'):p.age>=65?'引退・'+(role(p)||'自由人'):role(p)||'求職中';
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
  const lifeStage=age=>age<6?0:age<20?1:age<65?2:3;
  const forkAt=pos=>forks.find(v=>pos>=v&&pos<v+SPAN);
  const activePath=(p,pos=p.pos)=>p.paths?.[forkAt(pos)];
  const roadTitle=(p,pos=p.pos)=>p.route==='summit'?'星降り岬':p.route==='port'?'思い出の港':
    activePath(p,pos)?.lane===2?J.roads[forks.indexOf(forkAt(pos))][0]:activePath(p,pos)?.lane?(p.age<20?'友だちの小道':p.married?'家族の小道':'恋の小道'):'みんなの道';
  function junction(s){
    const p=player(s),kid=p.age<20;
    const label=kid?'友だちの小道':p.married?'家族の小道':'恋の小道';
    const [theme,hint,icon]=J.roads[forks.indexOf(p.pos)];
    const take=(!p.married&&p.partner>=0)||((p.age+p.id+p.items.length)%3===0);
    const options=[
      opt('みんなの道','街の店や大会を巡る',{lane:0,icon:'map'},take?1:6),
      opt(label,kid?'友だちと遊ぶ機会が多い':p.married?'家族の時間が多い':'出会いやデートが多い',{lane:1,icon:'heart'},take?6:1),
      opt(theme,hint,{lane:2,icon},(p.id+p.firstRoll+forks.indexOf(p.pos))%3===0?8:2)
    ];
    choice(s,'park','ちょっと寄り道する？','12マス先で合流。約2〜3手の間、出会う人や出来事が変わるよ。',lanes(p.pos).map(i=>options[i]),{grid:'roads'});
  }
  const ring=['story','show','heart','home','work','market','story','rest','learn','work','heart','story','show','learn','market','work','story','home','rest','work','story','heart','learn'];
  const cashTiles=new Set();
  for(let block=0;block<17;block++){
    const plain=Array.from({length:23},(_,j)=>j+1).filter(k=>![4,11,16,21].includes(k)&&['story','rest'].includes(ring[(k-1+block*7)%ring.length]));
    for(const ideal of [8,19]){
      const list=plain.filter(k=>ideal===8?k<12:k>=12);
      if(list.length)cashTiles.add(block*INTERVAL+list.sort((a,b)=>Math.abs(a-ideal)-Math.abs(b-ideal))[0]);
    }
  }
  function tile(pos,age,route='',paths={},laneOverride,student=false){
    if(pos>=GOAL)return 'goal';
    if(pos===0)return 'start';
    if(route==='summit'&&pos>408)return 'summit';
    if(pos===420)return 'gift';
    if(pos%INTERVAL===0)return 'pay';
    const k=pos%INTERVAL,block=Math.floor(pos/INTERVAL);
    if(forkAt(pos)!==undefined&&(laneOverride??paths[forkAt(pos)]?.lane)===2)return 'detour';
    if(k===11||k===21)return 'all';
    if(k===4)return 'find';
    if(k===16&&age>=6)return 'quiz';
    if(pos<408&&!(laneOverride??paths[forkAt(pos)]?.lane)&&cashTiles.has(pos))return 'cash';
    if(age<6)return k%3===0?'rest':k%3===2?'learn':'story';
    const start=forkAt(pos),side=start!==undefined&&(laneOverride??paths[start]?.lane);
    if(side&&(k%3!==0||k===6))return age<20?'friend':'heart';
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
    const players=members.map(({name,cpu,gender},id)=>({
      promises:[],gender:(gender??id%2)===1?1:0,car:0,stage:0,reel:[],origins:[],pursuits:[],
      id,name:name.trim().slice(0,12)||D.names[id],cpu:!!cpu,age:adult?20:0,pos:adult?ADULT:0,
      cash:adult?520:10,skill:adult?[8,8,8]:[0,0,0],home:0,items:[],paths:{},wins:0,effort:0,prize:0,episodes:{},
      job:-1,rank:0,partner:-1,married:false,bond:0,kids:[],done:false,
      history:[],lastPay:0,route:'',award:0,turns:0,exes:[],children:[],dream:0,dates:0,track:'',seen:{},houseAt:null,joined:0,meetings:0,firstRoll:0,cleaned:false
    }));
    const s={version:6,rules:9,asked:[],players,honors:[],shared:0,turn:0,year:1,adult,control,phase:'ready',queue:[],card:null,annual:'',last:0};
    players.forEach(q=>remember(q,adult?'20歳、新しい町へ':'海辺の町で誕生！',adult?'city':'babyPlay',adult?null:'shoe'));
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
  function gain(s,p,e){
    const parts=[];
    if(e.cash){p.cash+=e.cash;parts.push(signed(e.cash))}
    if(Number.isInteger(e.stat)&&stats[e.stat]){p.skill[e.stat]+=e.plus||1;parts.push(stats[e.stat]+'＋'+(e.plus||1))}

    if(e.study){p.skill[0]++;parts.push('知力＋1')}
    if(e.bond){p.bond+=e.bond;parts.push('絆＋'+e.bond)}
    if(e.rank){p.rank++;parts.push('基本給＋'+C.raise(job(p))+'万円')}
    if(e.item!==undefined){
      const id=e.item;p.items.push(id);origin(p,id,e.source||s.card?.heading||roadTitle(p));
      s.newCard=id;
      parts.push('「'+items[id].name+'」カードを獲得！');
    }
    if(e.win)p.wins++;
    return parts.join('　');
  }
  function log(p,msg){p.history.push(p.age+'歳　'+msg)}
  function remember(p,label,scene,prop,child,group){
    p.reel.push({age:p.age,job:p.job,partner:p.partner,label,scene,prop,child,group});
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
  function milestone(s){
    const p=player(s),line=J.careers[p.job];
    p.stage++;p.rank++;p.effort++;
    const text=p.stage===3&&p.job===9&&(p.past?.id===1||p.earlyComic)?'学級新聞に描いたあの漫画が、ついに映画になった！':line[p.stage+2];
    report(s,'city',role(p)+'に！',text+' 基本給＋'+C.raise(job(p))+'万円。'+gain(s,p,p.stage===3?{item:p.job<24?32+p.job:67+p.job-24}:{stat:job(p).stat}));
    if(s.card.item!=null)p.origins.at(-1).source=role(p)+'に就任';
    announce(s,role(p)+'に！','case');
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
  function social(s){
    const p=player(s),others=active(s).filter(q=>q!==p);
    if(!others.length)return dispatch(s);
    const pal=others.find(q=>q.id===p.pal)||others[(s.last-1)%others.length]||others[0],rival=others.find(q=>q.job===p.job&&p.job>=0&&q.age<65),neighbor=others.find(q=>q.home);
    let group=[p,pal],label,story,rewards=[{stat:2},{stat:2}],scene='park';
    switch(p.age){
      case 9:p.pal=pal.id;pal.pal=p.id;label='隣の席から親友に';story=pal.name+'と机を並べて、二人だけの秘密の地図を描いた。';scene='school';break;
      case 23:label=p.pal===pal.id?'同窓会で再会！':'最後のクリームパン';story=p.pal===pal.id?pal.name+'が持ってきたのは、机を並べて描いた地図！ 二人で思い出の道を歩いた。':pal.name+'と同時に手を伸ばした。半分ずつにしたら、どちらにもクリームがぎっしり。';rewards=[{cash:35},{cash:35}];break;
      case 29:label='二人の週末起業';story=pal.name+'と移動カフェを始めた。朝の仕込みと接客、息はぴったり！';rewards=[{cash:75},{cash:75}];scene='shop';break;
      case 36:
        if(rival){group=[p,rival];label='同業のライバル';story=job(p).name+'の'+rival.name+'と技を競い、互いの得意技を覚えた。';rewards=group.map(()=>({stat:job(p).stat,plus:2}));scene='city'}
        else {label='残りひとつの限定パン';story=pal.name+'と半分こ。店長がその様子を見て、二人用のパンを新発売！';scene='shop'}break;
      case 47:
        if(neighbor&&p.home){group=[p,neighbor];label='ご近所さん発見';story='住宅街の集まりで'+neighbor.name+'と遭遇。行き来するたびに庭の野菜を交換！';scene='home'}
        else {label='テレビの生放送';story='特別ゲストに'+pal.name+'を指名！ ふたりの掛け合いでスタジオが大爆笑。';scene='show'}break;
      default:group=active(s);label='みんなで世界旅行';story='行き先は世界一周！ それぞれお気に入りのお土産を見つけた。';scene='sea';rewards=group.map(q=>({item:[13,16,17,18,22,26][(q.firstRoll+q.id)%6]}));
    }
    const notes=group.map((q,i)=>{const note=gain(s,q,rewards[i]);log(q,label+'　'+note);if(rewards[i].item!=null)q.origins.at(-1).source=label;return q.name+'・'+items[rewards[i].item]?.name});
    if(group.length>2||p.age===59)story+=' '+notes.join('／');
    else story+=' ふたりに'+(rewards[0].item!=null?'「'+items[rewards[0].item].name+'」のカード':rewards[0].cash?'各'+money(rewards[0].cash):stats[rewards[0].stat]+'＋'+(rewards[0].plus||1))+'！';
    report(s,scene,label,story);s.card.cast=cast(group);s.card.shared=true;for(const q of group)remember(q,label,scene,null,null,s.card.cast);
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
  function garage(s){
    const p=player(s),sell=J.cars[p.car][2];
    const list=J.cars.map(([label,cost,value],car)=>({...opt(label,cost>sell?'支払い '+money(cost-sell):'下取りで清算',{car,cash:sell-cost,ending:label+'で海沿いをドライブ！'},(car===1+(p.id+p.firstRoll)%3?8:1)),disabled:car===p.car||p.cash+sell<cost}));
    list.push(opt('今の車に乗る','買い替えない',{keepCar:true},4));
    choice(s,'city','海辺のカーショップ','今の車は下取りへ。車も決算の資産になるよ。',list,{grid:'dates',shop:'car'});
  }
  function quiz(s){
    const p=player(s),q=Quiz.next(s,p);
    const knows=(s.last*3+p.age+p.id+q.question.length)%10<7+Math.min(2,Math.floor(C.level(p.skill[0])/2));
    s.vignette='book';
    choice(s,'school','島のクイズ',q.question,q.options.map(label=>
      opt(label,'',{answer:label},(label===q.answer)===knows?2:1)),{quiz:q});
  }
  function career(s,initial=false){
    const p=player(s);
    const list=D.openings.map(id=>{
      const j=jobs[id],now=p.job===id,late=id===14&&p.age>=35;
      const need=C.need(p,j),locked=p.skill[j.stat]<need;
      const detail=late?'35歳で現役引退':locked?stats[j.stat]+' '+C.grade(need)+' から選べる':j.tag;
      const preference=D.openings[(p.firstRoll+p.id*3)%D.openings.length]===id;
      const value=j.pay+j.unit*5.5+(j.hit||0)/10+2*C.raise(j);
      const score=(id===14?790:value)+(preference?440:0)+((p.age+p.id+p.pos+id*(12+p.firstRoll))%17)*13+(id===24&&p.age<28?225:0);
      return {...opt(j.name,detail,{job:id},score),disabled:locked||now||late};
    });
    if(!initial){
      const j=job(p);
      list.unshift(opt('今の仕事を続ける',role(p)+'・勤続'+(p.age-p.joined)+'年',{keepJob:true,stat:j.stat,ending:'これまでの昇給と実績を引き継いで、'+role(p)+'の道を歩む。'},
        j.pay+j.unit*5.5+(j.hit||0)/10+p.rank*C.raise(j)+240+(p.job===24?-200:p.job===26?230:0)));
    }
    choice(s,'city',initial?'最初の職業を選ぼう':'転職フェア',initial?'仕事を選ぶと、給与の仕組みと将来の役職を比べられるよ。':'転職すると昇進はリセット。能力を伸ばすと新しい仕事も選べる。',list,{grid:'jobs',initial});
  }
  function love(s){
    const p=player(s),mate=partners[p.partner];
    if(p.distance&&mate&&p.age>p.distance&&!p.reunited){p.reunited=true;report(s,'love','久しぶりの再会',mate[0]+'が港へ迎えに来てくれた。あの手紙を二人で読み返した。'+gain(s,p,{bond:2}));remember(p,'港で再会','love');s.queue.unshift('love');return}
    if(!mate){
      const used=new Set(s.players.map(q=>q.partner));
      const pool=partners.map((_,i)=>i).filter(i=>partners[i][4]!==p.gender&&!used.has(i)&&!p.exes.includes(i));
      const start=pool.length?p.meetings++*2%pool.length:0;
      const list=pool.slice(start).concat(pool.slice(0,start)).slice(0,6).map(i=>{
        const [name,intro,stat]=partners[i];
        const invited=p.meetings%3===2&&i===pool[start];
        return opt(name,(invited?'お誘い・':p.lastInvite===i?'友達・':p.past&&i===p.crush?'幼なじみ・':p.meetings>1?['友人の紹介・','町の集まり・',p.age<65&&!studying(p)?'仕事先・':'旅先・'][i%3]:'')+intro,{date:i,invited},8+Math.min(p.skill[stat],12)+(p.pos+i*5+p.age)%11);
      });
      const dreams=[
        ['旅の写真を撮る','島の景色を一枚ずつ撮りため始めた。','camera',26],
        ['写真集を作る','旅で集めた写真から、小さな写真集が完成！','book',28],
        ['個展を開く','写真集を読んだ人が、会場いっぱいに集まった！','camera',25],
        ['写真を教える','初めてカメラを持つ子に、好きな景色を撮ってもらった。','camera',22],
        ['次の撮影地を探す','旅先で見つけた絶景を、新しい一冊に残した。','book',16]
      ];
      const [label,ending,prop,item]=dreams[Math.min(p.dream,dreams.length-1)];
      const k=p.pursuits.length;
      if(k<J.dreams.length){
        const [action,ending,prop,scene,goal]=J.dreams[k];
        list.push(opt(action,['犬と一緒に暮らす','週末に自分の店を開く','海の向こうに仲間を作る','湖のそばに拠点を持つ','これまでの旅の集大成'][k],{goal,ending,prop,scene,item:k===4?66:undefined,stat:1},p.firstRoll>=8&&p.dream>=1?55:9));
      }
      list.push(opt(label,['写真家を目指す','写真を一冊にまとめる','作品を街に届ける','次の世代に教える','旅を続ける'][Math.min(4,p.dream)],{stat:2,plus:2,scene:'sea',prop,ending,item:p.dream===2?item:undefined,dream:true},(p.firstRoll===9||p.firstRoll===10||((p.pos+p.age+p.id*3)%5===0))?40:2));
      choice(s,'love',pool.length?'誰と過ごす？':'自分の時間',pool.length?'気になる相手を誘って交際に挑戦。自分の夢を進めることもできるよ。':'今日は自分のために時間を使おう。',list,{grid:'dates',meeting:true});
    }else{
      const plans=[['星空を見に行く','望遠鏡で土星の輪を見つけた。'],['海沿いを走る','波の音に合わせて並んで走った。'],['音楽カフェへ','好きな曲をリクエストして、一緒に口ずさんだ。'],['海辺を散歩する','波打ち際で色とりどりの貝殻を拾った。'],['夕焼けの港へ','ふたりで船を見送った。'],['似顔絵を描く','少し似ている絵を交換して笑い合った。']];
      const [label,note]=p.dates?plans[(p.partner+p.dates)%plans.length]:C.meeting[p.partner].slice(1);
      const date=opt(label,p.married?'ふたりで出かける':'ふたりの時間を重ねる',{dateTime:true,bond:2,stat:mate[2],ending:mate[0]+'との休日。'+note},!p.married&&p.dates&&chance(p,'love',mate[2],{propose:true}).percent<60?10:4);
      if(!p.married){
        const options=[date,opt('交際を終える','お互いに別の道へ',{breakup:true,scene:'park',prop:'letter',stat:1,ending:'お互いに感謝を伝え、別々の道へ。'},0)];
        if(p.dates>=2&&!p.distance&&p.age<60)options.splice(1,0,opt('遠くから支える','相手が島を離れて研修へ',{distance:true,bond:3,prop:'letter',ending:'離れた町で過ごす日々。毎週届く手紙がふたりの宝物になった。'},5));
        if(p.dates>0&&p.age>p.togetherSince)options.unshift(opt('結婚を申し込む','場所を選んでプロポーズ',{propose:true},8));
        return choice(s,'love',mate[0]+'との休日',p.dates?'デート'+p.dates+'回。'+stats[mate[2]]+C.grade(p.skill[mate[2]])+'の今、プロポーズの成功率は'+chance(p,'love',mate[2],{propose:true}).percent+'%。':'初デートのあとは、次のふたりの時間にプロポーズできるよ。',options);
      }
      const list=[date,opt('家族で島を旅する',p.car===1?'ファミリーカーでお出かけ':'交通費 45万円',{scene:'sea',prop:'boat',bond:2,stat:1,plus:2,cash:p.car===1?0:-45,ending:'家族の旅の一枚がアルバムに増えた。'},3)];
      if(p.kids.length<3&&p.age<58)list.unshift(opt('子どもを迎える','18歳まで養育費・25歳から給与を合算',{child:true},(p.age+p.kids.length+p.id)%3?6:2));
      else list.unshift(opt('記念日の贈り物','',{stat:2,bond:1,ending:'これまでの家族写真を額に入れて贈った。'},p.bond%3?2:6));
      choice(s,'home',mate[0]+'と家族の時間','今日はどうやって過ごそう？',list);
    }
  }
  // Each step adds one winning sector on the same fair ten-number wheel.
  function chance(p,kind,stat,params={}){
    const love=kind==='love',proposal=love&&params.propose;
    const base=love?(proposal?1:2):kind==='salary'?1:3;
    const factors=[];
    let count=base;
    const add=(label,n)=>{
      const raised=Math.max(0,Math.min(9-count,n));
      if(raised||!factors.length)factors.push([label,raised]);
      count+=raised;
    };
    if(proposal)add('デート'+p.dates+'回',Math.min(4,p.dates));
    add(stats[stat]+C.grade(p.skill[stat]),C.level(p.skill[stat]));
    if(love){
      if(proposal){
        if(p.bond>1+2*p.dates)add('絆',1);
      }else{
        if(params.invited)add('お誘い',1);
        if(p.lastInvite===params.id)add('友達',1);
        if(p.crush===params.id)add('幼なじみ',1);
      }
      add('職業',proposal?Number(C.charm(job(p))===2):C.charm(job(p)));
    }
    const detail='基本'+base*10+'%　'+factors.map(([name,n])=>name+(n?' ＋'+n*10+'%':'')).join('　');
    return {target:11-count,percent:count*10,base:base*10,factors,detail,stat};
  }
  function romance(s,id,propose,place='',invited=false){
    const p=player(s),mate=partners[id];
    if(!mate||mate[4]===p.gender)return love(s);
    const odds=chance(p,'love',mate[2],{propose,invited,id}),{target}=odds;
    const line=propose?(C.proposals.find(r=>r[0]===place)?.[2]||''):(invited?mate[0]+'とのお出かけ。帰り道に想いを伝えよう。':mate[0]+'に想いを伝えよう。');
    spin(s,'love',propose?place+'でプロポーズ':invited?'ふたりの気持ち':'ふたりの帰り道',line+target+'以上で'+(propose?'婚約':'交際スタート')+'！',{kind:'love',target,id,propose,place});
    s.card.odds=odds.detail;
  }
  function outing(s){
    const p=player(s);
    choice(s,'shop','港のマルシェ','テントがずらり。気になるのはどのお店？',[
      ...(p.age>=20?[opt('車を見に行く','',{garage:true},p.car?0:6)]:[]),
      opt('写真を撮ってもらう','港の写真館',{stat:2,prop:'camera',ending:'写真家が思い出の一枚を撮ってくれた。'},4),
      opt('パン屋を手伝う','お昼の短期バイト',{cash:35,prop:'bread',ending:'大行列の整理を手伝って、お礼をもらった。'},2),
      opt('工房で技を習う','職人と一緒に作品作り',{stat:0,plus:2,ending:'見よう見まねで、自分だけの作品ができた。'},3)]);
  }
  function house(s){
    const p=player(s),sell=homes[p.home][2];
    const list=homes.map(([name,cost,value,rent],home)=>({
      ...opt(name,cost>sell?'支払い '+money(cost-sell):'今の家を下取り',{home,cash:sell-cost},rent*Math.max(0,Math.floor((408-p.pos)/24))-(cost-value)),
      disabled:p.home===home||p.cash+sell<cost
    }));
    list.push(opt('今の家で暮らす','住み替えない',{keepHouse:true},homes[p.home][3]*Math.max(0,Math.floor((408-p.pos)/24))+40));
    choice(s,'home','海の見える不動産屋','家は収入マスで住居費を節約。手放すときは評価額で売れるよ。',list,{grid:'dates',shop:'home'});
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
    s.vignette=['paper','model','shop','book','shop','flower','bread','book','shirt','book','mic','dog','bread','model','baton','mic','book','tower','mic','book','scope','camera','model','camera','shop','camera','baton'][j.id];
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
        if(p.age===19||p.age===11&&i===8)return false;
        if((p.age<13)!==(i<9))return false;
        if(i===6&&p.age<10)return false;
        if(i===15||i===17)return p.age===18;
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
      if(p.age===19)return everyday(s,'school','卒業式のあと','校門の前で記念撮影。仲間と次の春にまた会おうと約束した。',{stat:2},'camera');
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
    if(a===19){
      choice(s,'school','卒業したら、何をしたい？','進路に応じて、就きやすくなる職業が変わるよ。',C.paths.map(([label,hint,ending],i)=>
        opt(label,hint,{track:['college','work','travel'][i],stat:i,plus:i?2:3,item:7,scene:['school','city','sea'][i],prop:['book','model','boat'][i],ending},(p.club??(p.pos%3))===i?7:2)));
      return announce(s,'高校を卒業！','book');
    }
    if(a===6){
      const first=C.memories[p.childhood??(p.firstRoll%3)];
      s.vignette=first[3];
      report(s,'school','ぴかぴかの一年生',first[2]);
      gain(s,p,{stat:p.childhood??p.firstRoll%3});
      s.card.item=s.newCard;s.newCard=null;
      announce(s,'小学校に入学！','book');return;
    }
    if(a===13){
      choice(s,'school','どの部活に入る？','これからの放課後は仲間と一緒。高校まで活動を続けよう。',C.classes.map((r,i)=>opt(r[1],r[2],{club:i,stat:i,plus:2,prop:r[9],ending:['部室の古い発電機を見つけた。いつか自分たちの手で動かしてみたい。','同じ記録で走る仲間ができた。二人の目標は県大会の決勝だ。','初めてもらった役は「木」。たった一言のせりふで客席が沸いた。'][i]},(p.childhood??p.firstRoll%3)===i?6:1)));
      return announce(s,'中学校に入学！','book');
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
  function rewardProject(s){
    const p=player(s),m=p.backlog?.shift()||p.project;
    if(!m)return dispatch(s);
    if(m===p.project)p.project=null;
    const name=jobs[m.job].name;
    const headline=m.age+'歳・'+m.choice, [, ,lesson,request]=C.commissions[m.job];
    if(m.craft){
      const same=p.job===m.job&&p.age<65&&!(p.job===14&&p.age>=35);
      report(s,'city','あの工夫が、仕事の手本に','あのときの工夫が「'+lesson+'」で紹介された。'+(same?'職場で評価され、昇給が決まった！':'経験をまとめた冊子が届いた。')+' '+gain(s,p,same?{rank:true}:{item:31,source:name+'の仕事の記録'}));
    }else{
      report(s,'city','もう一度お願いしたい！',request+' '+gain(s,p,{cash:460}));
    }
    s.card.cause=headline;s.vignette=m.craft?'book':'letter';
    remember(p,s.card.heading,'city',s.vignette);
  }
  function followUp(s){
    const p=player(s),last=p.reflection;
    if(last==null)return dispatch(s);
    p.reflection=null;
    const [head,text,stat]=[
      ['今度は教える側に','実習で一緒だった仲間から講師の依頼。母校の教室で、仕事の面白さを伝えた。',0],
      ['師匠から届いた道具','工房から小包が届いた。修業時代に使った道具に、自分の名前が刻まれていた。',1],
      ['あの舞台から招待状','卒業旅行で出会った劇団が島へ。久しぶりに裏方として幕を開けた。',2]
    ][last];
    report(s,'city',head,text+' '+gain(s,p,{stat}));
    s.card.cause='19歳・'+C.paths[last][0];
    s.vignette=['book','model','letter'][last];remember(p,head,'city',s.vignette);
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
    const index=(p.age<20?0:3)+(p.pos+p.age)%(p.age<20?3:6);
    const [,,scene,stat]=projects[index], [name,text,enter,assist]=C.tournaments[index];
    s.vignette=['paper','boot','mic','model','boat','mic','book','camera','mic'][index];
    const {target,percent,detail}=chance(p,'contest',stat);
    const prize=p.age<20?15:90;
    choice(s,scene,name,text,[
      opt(enter,stats[stat]+C.grade(p.skill[stat])+' ・ 優勝の確率 '+percent+'%',{contest:{target,prize,stat,index,detail},icon:'trophy'},6),
      opt(assist,'運営からお礼を受け取る',{cash:Math.round(prize/4),stat,icon:'people',ending:['飛行機が着地するたび、仲間と巻き尺を伸ばした。新記録の発表に大歓声！','最後のひとりが着くまで、笑顔でスタンプを押した。','最初のひとことで会場が和んだ。最後まで笑い声が絶えなかった。','実演に合わせて発明品の仕組みを紹介。見学の列が伸びていった。','浜辺で名前を呼ぶと、仲間が最後の力で泳ぎきった。','歌声に合わせて舞台を星空に染めた。','自分の声で物語の世界に引き込むと、会場が静まり返った。','風の変化を伝えるたび、色とりどりの気球が向きを変えた。','手作りの旗が通りを彩る中、みんなで新しい町の歌を聴いた。'][index]},target>6?7:3)
    ]);
  }
  function work(s){
    const p=player(s),j=job(p);
    if(p.stage<3&&p.age-p.joined>=(p.stage+1)*4)return milestone(s);
    p.effort++;
    if(!p.seen['job'+j.id]){p.seen['job'+j.id]=true;return jobStory(s)}
    if(p.effort%3===0)return story(s,'work');
    choice(s,'city',j.name+'の仕事の日','次の給料に向けて腕を磨く？ それとも今すぐ大きな案件に挑む？',[
      opt('昇給試験を受ける',stats[j.stat]+C.grade(p.skill[j.stat])+' ・ 合格率 '+chance(p,'promotion',j.stat).percent+'%',{promotion:true},p.rank<4&&p.age<52?9:1),
      opt('短期の仕事を受ける','今回だけの特別報酬',{pay:true},7),
      opt('転職を考える','職業一覧へ',{career:true},p.rank<1&&p.age%3===0?10:2)]);
  }
  function windfall(s){
    const p=player(s),i=(Math.floor(p.pos/24)*2+(p.pos%24<12?0:1))%4;
    const [head,story,prop]=p.age<6?['お祝いの封筒','遊びに来た親せきが、お祝いを届けてくれた。','letter']:p.age<20?[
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
    everyday(s,'treasure',head,story,{cash:p.age<6?1:p.age<20?3:30},prop);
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
    if(e.keepCar||e.keepHouse)return dispatch(s);
    if(e.side!=null){
      (p.promises??=[]).push({k:e.side,pick:e.branch,age:p.age,until:forkAt(p.pos)+SPAN,choice:o.label});
    }
    if(e.club!=null)p.club=e.club;
    if(e.childhood!=null)p.childhood=e.childhood;
    if(e.project){
      if(p.project)(p.backlog??=[]).push(p.project);
      p.project={age:p.age,job:p.job,craft:e.project==='craft',choice:o.label};
    }
    if(e.lane!==undefined){
      p.paths[p.pos]={lane:e.lane};
      log(p,roadTitle(p)+'を選んだ');
      return dispatch(s);
    }
    if(e.reconsider){s.queue.unshift('fork');return dispatch(s)}
    if(e.route==='summit'&&!e.confirm){
      return choice(s,'sea','本当に星降り岬へ進む？','カード'+p.items.length+'枚（合計'+money(collection(p))+'）をすべて失います。最後の収入はなく、寿命が短くなります。3回とも6以上で合計3億円。',[
        opt('分かれ道に戻る','カードはまだ残ります',{reconsider:true},0),
        opt('カードを手放して進む','この決定は取り消せません',{route:'summit',confirm:true},10)]);
    }
    if(e.route){
      if(e.route==='summit'){
        p.behind=total(p)<Math.max(...s.players.map(total));p.award=0;p.attempts=0;
        p.discarded=collection(p);p.lostItems=p.items.length;
        log(p,'カード'+p.lostItems+'枚を手放した（評価額'+money(p.discarded)+'）');
        p.items=[];p.origins=[];
      }
      p.route=e.route;
      const name=p.route==='summit'?'星降り岬':'思い出の港';
      log(p,name+'ルートを選択');
      return report(s,'sea',name+'へ出発！',p.route==='summit'?'残り4マス。1年に1マスずつ、3回挑戦してゴールへ。毎回6〜10で1億円、1〜5は0円。':'思い出の港を経由して、最後の収入マスへ向かおう。');
    }

    if(e.date!==undefined)return romance(s,e.date,false,'',e.invited);
    if(e.garage)return garage(s);
    if(e.propose)return choice(s,'love','どこで想いを伝える？',partners[p.partner][0]+'と過ごした日々を思い出して、場所を選ぼう。',C.proposals.map(([place,detail],i)=>opt(place,detail,{place},p.id%3===i?4:1)),{place:true});
    if(e.place)return romance(s,p.partner,true,e.place);
    if(e.wedding){
      const name=partners[p.partner][0];
      p.married=true;p.wedding=e.wedding;p.marriedAt=p.age;p.bond+=3;
      const guests=active(s).filter(q=>q!==p);
      for(const q of guests){log(q,p.name+'の結婚式に出席！')}
      report(s,'wedding','結婚おめでとう！',name+'と'+e.wedding+'で誓いを交わした。'+(guests.length?guests.map(q=>q.name).join('・')+'もお祝いに！ ':'')+gain(s,p,{cash:500,item:15,source:name+'との結婚式'}));
      s.card.guests=cast(guests);announce(s,name+'と結婚！','heart');return;
    }
    if(e.career)return career(s);
    if(e.promotion){
      const j=job(p),{target,detail}=chance(p,'promotion',j.stat);
      spin(s,'city','昇給試験',stats[j.stat]+'を活かそう。'+target+'以上で基本給が'+C.raise(j)+'万円アップ。',{kind:'promotion',target});
      s.card.odds=detail;return;
    }
    if(e.pay)return spin(s,'city','特別ボーナス',job(p).name+'の腕の見せどころ。出目×45万円の特別報酬！',{kind:'pay'});
    if(e.contest){
      spin(s,c.scene,c.heading,e.contest.target+'以上で優勝！ 10なら賞金は3倍。',{kind:'contest',...e.contest});
      s.card.odds=e.contest.detail;return;
    }
    if(e.job!==undefined){
      const change=p.job>=0;
      p.job=e.job;p.stage=0;p.rank=0;p.joined=p.age;

      const label=job(p).name+(change?'に転職！':'に就職！');
      report(s,'city',label,job(p).description+'最初の目標は'+J.careers[p.job][0]+'。仕事マスで経験を積むと、早く昇進できるよ。');
      announce(s,label,'case');return;
    }
    if(e.past!==undefined){
      p.past={age:p.age,id:e.past};
      p.crush=partners.map((v,i)=>[v,i]).filter(([v])=>v[4]!==p.gender)[p.id%6][1];
      e.ending+=' 隣で笑っていたのは、幼なじみの'+partners[p.crush][0]+'。';
    }
    if(e.earlyComic)p.earlyComic=p.age;
    if(e.distance)p.distance=p.age;
    if(e.goal){if(e.goal==='museum')e.cash=1650;if(e.goal==='world')e.cash=520;p.pursuits.push(e.goal);if(e.goal==='pet')p.petAt=p.age}
    if(e.car!==undefined)p.car=e.car;
    if(e.breakup){p.distance=null;p.reunited=false;p.exes.push(p.partner);p.partner=-1;p.bond=0;p.dates=0}
    if(e.lesson){p.children[e.kid].lesson=e.lesson;p.children[e.kid].dream=({ピアノ:'音楽家',水泳:'水泳選手',絵画:'絵本作家'})[e.lesson];e.ending=e.ending+' いまの夢は'+p.children[e.kid].dream+'。'}
    if(e.inherit)p.children[e.kid].dream=e.inherit;
    if(e.track){p.track=e.track;p.reflection=['college','work','travel'].indexOf(e.track)}
    if(e.dateTime)p.dates++;
    if(e.dream){p.dream++;if(p.dream>=2)e.cash=[0,0,260,720,870][p.dream]||260;}
    if(e.child){
      const names=['ひなた','あさひ','すず','なつ','ゆず','はると','わかば','かなた','りく','うみ'];
      const start=(p.id*3+p.kids.length)%names.length;
      const free=names.slice(start).concat(names.slice(0,start)).filter(n=>!p.children.some(ch=>ch.name===n));
      return choice(s,'baby','家族に迎える子の名前','これから何度も呼ぶ、大切な名前を選ぼう。',free.slice(0,4).map((name,i)=>opt(name,'',{childName:name},i===(p.id+p.turns)%4?5:1)));
    }
    if(e.childName){
      const n=p.kids.length,child={name:e.childName,id:(p.id+n+2)%8,personality:['好奇心いっぱい','のんびり屋','負けず嫌い','おしゃべり好き'][(p.id+n+s.last)%4],dream:['絵本作家','音楽家','宇宙飛行士','料理人'][(p.id+n)%4]};
      p.kids.push(p.age);p.children.push(child);p.bond+=2;
      report(s,'baby','家族が増えました！',child.personality+'の'+child.name+'が小さな手で指をぎゅっと握った。絆＋2。');
      s.card.child={...child,age:0};announce(s,child.name+'が家族に！','people');return;
    }
    if(e.home!==undefined){p.home=e.home;p.houseAt=p.home?p.pos:null;if(e.home){e.ending=homes[p.home][0]+'に引っ越した。'}else{e.ending='家を売って賃貸に移った。';log(p,'賃貸に引っ越し')}}
    if(e.stat!=null)e.plus=Math.max(2,e.plus||0)+(p.job===24&&p.age<65?1:0);
    const detail=gain(s,p,{...e,source:c.heading+'・'+o.label});
    if(e.prop)s.vignette=e.prop;
    report(s,e.scene||c.scene,o.label,(e.ending?e.ending+'　':'')+(detail||'次の一年へ。'));
    if(e.ending&&e.home==null)s.card.outcome=e.ending;
    if(e.club!=null||e.finalClub!=null||e.childhood!=null||e.track||e.project)remember(p,o.label,c.scene,s.vignette);
    if(c.child)s.card.child=c.child;
    if(e.car!==undefined){s.card.car=e.car;announce(s,J.cars[p.car][0]+'に乗り換え！','flag')}
    if(e.home)s.card.house=e.home;
    if(e.past!==undefined||e.goal||e.dream||c.scene==='shop'||e.dateTime&&p.dates===1||e.item>=56)remember(p,o.label,s.card.scene,s.vignette);
    if(e.home){s.card.text+='　家の評価額 '+money(homes[p.home][2])+'。収入マスごとに住居費を'+money(homes[p.home][3])+'節約。';announce(s,homes[e.home][0]+'に引っ越し','home')}
    if(e.track==='college')announce(s,'大学に入学！','book');
    if(e.track&&e.track!=='college')log(p,e.track==='work'?'職業体験に参加':'仲間と卒業旅行へ');
  }
  // A child's contract is an annual rate. A payday pays the full four years,
  // including when the parent receives a pension. No partial share or second spin.
  const childRates={'絵本作家':325,'音楽家':350,'宇宙飛行士':610,'料理人':410,'水泳選手':390,'漫画家':380,'サッカー選手':540,'YouTuber':350};
  function childSalary(ch){
    return childRates[ch.dream]??jobs.find(j=>j.name===ch.dream)?.pay??350;
  }
  const familyWages=p=>p.children.filter((q,i)=>p.age-p.kids[i]>=25).map(ch=>({name:ch.name,amount:4*childSalary(ch)}));
  function payday(s,n,test){
    const p=player(s),{age}=test,student=studying(p),child=age<20||student,retired=age>=65,j=job(p);
    const employed=!child&&!retired,fixed=employed&&j.unit===0;
    const extra=!fixed&&test.target&&n>=test.target?120:0;
    const gross=child?(student?25+n*3:age<6?2+n:8+2*n):retired?580+32*n:4*C.salary(p,j,n);
    const cost=child?0:retired?480:740;
    const family=p.married?Math.min(270,120+6*p.bond)-72*p.kids.filter(b=>age-b<18).length:0;
    const rent=homes[p.home][3],shop=p.pursuits.includes('shop')?120:0;
    const children=familyWages(p),kids=children.reduce((sum,q)=>sum+q.amount,0);
    const change=gross-cost+family+rent+shop+extra+kids;
    p.cash+=change;p.lastPay=change;
    p.childEarnings=(p.childEarnings||0)+kids;
    const label=student?'学生の生活費':child?'おこづかい':retired?'年金':j.name+(fixed?'の固定給':'の給与');
    s.annual=(kids?'家族の手取り':label)+'　'+signed(change);
    const lines=[[employed?(fixed?'固定給4年分':'給与4年分'):label,gross]];
    if(extra)lines.push(['業績賞与',extra]);
    for(const q of children)lines.push([q.name+'の給与',q.amount]);
    if(cost)lines.push(['生活費',-cost]);
    if(family)lines.push(['家族の家計',family]);
    if(rent)lines.push(['住居費の節約',rent]);
    if(shop)lines.push(['店の利益',shop]);
    const note=child?'大切に使おう。':lines.map(([name,v])=>name+' '+signed(v)).join(' ／ ');
    const hit=employed&&n===10&&j.hit;
    const lead=hit?({9:'映画化が決定！',12:'予約が殺到！',24:'人気店から特別オファー！',25:'動画が大ヒット！'}[j.id]||'大成功！'):'';
    report(s,child?'home':'city',s.annual,lead+note,change>=0);
    s.card.payroll={lines,fixed,kids,lead,change};

  }
  function resolve(s,n,test){
    const p=player(s);
    const ok=n>=test.target;
    switch(test.kind){
      case 'honor':return present(s,n);
      case 'love':{
        const name=partners[test.id][0];
        if(!ok){
          if(test.propose)p.bond++;else p.lastInvite=test.id;
          return report(s,'love','もう少し時間をかけよう',name+(test.propose?'とは、もう少しふたりの時間を重ねることに。次はもっと気持ちが伝わりそう。':'とは友達から。次に同じ人を誘えば、今日より話しやすい。')+gain(s,p,{stat:2})+(test.propose?' ・ 絆＋1':''),false);
        }
        if(!test.propose){p.partner=test.id;p.bond=1;p.dates=0;p.togetherSince=p.age;report(s,'love','ふたりの物語が始まる',name+'も同じ気持ちだった！ 次の休日に、ふたりで出かける約束をした。 '+gain(s,p,{item:12,source:name+'との交際記念'}));announce(s,name+'と交際開始','heart');return}
        remember(p,test.place+'でプロポーズ成功','love');
        return choice(s,'love','プロポーズ成功！',name+'とどんな式を挙げよう？',['海のチャペル','花の庭園','星空のテラス'].map((wedding,i)=>opt(wedding,'',{wedding},p.id%3===i?4:1)));
      }
      case 'promotion':return report(s,'city',ok?'昇給試験に合格！':'次に向けて特訓',(ok?'次の給料から基本給が上がる。':'今回は届かず。先輩と苦手な課題を練習した。')+gain(s,p,ok?{rank:true}:{stat:job(p).stat,plus:2}),ok);
      case 'pay':return report(s,'city',job(p).name+'の特別賞与',gain(s,p,{cash:n*45}));
      case 'treasure':{
        const id=test.pool[((p.pos+p.age)%Math.ceil(test.pool.length/4))*4+(n===10?3:n>=8?2:n>=5?1:0)];
        return report(s,'treasure',items[id].name+'を見つけた！',gain(s,p,{item:id}));
      }
      case 'contest':{
        const story=C.tournaments[test.index]?.[ok?4:5]||(ok?'会場から拍手が響いた。':'仲間と次の作戦を練った。');
        const sponsor=ok&&p.car===2;
        const caption=story+(sponsor?' スポンサーからもお祝いが届いた！':'');
        const result=ok?{cash:test.prize*(n===10?3:1)+(sponsor?220:0),win:true}:{stat:test.stat,plus:2};
        return report(s,'show',n===10?'大記録で優勝！':ok?'優勝おめでとう！':'次の大会を目指して',caption+' '+gain(s,p,result),ok);
      }
      case 'summit':{
        const success=n>=6,amount=success?PRIZE:0;
        p.attempts=(p.attempts||0)+1;p.award+=amount;p.cash+=amount;
        const status=p.attempts+' / 3回　合計 '+money(p.award);
        remember(p,'星降り岬　'+status,'show');
        report(s,'show',success?'星が輝いた！ 1億円獲得':'今回は0円',status+(p.attempts===3?'　次はゴール！':'　残り'+(3-p.attempts)+'回！'),success);
        s.card.capeResult=true;return;
      }
      case 'salary':return payday(s,n,test);
    }
  }

  function dispatch(s){
    const p=player(s),a=p.age;
    const task=s.queue.shift();
    s.vignette=null;
    s.card=null;
    switch(task){
      case 'first':return choice(s,'babyPlay','小さなころのお気に入り','家族が残したアルバム。何に夢中な姿を写そう？',C.memories.map(([label,ending,,prop],i)=>opt(label,['読み聞かせの時間','外で遊ぶ時間','一緒に歌う時間'][i],{childhood:i,ending,stat:i,prop},i===p.firstRoll%3?5:1)));
      case 'clubFinal':return clubFinal(s);
      case 'followUp':return followUp(s);
      case 'callback':return callback(s);
      case 'project':return rewardProject(s);
      case 'memory':return memory(s);
      case 'social':return social(s);
      case 'garage':return garage(s);
      case 'milestone':return p.stage<3&&p.age-p.joined>=(p.stage+1)*9?milestone(s):dispatch(s);

      case 'anniversary':{
        const years=a-p.marriedAt;
        report(s,'love','結婚'+years+'周年',partners[p.partner][0]+'と'+p.wedding+'を再訪。あの日の写真と同じ場所で一枚。'+gain(s,p,{bond:2}));
        announce(s,'結婚'+years+'周年！','heart');return;
      }
      case 'ready':s.phase='ready';return;
      case 'road':return junction(s);
      case 'raffle':return spin(s,'show','特別賞の抽選　'+(s.honors.length+1)+' / 4','当たった賞のトップに1億円。同率なら山分け！',{kind:'honor',eligible:candidates(s)});
      case 'results':s.phase='results';return;
      case 'salary':{
        const age=a,j=job(p);
        if(age>=20&&age<65&&!studying(p)&&!j.unit)return payday(s,0,{age});
        const label=studying(p)?'学生の生活費':age<20?'おこづかいの日':age>=65?'年金の日':j.name+'の給料日';
        const detail=studying(p)?'25＋出目×3万円':age<20?(age<6?'2＋出目':'8＋出目×2')+'万円':age>=65?'580＋出目×32万円':'（'+(j.pay+p.rank*C.raise(job(p)))+'＋出目×'+j.unit+'）万円 × 4年分';
        const bonus=a>=20&&!studying(p)&&a<65?chance(p,'salary',j.stat):null;
        const peak=bonus&&j.hit?'10で年収＋'+money(j.hit)+'。':'';
        spin(s,age<20?'home':'city',label,bonus?detail+'。'+peak+bonus.target+'以上で賞与120万円！':'収入マスで必ずストップ！ '+detail+'。',{kind:'salary',age,target:bonus?.target});
        if(bonus)s.card.odds=bonus.detail;
        return;
      }
      case 'school':return school(s);
      case 'firstJob':
        career(s,true);
        if(p.track==='college')announce(s,'大学を卒業！','book');
        return;
      case 'love':return love(s);
      case 'career':return career(s);
      case 'coach':
        p.job=26;p.rank=0;p.stage=0;p.joined=a;
        report(s,'city','ピッチからベンチへ','最後の試合を終え、現役を引退。今度はサッカーコーチとして子どもたちの夢を育てる。固定年収425万円で再出発！');
        announce(s,'サッカーコーチに転身！','case');return;
      case 'retire':
        report(s,'city','第二の人生へ',job(p).name+'を引退。退職金 '+gain(s,p,{cash:650+60*p.rank+(p.job===3?(65-p.joined)*35:0)})+'。これからは収入マスで年金を受け取る。');
        announce(s,'仕事を引退','case');return;
      case 'child':{
        const idx=s.childQueue.shift(),child=p.children[idx],age=p.age-p.kids[idx];
        if(age===18){
          report(s,'baby',child.name+'、いってらっしゃい！',child.name+'が独立。'+child.dream+'を目指して新しい町へ。'+gain(s,p,{bond:3}));
          announce(s,child.name+'が独立！','people');
        }else if(age===7){
          choice(s,'baby',child.name+'の習い事',child.personality+'な子にぴったりなのは？',['ピアノ','水泳','絵画'].map((v,i)=>opt(v,'',{lesson:v,kid:idx,stat:i,ending:'週末の楽しみができた！ '+child.name+'は毎朝、自分から練習を始めた。'},i===idx?4:1)));
        }else if(age===10){
          report(s,'baby',child.name+'の運動会',(child.lesson||'毎日の練習')+'でついた集中力で、親子競技のスプーンから一度も玉を落とさなかった！ '+gain(s,p,{bond:1}));
        }else if(age===15){
          choice(s,'baby',child.name+'の進路相談','「家の仕事の話も聞いてみたいな」',[opt(job(p).name+'の話をする','',{inherit:job(p).name,kid:idx,bond:2,ending:'「同じ仕事を目指してみる！」と目を輝かせた。'},p.id%2?5:1),opt('今の夢を応援する','',{bond:2,ending:child.dream+'への道を一緒に調べた。'},3)]);
        }else if(age===25){
          report(s,'baby',child.name+'からの便り','「'+child.dream+'として初めての仕事が決まったよ！」収入マスごとに'+child.name+'の給与4年分（'+money(4*childSalary(child))+'）を全額受け取れる。'+gain(s,p,{bond:1}));
          announce(s,child.name+'の夢が実現！','star');
        }else{
          choice(s,'baby',child.name+'・'+age+'歳',age===5?'「大きくなったら'+child.dream+'になりたい！」どう応援する？':child.dream+'の仕事を調べて、学校で発表するそうだ。どう手伝う？',[
            opt(age===5?'一緒にまねをする':'発表の練習につきあう','',{stat:1,plus:2,bond:2,ending:child.name+'と笑いながら何度も練習した。'},4),
            opt('本を一緒に選ぶ','費用 1万円',{cash:-1,stat:0,bond:1,ending:child.name+'が気になったことをノートに書き始めた。'},3)]);
        }
        s.card.child={...child,age};return;
      }
      case 'fork':{
        const gap=Math.max(0,...s.players.map(q=>total(q)-total(p)));
        const cost=collection(p)+1800+familyWages(p).reduce((sum,q)=>sum+q.amount,0);
        return choice(s,'sea','最後の分かれ道','首位との差は'+money(gap)+'。星降り岬は全カードと最後の収入を手放し、寿命が短くなる。',[ 
          opt('思い出の港 ｜ 残り26マス','カードを残して最後の収入へ',{route:'port'},5),
          opt('星降り岬 ｜ 残り4マス','3回挑戦・毎回50％で1億円',{route:'summit'},gap>0&&(gap>cost*1.3||gap>2500&&cost<6000&&p.id%2)?9:1)]);
      }
      case 'summit':
        spin(s,'show','星降り岬　'+((p.attempts||0)+1)+' / 3回目','6〜10で1億円、1〜5は0円。これまでの合計 '+money(p.award)+'。',{kind:'summit',target:6});
        return;
      case 'gift':
        p.award=1500;log(p,'港の記念盾カードを受賞');
        return report(s,'treasure','思い出の港の記念盾','町への貢献が認められた！ '+gain(s,p,{item:20,source:'思い出の港の記念盾'}));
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
  // The cape has three guaranteed stops followed directly by the goal.
  const cape=[403,404,405,406,407,408,417,420,432,434];
  const mandatory=t=>['pay','gift','summit','goal'].includes(t);
  function trail(p,n=10,stop=true){
    const path=[];
    let at=p.pos;
    while(at<GOAL&&path.length<n){
      if(p.route==='summit'&&at>=408)at=cape.find(k=>k>at);
      else at++;
      path.push(at);
      if(stop&&mandatory(tile(at,p.age,p.route)))break;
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
    else if(t==='summit')s.queue.push('summit');
    else{
      if([6,13,16,19].includes(a))s.queue.push('school');
      if(a===18&&p.club!=null)s.queue.push('clubFinal');
      if(a===27&&p.reflection!=null)s.queue.push('followUp');
      if(p.promises?.[0]?.until<=p.pos)s.queue.push('callback');
      if(t==='pay')for(let n=(p.backlog?.length||0)+Number(!!p.project);n>0;n--)s.queue.push('project');
      if((a===20&&!studying(p)||a===22)&&p.job<0)s.queue.push('firstJob');
      const changing=p.job===14&&a>=35&&a<65;
      if(changing)s.queue.push('coach');
      if(a===65)s.queue.push('retire');
      // Tell the family about the new job before counting the child's first salary.
      const children=p.kids.map((b,i)=>[a-b,i]).filter(([age])=>[5,7,10,12,15,18,25].includes(age));
      for(const [age,i] of children)if(age===25){s.childQueue.push(i);s.queue.push('child')}
      if(t==='pay')s.queue.push('salary');
      // The landing and every birthday event coexist, even on the same turn.
      if(!['pay','summit','gift'].includes(t))s.queue.push('landing');
      if([25,32,40,52,62,76].includes(a)&&t!=='heart')s.queue.push('love');
      if([30,45,55].includes(a)&&t!=='work')s.queue.push('career');
      for(const [age,i] of children)if(age!==25){s.childQueue.push(i);s.queue.push('child')}
      if(a===2)s.queue.push('first');
      if(a===11||a===34&&p.past)s.queue.push('memory');
      const meeting=[9,23,29,36,47,59].indexOf(a);
      if(meeting>=0&&p.id===(meeting<2?0:(meeting-1)%s.players.length))s.queue.push('social');
      if([26,46].includes(a))s.queue.push('garage');
      if(!changing&&p.job>=0&&p.joined>=20&&a<65&&p.stage<3&&a-p.joined>=(p.stage+1)*9)s.queue.push('milestone');
      if(p.married&&[10,25,50].includes(a-p.marriedAt))s.queue.push('anniversary');

      if(forks.includes(p.pos))s.queue.push('road');
      if(p.pos===408)s.queue.push('fork');
      if(p.pos===420)s.queue.push(t);
    }
    dispatch(s);
  }
  // Pick the value at the brake press and persist it before displaying the result.
  function advanceState(s,action,value){
    if(player(s).route==='summit'&&s.phase==='ready'&&action==='startSpin'){
      s.last=1;s.phase='walking';s.moving=true;return s;
    }
    if(action==='reselect'&&s.phase==='choice'&&s.card?.parent){s.card=s.card.parent;return s}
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
    const {cash,bond,rank,job:oldJob}=before,skill=before.skill.slice();
    const selected=action==='choose'?prior?.options?.[value]:null;
    advanceState(s,action,value);
    const p=player(s),c=s.card;
    if(p!==before||!c||c===prior)return s;
    if(selected&&s.phase==='choice'&&(selected.e.propose||selected.e.child||selected.e.career||selected.e.garage)){
      c.parent=prior;
    }
    if(s.phase!=='report'||c.honor)return s;
    const out=[];
    if(cash!==p.cash)out.push(['coin',signed(p.cash-cash),p.cash<cash]);
    p.skill.forEach((v,i)=>{if(v===skill[i])return;
      const up=C.level(v)>C.level(skill[i]);
      if(up)(c.upgrades??=[]).push(stats[i]+' '+C.grade(skill[i])+' → '+C.grade(v));
      out.push([['book','leaf','star'][i],stats[i]+(up?' '+C.grade(skill[i])+' → '+C.grade(v):C.grade(v)==='S'?' S':' ＋'+(v-skill[i])),false,up])});
    if(bond<p.bond)out.push(['heart','絆 ＋'+(p.bond-bond)]);
    if(oldJob===p.job&&rank<p.rank)out.push(['case','基本給 ＋'+C.raise(job(p))+'万円']);
    c.receipt=out;
    if(selected){
      c.from=prior.heading;
      if(c.outcome)c.text=c.outcome;
      if(selected.e.keepJob)c.brief=true;
      if((selected.e.dateTime||selected.e.distance)&&!p.married){
        const stat=partners[p.partner][2],after=chance(p,'love',stat,{propose:true}).percent;
        c.next='デート'+p.dates+'回 ・ プロポーズ成功率 '+after+'%'+(after===90?'（上限）':'');
      }
      if(selected.e.project)c.next='次の収入マスで、仕事の続報が届くよ。';
      if(selected.e.side!=null)c.next='みんなの道に戻るころ、この続きが届くよ。';
      if(selected.e.club!=null)c.next='この部活の物語は高校まで続くよ。';
      if(selected.e.track)c.next=selected.detail;
      if(selected.e.goal==='shop')c.next='次の収入マスから店の利益も受け取れるよ。';
      if(selected.e.car!=null)c.next=C.vehicle[selected.e.car][2];
    }
    if(c.upgrades)log(p,'ランクアップ！ '+c.upgrades.join(' ／ '));
    if(!c.notice&&!p.done&&!c.shared)log(p,c.heading+'　'+c.text+(c.effect?'　'+c.effect:'')+(c.outcome&&out.length?'　'+out.map(x=>x[1]).join(' ／ '):''));
    else if(c.brief&&c.notice)log(p,c.text);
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
  // Convert in-progress v8 turns once. Keep held cards, earned cash and job IDs.
  function resume(s){
    if(!s||s.rules===9||s.phase==='results')return s;
    s.rules=9;s.asked=[];
    const p=player(s),c=s.card;
    s.queue=s.queue.filter(task=>task!=='festival');
    delete s.festivals;
    for(const q of s.players){
      delete q.discovered;
      if(q.done)continue;
      if(q.job===14&&q.age>=35&&q.age<65)Object.assign(q,{job:26,stage:0,rank:0,joined:35});
      if(q.route==='summit'){
        // A previous prize counts as the first resolved stop.
        q.attempts=q.award>0?1:0;
        q.pos=q.attempts?417:408;
      }
    }
    if(c?.mini)dispatch(s);
    else if(s.phase==='choice'&&c.grid==='jobs'){
      career(s,c.initial);
      if(c.parent)s.card.parent=c.parent;
    }else if(s.phase==='choice'&&c.grid==='roads')junction(s);
    else if(s.phase==='choice'&&c.options.some(o=>o.e.route)){
      s.queue.unshift('fork');dispatch(s);
    }else if(c?.test?.kind==='summit'&&!s.moving){
      p.pos=417;c.test={kind:'summit',target:6};c.heading='星降り岬　1 / 3回目';c.text='6〜10で1億円、1〜5は0円。';
    }else if(c?.test?.kind==='salary'&&s.phase==='spin'){
      s.queue.unshift('salary');dispatch(s);
    }
    return s;
  }
  return {resume,childSalary,familyWages,lanes,mandatory,chance,trade,role,GOAL,ADULT,INTERVAL,SPAN,forks,studying,cape,trail,destination,create,player,title,job,family,money,signed,base,total,collection,ranking,tile,tileFor,act,cpu,draw,awards,candidates,activePath,roadTitle,forkAt,lifeStage,simulate};

})();
if(typeof module!=='undefined')module.exports=Life;
