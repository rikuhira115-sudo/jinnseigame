'use strict';
// Rules shared by a local party and the computer players. Amounts are in 万円.
function makeTour(B,S){
 const rand=n=>Math.floor(Math.random()*n),pick=a=>a[rand(a.length)],roll=()=>1+rand(10);
 const shuffle=xs=>{const a=[...xs];for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
 const homes=['賃貸','マンション','一戸建て','高級住宅','豪邸','大豪邸'].map((name,i)=>{
   const price=[0,3000,6000,10000,15000,25000][i];
   return {name,price,limit:i+1,cost:price/10,refund:price*.8,value:price*1.2}
 });
 const styles=['堅実','恋愛重視','仕事重視','冒険','バランス'];
 const colors=['#dc334b','#0f69cc','#00865e','#9147c7','#d75c08','#ba227f'];
 const names=['なつ','まこと','ゆき','みなと','そら','すみれ','れい','ひなた','あき','かなで','りお','はな'];
 const jobs=['パン職人','整備士','デザイナー','建築士','研究者','医師'];
 const childPay=[200,400,600,1000,1500,2000];
 const mark=(s,what)=>s.milestones.push(Math.floor(s.age)+'歳　'+what);
 function create(mode,profiles){
   if(profiles.length<1||profiles.length>6)throw Error('人数');
   const players=profiles.map(({player,type=3,cpu=false,color,pad},id)=>{
     const s={...B.initial(mode,type),id,cpu,player,color:color??id,pad:pad??id,style:cpu?pick(styles):'',quizzes:[]};
     if(mode!=='full')for(let i=0;i<3;i++)S.meet(s,S.newcomer(s));
     return s
   });
   const m={v:9,mode,players,order:players.map(p=>p.id),cursor:0,round:1,quizzes:[],draw:[],stage:'order',next:[],notices:[]};
   m.next=[...m.order];return m
 }
 function rollOrder(m,n){
   const s=m.players[m.next.shift()];s.lots??=[];s.lots.push(n);
   if(m.next.length)return;
   // Each tied group resolves its own place, without changing other groups.
   const compare=(a,b)=>{let x=m.players[a].lots,y=m.players[b].lots;for(let i=0;i<x.length;i++)if(x[i]!==y[i])return y[i]-x[i];return 0};
   m.order.sort(compare);
   m.next=m.order.filter((id,i,a)=>i>0&&!compare(id,a[i-1])||i+1<a.length&&!compare(id,a[i+1]));
   if(!m.next.length)m.stage='orderDone'
 }
 const current=m=>m.players[m.stage==='order'?m.next[0]:m.order[m.cursor]];
 const canLove=s=>s.age>=15&&(s.spouse==null||s.age<46&&s.children.length<homes[s.house].limit);
 function refresh(s){s.noRomance=!canLove(s)}
 function buy(s,id,insured){
   const h=homes[id],cost=h?.price+(insured?h?.cost:0);
   if(!id||!h||!s.deed||s.bought||s.used||s.cash<cost||s.age<20)return false;
   s.cash-=cost;s.house=id;s.insured=insured;s.bought=true;s.deed=0;s.used=true;
   mark(s,h.name+'を購入'+(insured?'（保険あり）':''));refresh(s);return true
 }
 function damage(s){
   const h=homes[s.house],amount=s.insured?h.refund:0;
   s.insured=false;s.house=0;refresh(s);mark(s,h.name+'を失い、賃貸へ');return amount
 }
 function propose(m,s,id,num){
   if(s.age<18||s.spouse!=null||!(id in s.contacts)||s.blocked.includes(id))throw Error('求婚できない相手');
   if(num>s.contacts[id]){s.exact++;s.lastGift=s.turn;return false}
   s.spouse=id;s.wedAge=s.age;s.bond=0;
   for(const p of m.players)if(p!==s&&p.player.sex===s.player.sex){delete p.contacts[id];p.blocked.push(id)}
   mark(s,S.contact(s,id).name+'と結婚');refresh(s);return true
 }
 const trips=[['海辺を散歩',0,35,'beach'],['レストランで食事',50,65,'restaurant'],['海の見えるホテル',300,100,'terrace']];
 function together(s,i){
   const [,cost,gain]=trips[i];
   if(s.spouse==null||!canLove(s)||cost>0&&cost>s.cash)throw Error('夫婦デートの条件');
   s.cash-=cost;s.bond=Math.min(100,s.bond+gain);
   if(s.bond<100)return null;
   s.bond=0;
   const taken=[s.player.name,S.contact(s,s.spouse).name,...s.children.map(c=>c.name)];
   const child={name:pick(names.filter(n=>!taken.includes(n))),born:s.age,age:0,level:0,wage:0,preset:rand(12)};
   s.children.push(child);mark(s,child.name+'が誕生');refresh(s);return child
 }
 function growFamily(s){
   const notes=[];
   for(const c of s.children){
     const prev=c.age;c.age=Math.floor(s.age-c.born);
     for(const [age,msg] of [[6,'小学校に入学'],[12,'中学校に入学'],[15,'高校に入学'],[18,'大学に進学']]){
       if(prev<age&&c.age>=age&&(age!==18||c.level>=3))notes.push(c.name+'が'+msg)
     }
     if(!c.wage&&c.age>=(c.level>=3?22:18)){
       c.job=jobs[c.level];c.wage=childPay[c.level];notes.push(c.name+'が'+c.job+'に就職！　給料日ごとに＋'+c.wage+'万円')
     }
   }
   for(const n of notes)mark(s,n);
   return notes
 }
 function familyPay(s){
   const p=s.spouse==null?null:S.contact(s,s.spouse);
   const partner=!p?0:s.age>=65?[200,500,1000][p.stars-1]:p.wage;
   const kids=s.children.reduce((n,c)=>n+c.wage,0);
   return {partner,kids,total:partner+kids}
 }
 function pay(s,n){
   let r=B.pay(s,n),f=familyPay(s);s.cash+=f.total;
   return {...r,own:r.cash,...f,cash:r.cash+f.total}
 }
 // The market visits every third payday starting with the second. Its last
 // stop is always before the final payday, including on the quick course.
 const catalog={
   exact:['ピッタリ','◎','1〜10マス先の行き先を選ぶ。移動はこれで完了。',850,14,'#1366b0'],
   express:['給料日直行','»','本線で次の給料日へ直行。途中のマスは通過する。',300,9,'#08767b'],
   lesson:['特訓','✎','今すぐ成長イベントを選べる。終わったら通常移動。',650,15,'#7244b2'],
   trek:['宝の地図','✦','お宝を1つ発見。価値は決算で公開。その後は通常移動。',1300,0,'#a85b12'],
   mentor:['仕事のお守り','♜','解雇か降格のときに使うと、今の役職を守れる。',1800,0,'#234789'],
   shield:['お守り','守','トラブルが起きたときに使うと、被害を防げる。',400,6,'#584ca3'],
   loveCard:['恋愛','♥','恋愛マスと同じ行動ができる。終わったら通常移動。',800,22,'#bd335f'],
   change:['転職','↗','別の仕事に応募。不合格でも今の仕事は続けられる。',450,0,'#007860'],
   deed:['住宅購入','⌂','一生に一度の家を選ぶ。購入後に通常移動。',0,0,'#89503b']
 };
 function shopDue(s){
   return s.pays>=2&&(s.pays-2)%3===0&&s.pays<30-s.skip&&s.shopped!==s.pays
 }
 function offers(s){
   if(!shopDue(s))return [];
   const student=s.age<18||s.student,work=s.age<65&&!student&&s.job!=null;
   const pack=['exact','express','shield'];if(s.age>=3)pack.unshift('lesson');
   if(canLove(s)&&s.age<65)pack.push('loveCard');
   if(work)pack.push('change');
   if(work&&s.job!==6&&s.rank<3)pack.push('mentor');
   if(!student&&s.pays%6===5)pack.push('trek');
   return pack.map(key=>({key,price:catalog[key][student?4:3]}))
 }
 function purchase(s,key){
   const row=offers(s).find(o=>o.key===key);
   if(!row||s.cash<row.price)return false;
   s.cash-=row.price;s[key]++;s.shopped=s.pays;
   const msg=catalog[key][0]+'カード購入　−'+row.price+'万円';
   if(s.history.length)s.history[s.history.length-1]+='　／　'+msg;
   mark(s,msg);return true
 }
 function cpuBuy(s){
   const wants=[s.job===6?'change':'',s.style==='恋愛重視'?'loveCard':'',
     s.age<22?'lesson':'',s.style==='堅実'?'shield':'',s.style==='仕事重視'?'mentor':'',
     'exact','mentor',s.style==='冒険'?'express':'','trek','shield',s.age<65?'lesson':''];
   const rows=offers(s);
   return wants.find(k=>k&&!s[k]&&rows.some(r=>r.key===k&&s.cash>=r.price*(s.style==='堅実'?2:1)))||null
 }
 function cpuMove(s){
   if(s.used||s.age<6)return;
   if(s.lesson)return {key:'lesson'};
   if(s.trek)return {key:'trek'};
   if(s.exact){
     const paths=B.options(s.pos),goal=canLove(s)&&(s.style==='恋愛重視'||s.spouse==null)?'h':'l';
     const index=paths.findIndex(p=>B.effective(s,B.cells[p.at(-1)].k)===goal);
     if(index>=0)return {key:'exact',index}
   }
   if(s.express&&B.paydayPath(s.pos).length>=8)return {key:'express'}
 }
 function prepare(m,s){
   s.quizzes=m.quizzes;refresh(s);
   if(s.prepared||s.finished||s.started===s.turn)return [];
   s.started=s.turn;
   const info=growFamily(s),age=s.age;
   const retired=B.transition(s);
   if(retired){const msg=retired+'を引退し、'+B.jobs[s.job].name+'へ';info.push(msg+'。次の給料日から固定給です。');mark(s,msg)}
   const milestones={0:'潮風の街で誕生',6:'小学校に入学',12:'中学校に入学',15:'高校に入学',18:'高校を卒業'};
   if(age in milestones)mark(s,milestones[age]);
   if(age===20){s.deed=1;mark(s,'住宅購入カードを入手');info.push('住宅購入カードが届きました。移動前に一度だけ家を購入できます。')}
   if(age===22&&s.student){s.student=false;s.degree=true;mark(s,'大学を卒業');info.push('大学を卒業！　大卒限定の仕事にも応募できます。')}
   if(age===65&&s.job!=null)mark(s,B.jobs[s.job].name+'を定年退職');
   return info
 }
 function signature(m,s,other){
   const {id,job,player}=other;
   s.autographs.push({id,job,by:player.name,run:other.career.length})
 }
 function appraisal(m,s){
   return [...s.items.map(name=>({name,value:S.items[name].value})),...s.autographs.map(x=>{
     const source=m.players[x.id],rank=source.career[x.run]?.rank??source.rank;
     return {name:x.by+'のサイン（'+B.jobs[x.job].name+'）',value:[500,900,1400,2000][rank]}
   })]
 }
 function accident(s,big){
   const h=homes[s.house],money=big?(s.insured?h.refund:0):-Math.round(h.price*.05);
   const result=big?'家族は無事だったけれど、'+h.name+'は全壊。賃貸に引っ越した。'+(money?'保険金が振り込まれた。':'保険には入っていなかった。'):'職人さんが屋根を直してくれた。これで雨の日も安心だ。';
   const effect={label:'そのまま進む',action:'家族の無事を確認して、修理業者に調べてもらった。',text:result,cash:money,mood:5};
   const e={title:big?'大きな地震':'屋根の修理',text:big?'地面が大きく揺れた。避難先から戻ると、家が傾いている。':'天井から水の音がする。屋根を見上げると、瓦がずれていた。',bg:'house',mood:4,resolve:r=>{if(big&&!r.shield)damage(s)}};
   if(!s.shield)e.outcome=effect;
   else{
     e.question=big?'このままでは家を失う。お守りを使う？':'修理には'+(-money)+'万円かかる。お守りを使う？';
     e.options=[{label:'お守りを使う',action:'ポケットのお守りが光り、目の前がぱっと明るくなった。',text:'家に傷ひとつない。いつものわが家に帰ってこられた！',shield:true},effect]
   }
   return e
 }
 function outing(s){
   const kids=s.children.filter(c=>c.age>=3&&c.age<18&&c.level<5);
   if(!kids.length)return;
   const c=pick(kids);
   const rows=[
     ['水族館の一日','水槽の魚をずっと目で追っている。次は何をしよう？','aquarium','海の図鑑を買う','図鑑と水槽を交互に見て、魚の名前を次々に見つけた。','魚の絵を描く','帰ってからも、魚の模様を二人で描き足した。'],
     ['星空の下で','夕方、一番星を見つけた。「あの星、何て名前？」','park','天文台の教室へ','望遠鏡から見えた星の色を、うれしそうにノートに書いている。','庭で星を探す','毛布を広げ、星をつないで二人だけの星座を作った。'],
     ['日曜のお出かけ','カレンダーに小さな丸がついている。二人で遊ぶ約束の日だ。','park','遊園地へ行く','観覧車の中から島の地形をスケッチ。次は地図を作るそうだ。','公園へ行く','砂場に大きな山と川を作った。仕上げに旗を立てようとしたら……'],
     ['初めての音楽会','おもちゃのピアノで、朝から歌を弾いている。','home','音楽教室へ行く','先生の伴奏に合わせて最後まで弾けた。得意げな顔でこっちを見ている。','一緒に歌う','音が外れるたびに笑って、最後は二人で大合唱。']
   ];
   if(c.age>=6)rows.push(['算数の宿題','机の上には、消しゴムのかすがいっぱい。分数の計算に苦戦している。','home','塾で習う','新しい解き方を覚えて、今度は私に教えてくれた。','家で教える','丸いパンを切って説明したら、「わかった！」と笑った。']);
   const fresh=rows.filter(r=>s.turn-(s.recent[r[0]]??-20)>10);
   if(!fresh.length)return;
   const [title,text,bg,p,a,q,b]=pick(fresh);
   const [gift,extra]={
     '水族館の一日':['exact','絵を水族館に送ると、参加賞のカードが届いた。'],
     '星空の下で':['shield','星に願いをこめて、お守りを二人で作った。'],
     '日曜のお出かけ':['exact','山の中から、公園の宝探し大会のカードが出てきた！'],
     '初めての音楽会':['shield','歌を聴いた家族が、発表会のお守りを作ってくれた。'],
     '算数の宿題':['exact','「ぴったり半分！」と、手作りのカードをくれた。']
   }[title];
   const cost=c.age<6?40:100;
   return {title,bg,text:c.name+'と過ごす休日。'+text,child:c,options:[
     {label:q,action:'今日は'+c.name+'と二人で挑戦してみよう。',text:b+'\n'+extra,card:gift},
     {label:p+'　'+cost+'万円',action:c.name+'と一緒に出かけた。どんな体験になるかな。',text:a,cost,cash:-cost}],
     resolve:r=>{if(r.cost)c.level=Math.min(5,c.level+(c.age<6?1:2))}}
 }

 function group(m,s,others){
   const school=s.age<18||s.student;
   const cast=[s,...shuffle(others).slice(0,pick([1,2,5]))],amt=school?(s.age<12?3:12):250;
   const who=cast.map(p=>p.player.name).join('、');
   const menu=school?[
     ['クイズ屋台','クイズの問題を考えた。','難問が大評判。みんなで答えを説明するうちに、教え方も上達した。','急に雨が降ってきた。濡れた問題用紙を全員で刷り直した。'],
     ['リレー大会','急いでバトンを作って、リレーに出場した。','最後の一歩まで走り切った。全員が自己ベストを更新！','バトンを落として壊してしまった。みんなで新しいものを買った。'],
     ['合唱ステージ','練習していた歌をステージで披露した。','満席の会場から拍手が響く。恥ずかしがらずに声を出せた！','借りていたマイクが故障。みんなで修理代を出し合った。']
   ]:[
     ['ご当地グルメ','商店街の食べ歩きツアーに参加した。','私たちがちょうど来場一万人目！　全員に記念の旅行券が届いた。','注文したつもりの定食はまさかの特別コース。予算をオーバーした。'],
     ['海辺をサイクリング','自転車を借りて海沿いを一周した。','向かい風にも負けず、みんなで坂をこぎ切った！','突然の雨で自転車を取りに来てもらった。回収費用がかかってしまった。'],
     ['記念撮影','港の写真コンテストにみんなで応募した。','作品が入賞！　全員に記念のお宝が贈られた。','潮風で借りたレンズに傷がついた。みんなで弁償した。']
   ];
   return {title:school?'学校祭の出し物':'みんなで島めぐり',bg:school?'school':'port',peers:cast.slice(1),
    text:'参加者　'+who+'\n'+(school?'学校祭が始まった！　みんなでどの催しに参加しよう？':'次の船まで時間がある。みんなで何をしよう？'),
    options:menu.map(([label,action],i)=>({label,action,text:menu[i][2],route:i})),
    resolve(r){
      const i=r.route,ok=rand(10)<7;r.text=menu[i][ok?2:3]+'\n参加者全員に同じ結果が届いた。';
      if(!ok){r.cash=-amt;r.mood=5}
      else if(school||i===1)r.stat=i;
      else if(i===2)r.item=pick(Object.keys(S.items));else r.cash=amt*2;
      if(r.stat!=null&&cast.some(p=>B.grade(p.stats[r.stat])===5)){
        delete r.stat;r.card='exact';r.text=menu[i][2]+'\nSランクの仲間と大活躍！　全員に記念のカードが届いた。'
      }
      r.shared=true;r.gains=[];
      for(const p of cast){
        if(r.stat!=null){const d=B.grow(p,r.stat,1.8);if(d)r.gains.push({id:p.id,i:r.stat,delta:d});if(s===p)r.delta=d}
        if(s===p)continue;
        if(r.card){p[r.card]++;p.lastGift=p.turn}
        if(r.item)p.items.push(r.item);
        if(r.cash)p.cash+=r.cash;
        const msg=s.player.name+'と'+(school?'学校祭':'島めぐり')+'　'+(r.item||(r.card?'ピッタリカード':'')|| (r.cash?(r.cash>0?'＋':'')+r.cash+'万円':B.attrs[i]+'アップ'));
        mark(p,msg);if(r.item||r.card)(p.mail??=[]).push(msg)
      }
    }}
 }
 function visit(m,s,other){
   const name=other.player.name,job=B.jobs[other.job].name,chef=other.job===1;
   return {title:name+'からの招待状',bg:chef?'restaurant':'stage',guest:other,
    text:chef?name+'のお店の新メニュー発表会に招かれた。\n「最初のひと口は、ぜひ君に！」':job+'の'+name+'からイベントの招待状が届いた。\n終演後、楽屋で会えることに。色紙を持っていこう！',
    outcome:chef?{text:'ひと口食べると、思い出の味。感想を伝えたら、次の試食会の招待状までくれた。',card:'exact'}:{text:'「いつかもっと有名になるから、大事にしてね！」\n書きたてのサインをそっとかばんにしまった。',headline:name+'のサインを入手！',signing:true},
    resolve:r=>{if(!chef)signature(m,s,other)}
   }
 }
 function opportunity(s){
   const senior=s.age<65&&s.rank>=2&&s.job!=null;
   if(senior&&!s.recent['後輩の初舞台']&&rand(3)===0){
     return {title:'後輩の初舞台',work:true,bg:'stage',text:B.jobs[s.job].titles[s.rank]+'になった私のところに、後輩が相談に来た。明日、初めて人前で仕事の話をするそうだ。',
       options:[
        {label:'話す順番を一緒に考える',action:'伝えたいことを一つずつ付箋に書き出した。',text:'最後に回していた話を最初に置くと、ぐっと伝わりやすくなった。私も次に試してみよう。',stat:0},
        {label:'会場でリハーサル',action:'本番と同じように、客席の奥まで声を届ける練習をした。',text:'二人で何度も声を出して練習した。気がついたら、私も息が長く続くようになっていた。',stat:1},
        {label:'観客役を引き受ける',action:'緊張している後輩に、うなずきながら耳を傾けた。',text:'「話しやすかったです！」と笑顔が戻った。聞く側にもできることがあるんだな。',stat:2}
       ]}
   }
   const cases=[
     ['古い映写機','島の上映会で映写機が止まった。予備の機械が届くまで、少し時間がかかりそうだ。','説明書で原因を探す','図と実物を見比べ、フィルムの通し方を直した。スクリーンに光が戻った！','stage'],
     ['風の強い朝','浜辺の清掃の日。流木が道をふさいでいて、台車が通れない。','流木を運ぶ','仲間と息を合わせて大きな流木を運んだ。台車がすいすい進み始めた！','beach'],
     ['開演まであと少し','音楽祭の開演が遅れている。小さな子たちが退屈そうに足を揺らしている。','即興の手遊びを披露','一緒に手をたたいてくれる子がどんどん増えた。盛り上がったところで本番が始まった！','stage']
   ];
   const eligible=cases.map((_,i)=>i).filter(i=>B.grade(s.stats[i])>=3&&s.recent[cases[i][0]]==null);
   if(!eligible.length)return;
   const i=pick(eligible),[title,text,label,out,bg]=cases[i];
   return {bg,title,text,options:[
     {label:'スタッフに手を貸す',action:'何かできることがないか、スタッフに聞いてみた。',text:'みんなに声をかけて、落ち着いて待てるように案内した。帰り際にお礼をもらった。',cash:100},
     {label:'次に来る人に知らせる',action:'入口に立って、状況を伝えることにした。',text:'「知らせてくれてありがとう！」その一言で、私まで明るい気持ちになった。お守りを一つもらった。',card:'shield'},
     {label:B.attrs[i]+'B以上　'+label,action:'得意なことを生かしてみよう。スタッフに声をかけた。',text:out+' お礼に島の記念品を受け取った。',item:pick(Object.keys(S.items))}
   ]}
 }
 function familyGift(s){
   const pal=S.contact(s,s.spouse);
   const rows=[
     ['思い出の箱','home','家族で棚を整理していたら、奥から見覚えのない木箱が出てきた。いっせいにふたを開けてみると……','古い写真と一緒に「%」が入っていた。家族の写真をもう一枚撮って、箱にしまった。'],
     ['海辺の宝探し','beach','家族で浜辺の宝探し大会に参加した。地図の印は、あの大きな岩のそばだ！','みんなで砂を掘ると、箱の中に「%」を発見！　今日の記念に持って帰ろう。'],
     ['家族の足並み','park','公園のスタンプラリーに家族で参加。地図を読む係とスタンプを押す係に分かれて出発！','最後のスタンプがぴったり重なった！　完走賞にピッタリカードをもらった。','exact'],
     ['旅のお守り','port','久しぶりに家族で船に乗った。甲板で潮風に吹かれながら、これまでの旅を振り返った。','「これからもみんなで旅ができるように」。帰りの船で、家族からお守りを受け取った。','shield']
   ];
   const fresh=rows.filter(([t])=>s.turn-(s.recent[t]??-50)>8);
   const available=fresh.length?fresh:rows;
   const wantItem=Math.random()<(s.mode==='quick'?.32:.20);
   const match=available.filter(row=>!row[4]===wantItem);
   const pool=match.length?match:rows.filter(row=>!row[4]===wantItem);
   const [title,bg,text,after,card]=pick(pool),item=card?null:pick(Object.keys(S.items));
   return {title,bg,pal,text,child:s.children.length?pick(s.children):null,family:true,outcome:{text:after.replace('%',item),item,card}}
 }
 function giftValue(birth,n){return n*(birth?50:100)}
 function congratulate(m,s,birth,n){
   const amount=giftValue(birth,n),who=birth?s.children.at(-1).name+'の誕生':'結婚',others=m.players.filter(p=>p!==s);
   for(const p of others){
     p.cash-=amount;
     const note=s.player.name+'さんへ'+(birth?'出産':'結婚')+'祝い　−'+amount+'万円';
     mark(p,note)
   }
   const total=others.length*amount;s.cash+=total;
   if(total)mark(s,who+'のお祝い　＋'+total+'万円');
   return {others,amount,total}
 }
 // A separate, optional review can only improve a job. Regular payday
 // reviews still use the normal ten sectors and can lower a rank.
 const specialPay=1800,reviewPay=300,reviewWins=6;
 function raiseOffer(s){
   const j=B.jobs[s.job];
   const nextAge=s.age+(s.mode==='quick'?1:.5);
   if(!j||s.job===6||s.rank>=3||nextAge>=65||s.age<18||s.student||s.pays>=B.paydays.length-s.skip)return null;
   const title=j.titles[s.rank+1],pay=(j.variable?'出目 × ':'')+j.rates[s.rank+1].toLocaleString('ja-JP')+'万円';
   const promoted=j.name+'・'+title;
   return {title:'仕事ぶりが認められた！',work:true,exam:true,bg:j.retire?'stage':'office',
     text:'仕事の実績が表彰された！　副賞は、賞金か特別な昇格試験のどちらかを選べるそうだ。\n合格すれば'+title+'に昇格。新しい給与は'+pay+'になる。',
     question:'特別試験は降格なし。役職維持なら'+reviewPay+'万円',
     options:[
       {label:'賞金 '+specialPay.toLocaleString('ja-JP')+'万円を受け取る',cash:specialPay,action:'今回は賞金を選んだ。表彰状と一緒に、大きな目録を受け取った。',text:'賞金が振り込まれた！　今の役職もそのまま。次の給料日の昇格を目指そう。'},
       {label:'特別昇格試験を受ける　合格率 '+reviewWins*10+'％',challenge:true,action:'賞金は辞退して、特別試験を受けることにした。審査員が評価表を手に、こちらを向いた。',text:'審査の結果が届いた。'}
     ],
     resolve(r,n){
       if(!r.challenge)return;
       if((n??roll())<=reviewWins){
         s.rank++;r.promoted=true;r.headline='昇格！　'+promoted;
         r.text='「新しい役職を任せます！」　やった、試験に合格した！\n今度から給料は'+pay+'。'+(s.rank===3?'ついに最高役職だ！':'新しい仕事もがんばろう。');
         mark(s,'特別昇格　'+promoted)
       }else{
         r.cash=reviewPay;r.text='今回は昇格を見送られた。今の役職と給料はそのままで、奨励金を受け取った。'
       }
     }
   }
 }
 function special(m,s,t){
   if(t.k==='l'&&s.job!=null&&s.job!==6&&s.rank<3&&s.age<65&&Math.random()<.28)return raiseOffer(s);
   if(t.k==='g'){
     const lane=B.studyLane(s);
     if(lane==='study'&&Math.random()<.84)return S.lesson(s);
     if(lane==='meet'){
       const pal=S.newcomer(s);
       if(pal)return S.introduction(s,pal,true)
     }
   }
   if(t.k==='h'&&!canLove(s)&&s.spouse!=null)return familyGift(s);
   if(t.k==='r'||t.k==='x'){
     s.accidents++;
     if(s.house&&Math.random()<(t.k==='x'?.23:.08))return accident(s,t.k==='x');
     return
   }
   if(t.k!=='g'||s.age<6)return;
   if(s.children.length&&Math.random()<.47){const e=outing(s);if(e)return e}
   if(s.age>=18&&!s.student&&Math.random()<.1){const e=opportunity(s);if(e)return e}
   const peers=m.players.filter(p=>p!==s&&!p.finished);
   const cast=peers.filter(p=>p.age<65&&[1,7,9,12].includes(p.job)&&!s.autographs.some(a=>a.id===p.id&&a.run===p.career.length));
   if(cast.length&&s.age>=18&&Math.random()<.12)return visit(m,s,pick(cast));
   if(peers.length&&Math.random()<.15&&s.turn-(s.lastGroup??-20)>10){s.lastGroup=s.turn;return group(m,s,peers)}
 }
 function turnEnd(m,s){
   if(!s.finished)B.tick(s);
   if(m.players.every(p=>p.finished)){m.stage='results';m.draw=shuffle([...awards.keys()]).slice(0,4);return}
   m.cursor++;
   if(m.cursor===m.players.length){m.cursor=0;m.round++;m.announced=false}
 }
 function waitPay(s,n){
   if(!s.finished)throw Error('ゴール前');
   const v=n*100;s.cash+=v;s.history.push('灯台からの便り　＋'+v+'万円');return v
 }
 const count=p=>p.items.length+p.autographs.length;
 const awards=[
  ['長生きで賞','ゴールしたときの年齢',p=>p.age],
  ['コレクターで賞','集めたお宝の枚数',count],
  ['子だくさんで賞','子どもの人数',p=>p.children.length],
  ['天才で賞','知力の高さ',p=>p.stats[0]],
  ['超人で賞','体力の高さ',p=>p.stats[1]],
  ['モテモテで賞','魅力の高さ',p=>p.stats[2]],
  ['スピード婚で賞','いちばん早く結婚した年齢',p=>p.wedAge==null?0:-p.wedAge+1000],
  ['不運で賞','トラブルと超トラブルに止まった回数',p=>p.accidents]
 ];
 function final(m){
   const rows=m.players.map(p=>{
     const items=appraisal(m,p),value=items.reduce((n,x)=>n+x.value,0),home=homes[p.house].value;
     return {p,items,value,home,prizes:[],award:0,total:p.cash+home+value}
   });
   // Keep fractions exact in 1/60 of a 万円 until display, including 3-way and 6-way ties.
   const honors=m.draw.map(id=>{
     const [name,why,test]=awards[id],best=Math.max(...m.players.map(test));
     const winners=rows.filter(r=>test(r.p)===best);
     const share=600000/winners.length;
     for(const r of winners){r.prizes.push(name);r.award+=share}
     return {name,why,winners:winners.map(r=>r.p.id),share:share/60,none:best===0}
   });
   for(const r of rows){r.total=(r.total*60+r.award)/60;r.award/=60}
   const rank=[...rows].sort((a,b)=>b.total-a.total);
   rank.forEach(r=>r.place=rank.findIndex(other=>other.total===r.total)+1);
   return {rows,honors,rank}
 }
 function bestJob(s){
   const list=B.jobs.slice(0,13).filter(j=>j.id!==s.job&&j.id!==6&&B.chance(s,j)>0);
   const score=j=>{
     const [a,b,c,d]=j.rates,interest=j.variable?(s.style==='冒険'?1.27:s.style==='堅実'?.75:1):1;
     const income=(a*.45+b*.28+c*.17+d*.10)*(j.variable?5.5:1);
     const p=B.chance(s,j)/10;
     return interest*income*p**(s.style==='仕事重視'?.66:.9)*(.86+.28*Math.random())
   };
   const best=list.map(j=>[j,score(j)]).sort((a,b)=>b[1]-a[1])[0]?.[0]||B.jobs[6];
   return best
 }
 function autoJob(s,change=false){
   const best=bestJob(s);
   const success=B.apply(s,best.id,roll(),change);
   const msg=success?best.name+'に'+(change?'転職':'就職'):best.name+'は不合格。'+(change?'今の仕事を継続':'フリーターに');
   mark(s,msg);return msg
 }
 function eventChoice(s,e){
     const valid=e.options.map((o,i)=>[o,i]).filter(([o])=>!(o.cost>0&&o.cost>s.cash||o.love&&o.cash<0&&s.cash+o.cash<0));
     let [o,i]=pick(valid);
     if(e.exam){
       const left=Math.max(0,Math.min(30-s.skip-s.pays,(65-s.age)/(s.mode==='quick'?5:2.5)));
       const job=B.jobs[s.job],raise=(job.rates[s.rank+1]-job.rates[s.rank])*(job.variable?5.5:1);
       const now=s.cash<0||s.style==='堅実'&&s.cash<specialPay||left*raise*reviewWins/10+reviewPay*(1-reviewWins/10)<specialPay;
       return e.options[now?0:1].label
     }
     if(e.qid!=null&&rand(10)<4)[o,i]=valid.find(([o])=>o.right);
     else if(valid.some(([o])=>o.shield)&&(!s.house||e.title==='大きな地震'||s.shield>1||rand(4)===0))[o,i]=valid.find(([o])=>o.shield);
     else if(valid.some(([o])=>o.cost)&&(s.style!=='堅実'||s.cash>=500))[o,i]=valid.find(([o])=>o.cost);
     else if(valid.some(([o])=>o.love&&o.cash<0))[o,i]=valid.find(([o])=>o.cash<0);
     else if(valid.some(([o])=>o.stat!=null)){
       const goal=s.style==='恋愛重視'?2:s.style==='仕事重視'?s.job!=null&&s.job!==6?B.jobs[s.job].skill:1:s.style==='堅実'?0:-1;
       if(goal!==-1&&B.grade(s.stats[goal])<5&&rand(10)<8)[o,i]=valid.find(([o])=>o.stat===goal)||[o,i]
     }
     return o.label
 }
 function autoEvent(s,run){
   const e=run.event;
   if(run.phase==='intro'){
     run.advance();
     const plan=eventChoice(s,e);
     if(!run.advance(e.options.findIndex(o=>o.label===plan)))throw Error('CPUの選択')
   }
   run.advance();return run.picked
 }
 // Shared by the visible game and the simulation. No CPU receives extra money or better odds.
 function homePlan(s){
   if(!s.deed||s.used||s.bought||s.age<20)return 0;
   const buffer=s.style==='堅実'?600:0;
   const h=homes.filter(h=>h.price+h.cost+buffer<=s.cash).at(-1);
   if(!h?.price)return 0;
   if(h.limit>=3||s.children.length||s.age>=34)return h.limit-1;
   return 0
 }
 function takeRoad(s,road){
   if(road==='恋愛通り'){
     if(s.age<15)return s.style==='恋愛重視'||s.style==='バランス'&&rand(3)===0;
     if((s.age<18||s.student)&&['仕事重視','堅実'].includes(s.style))return false;
     if(!canLove(s))return s.style==='恋愛重視'||rand(5)===0;
     return s.style==='恋愛重視'||rand(5)>0
   }
   if(road==='近道')return rand(2)===0;
   if(road==='波乱の道')return s.style==='冒険'||(s.style==='堅実'?!!s.shield:rand(3)===0);
   return false
 }
 function wantsCollege(s){return ['仕事重視','堅実'].includes(s.style)||rand(10)<6}
 function partnerPlan(s){
   const score=id=>s.contacts[id]+(s.style==='仕事重視'?28:s.style==='堅実'?15:0)*Math.floor(id/4);
   return Object.keys(s.contacts).map(Number).sort((a,b)=>score(b)-score(a))[0]
 }
 function readyToPropose(s,rate){
   const threshold=({'堅実':76,'恋愛重視':51,'仕事重視':68,'冒険':45,'バランス':65})[s.style]??68;
   return s.age>=18&&rate>=threshold*(s.age>=35?.75:1)
 }
 function autoLove(m,s,card){
   if(card){s.loveCard--;s.used=true}
   if(s.spouse!=null){
     const child=together(s,s.cash>=600?2:s.cash>=100?1:0);
     if(child&&m.players.length>1)congratulate(m,s,true,roll());
     if(!card)s.history.push('夫婦デート');
     return child?child.name+'が誕生！':'夫婦デート'
   }
   const id=partnerPlan(s);
   if(id!=null&&readyToPropose(s,s.contacts[id])){
     const success=propose(m,s,id,rand(100)+1);
     if(success&&m.players.length>1)congratulate(m,s,false,roll());
     const text=success?S.contact(s,id).name+'と結婚！':'プロポーズは、また今度　ピッタリカード入手';
     if(!card)s.history.push(text);return text
   }
   const e=id==null?S.introduction(s,S.newcomer(s)):S.date(s,S.contact(s,id));e.cardVisit=card;
   autoEvent(s,S.begin(s,{k:'h'},e));return e.title
 }
 function auto(m){
   const s=current(m),before=s.cash,from=s.pos;
   if(s.finished){const n=roll();return {from,n,k:'f',text:'灯台からの便り　＋'+waitPay(s,n)+'万円',important:false}}
   const lines=prepare(m,s);let important=!!lines.length;
   if(!s.prepared){
     if(s.age===12||s.age===15){s.club=rand(7);mark(s,B.clubs[s.club]);lines.push(B.clubs[s.club])}
     if(s.age===18){
       if(wantsCollege(s)&&B.enroll(s,roll())){mark(s,'大学に入学');lines.push('大学入学')}
       else lines.push(autoJob(s))
     }
     if(s.age===22&&s.degree&&s.job==null)lines.push(autoJob(s));
     s.prepared=true
   }
   if(!s.used){
     if(s.job===6&&s.age<65&&s.change)lines.push(autoJob(s,true));
     else if(homePlan(s)){
       const id=homePlan(s);
       if(buy(s,id,s.style!=='冒険'))lines.push(homes[id].name+'を購入')
     }else if(s.loveCard&&canLove(s))lines.push(autoLove(m,s,true))
   }
   const n=roll(),picks=B.options(s.pos);
   let path;
   const action=cpuMove(s);
   if(action){
     const {key,index}=action;s[key]--;s.used=true;
     if(key==='exact')path=picks[index];
     else if(key==='express')path=B.paydayPath(s.pos);
     else{const e=key==='trek'?S.mapGift(s):{...S.lesson(s),cardVisit:true};autoEvent(s,S.begin(s,{k:'g'},e))}
     lines.push(catalog[key][0])
   }
   const road=B.cells[B.track(s.pos,n).at(-1)??s.pos].roads?.[1];
   path??=B.track(s.pos,n,Number(takeRoad(s,road)));s.pos=path.at(-1);
   const k=B.effective(s,B.cells[s.pos].k);
   if(k==='p'){
     const r=pay(s,roll());let msg=s.age>=65?'年金':s.job==null?'お小遣い':'給料日';
     if(r.trial){const spin=roll(),block=s.mentor&&['解雇','降格'].includes(B.prize(s,spin));if(block)s.mentor--;const result=block?'維持':B.promote(s,spin);msg+='・'+result;if(result!=='維持')mark(s,result+'　'+B.position(s))}
     lines.push(msg);s.history.push(msg+'　＋'+r.cash+'万円');if(shopDue(s)){const key=cpuBuy(s);if(key)purchase(s,key)}
   }else if(k==='f'){lines.push('灯台に到着！');s.history.push('ゴール');mark(s,'ゴール')}
   else if(k==='h'&&canLove(s))lines.push(autoLove(m,s,false));
   else{
     const run=S.begin(s,{k},special(m,s,{k})),r=autoEvent(s,run);
     lines.push(run.event.title+(r.item?'　'+r.item:r.signing?'　サインを入手':r.right!=null?'　'+r.headline:r.shield?'　お守り使用':r.love?'　デート':r.stat!=null?'　'+B.attrs[r.stat]+'アップ':''))
   }
   important=important||k==='f'||lines.some(t=>/誕生|結婚|購入|昇格|解雇|就職|地震/.test(t));
   return {from,n:path.length,k,text:lines.join(' ／ '),diff:s.cash-before,important}
 }
 return {homePlan,takeRoad,wantsCollege,partnerPlan,readyToPropose,raiseOffer,reviewWins,reviewPay,specialPay,catalog,shopDue,offers,purchase,cpuBuy,cpuMove,bestJob,eventChoice,create,rollOrder,current,prepare,colors,styles,homes,congratulate,giftValue,familyGift,canLove,refresh,buy,damage,propose,together,trips,growFamily,familyPay,pay,accident,outing,group,visit,special,signature,opportunity,appraisal,count,awards,turnEnd,waitPay,final,auto,roll,rand,mark}
}
if(typeof module!=='undefined')module.exports=makeTour;
