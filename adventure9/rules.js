'use strict';
const Bay=(()=>{
 const cells=[],paydays=[],forks=[],kind={g:'イベント',l:'ラッキー',r:'トラブル',x:'超トラブル',h:'恋愛',p:'給料日',s:'スタート',f:'ゴール'};
 const areas=['潮風の街','桜坂学園','青葉の湖','みなと中央区','星降り高原','夕映え湖畔'];
 // A payday ends every district. Reserve landmarks before filling the
 // ordinary spaces so the route is identical across players and saves.
 function arrange(ids,road,n){
   const lanes={
     '恋愛通り':['hhghrhhlhg','hghhlhghhr','hrhhghlhhg'],
     '近道':['grgglgggrg','grgggrgglg'],
     '波乱の道':['lrlgxllrgr','rlgllrxglr','lgxrlgrllr']
   };
   if(lanes[road]){
     const cycle=lanes[road][n%lanes[road].length];
     ids.forEach((id,i)=>cells[id].k=cycle[i%cycle.length]);
     return
   }
   // Each small group ends with a landmark. Vary both spacing and sequence.
   const rhythm=[[3,4,3,2,4,3,3,3,3],[4,2,3,4,2,3,4,3,3],[3,3,4,3,2,3,3,4,3],[2,4,3,4,3,3,2,4,3]];
   const school=['lrrlrrlr','rlrrlrrl','rlrrlrrl','lrrlrrlr','rlrrlrrl'];
   const regular=['rhlrxlhr','lrhrrlhx','rlrhxlrh','rhxlrrhl','lrhrlrxh','rlxhrlhr'];
   const scenic=['rlrxhlrl','lrhxlrrl','lrxrlhrl'];
   const seq=n<5?school[n]:n>=24?scenic[n%3]:regular[n%6];
   let j=-1;
   for(const [i,step] of rhythm[n%4].entries()){
     j+=step;
     if(j>=ids.length||!seq[i])break;
     cells[ids[j]].k=seq[i]
   }
   // Every main street has two or three stars even on the shortest turns.
   const stars=ids.filter(id=>cells[id].k==='l').length;
   if(stars<2)cells[ids.at(-2)].k='l'
 }
 function add(x,z,k,region,from,side=''){
   const id=cells.length;cells.push({id,x,z,k,region,next:[],side});if(from!=null)cells[from].next.push(id);return id
 }
 let at=add(0,9,'s',0),dx=0,dz=-1;
 // Thirty connected neighbourhoods. Both paths in a fork have the same final payday.
 for(let n=0;n<30;n++){
   const row=Math.floor(n/5),origin=cells[at];
   // Follow a continuous spiral. u is forward and v is the local right direction.
   const point=(u,v)=>[origin.x+dx*u-dz*(v-9),origin.z+dz*u+dx*(v-9)];
   const corner=[5,10,15,19,23,26,29].includes(n);
   function trace(points,side='',join=null){
     for(let [u,v] of points){
       const [x,z]=point(u,v);
       while(cells[at].x!==x||cells[at].z!==z){
         const a=cells[at],dx=Math.sign(x-a.x),dz=Math.sign(z-a.z);
         if(dx&&dz)throw Error('Diagonal road');
         if(a.x+dx===x&&a.z+dz===z&&join!==null&&x===cells[join].x&&z===cells[join].z){a.next.push(join);at=join}
         else at=add(a.x+dx,a.z+dz,'g',row,at,side)
       }
     }
   }
   // Local u follows the road; v moves sideways. Junctions always have a straight exit.
   const side=({2:'近道',4:'恋愛通り',6:'恋愛通り',7:'恋愛通り',8:'恋愛通り',11:'恋愛通り',12:'近道',13:'恋愛通り',16:'恋愛通り',17:'波乱の道',18:'恋愛通り',21:'恋愛通り',22:'波乱の道',20:'恋愛通り',24:'波乱の道',25:'恋愛通り',27:'波乱の道',28:'波乱の道'})[n];
   const d=(n+row+Math.floor(n/3))%2?1:-1;
   const path=arr=>arr.map(([u,v])=>[u,9+d*v]);
   if(corner){
     if(n>=19)trace(n%2?[[3,9],[3,5],[6,5],[6,12],[9,12],[9,18]]:
       [[4,9],[4,5],[9,5],[9,18]]);
     else trace(n%2?[[3,9],[3,7],[5,7],[5,11],[7,11],[7,14],[9,14],[9,18]]:
       [[5,9],[5,7],[9,7],[9,18]]);
     [dx,dz]=[-dz,dx]
   }else if(side){
     const f=3+n%2;
     trace([[f,9]]);
     const split=at;forks.push(at);cells[split].roads=['本線',side];cells[split].turn=d;
     const shortcut=side==='近道',h=shortcut?5:n%3?4:3;
     const main=n%2?[[f+2,0],[f+2,-2],[f+6,-2],[f+6,-h],[15,-h],[15,0],[18,0]]:
                  [[f+2,0],[f+2,-h],[10,-h],[10,-h+2],[15,-h+2],[15,0],[18,0]];
     trace(path(main),'本線');
     const join=at;at=split;
     if(side==='恋愛通り')for(let id=split+1;id<join;id++)cells[id].study=true;
     const raw=shortcut?[[f,2],[9,2],[9,3],[18,3],[18,0]]:n%2?
           [[f,2],[f+4,2],[f+4,4],[14,4],[14,2],[18,2],[18,0]]:
           [[f,2],[f+3,2],[f+3,4],[14,4],[14,2],[18,2],[18,0]];
     trace(path(raw),side,join);
     arrange(Array.from({length:cells.length-join-1},(_,i)=>join+i+1),side,n)
   }else{
     const bends=[
       [[3,0],[3,2],[6,2],[6,-2],[13,-2],[13,0],[18,0]],
       [[4,0],[4,3],[8,3],[8,1],[13,1],[13,-2],[16,-2],[16,0],[18,0]],
       [[4,0],[4,-2],[8,-2],[8,-4],[12,-4],[12,0],[18,0]],
       [[3,0],[3,2],[7,2],[7,0],[12,0],[12,-2],[15,-2],[15,0],[18,0]]
     ];trace(path(n===9||n===14?[[5,0],[5,2],[12,2],[12,0],[18,0]]:bends[n%4]))
   }
   cells[at].k='p';cells[at].side='';paydays.push(at)
 }
 for(let i=1;i<=4;i++)at=add(cells[at].x+dx,cells[at].z+dz,i===4?'f':'g',5,at);
 const end=at;
 paydays.forEach((_,n)=>arrange(track(n?paydays[n-1]:0,80,0).slice(0,-1),'本線',n));
 cells[end-2].k='l';
 function track(id,n,route){
   const path=[];
   while(n-->0&&cells[id].next.length){
     const next=cells[id].next;
     if(next.length>1&&route==null)break;
     id=next[next.length===1?0:route];path.push(id);
     if(cells[id].k==='p'||id===end)break
   }
   return path
 }
 function options(id){
   const paths=new Map();
   for(let n=1;n<=10;n++)for(let side of [0,1]){
     const p=track(id,n,side);if(p.length&&!paths.has(p.at(-1)))paths.set(p.at(-1),p)
   }
   return [...paths.values()]
 }
 function stepOption(id,i,d){let n=options(id).length;return n?(i+d+n)%n:0}
 const bounds=[0,3,8,18,33,55],grade=x=>bounds.findLastIndex(v=>v<=x);
 const attrs=['知力','体力','魅力'],clubs=['科学部','クイズ研究部','サッカー部','バスケ部','軽音楽部','演劇部','帰宅部'];
 const modes={full:['フル',0,0],short:['ショート',18,7],quick:['クイック',18,19]};
 const types=[['勉強家',18,4,10],['スポーツマン',10,18,4],['人気者',4,10,18],['バランス型',10,10,10]];
 function initial(mode='full',type=3){
   const [,age,skip]=modes[mode];
   return {mode,pos:skip?paydays[skip-1]:0,turn:0,age,skip,cash:age?500:10,stats:age?types[type].slice(1):[0,0,0],pays:0,shield:1,exact:1,lesson:0,express:0,trek:0,mentor:0,change:0,loveCard:0,items:[],history:[],milestones:[],club:-1,student:false,degree:false,job:null,rank:0,tenure:0,prepared:false,used:false,contacts:{},spouse:null,bond:0,children:[],house:0,insured:false,deed:0,bought:false,blocked:[],autographs:[],career:[],accidents:0,friend:0,recent:{},finished:false}
 }
 function tick(s){
   s.turn++;s.prepared=false;s.used=false;
   if(s.pos===end){s.finished=true;return}
   s.age+=(s.mode==='quick'?2:1)*(s.age<65?.5:1)
 }
 function studyLane(s,id=s.pos){
   if(s.age<6||!(s.age<18||s.student))return '';
   const t=cells[id];
   if(t?.study&&t.k==='g')return 'study';
   if(t?.side==='恋愛通り'&&t.k==='h'&&s.age<15)return 'meet';
   return ''
 }
 function effective(s,k){
   if(k==='h'&&s.age<15)return 'g';
   if(k==='x'&&s.age<6)return 'r';
   return k
 }
 const period=s=>s.age<1?'赤ちゃん':s.age<6?'幼児':s.age<12?'小学生':s.age<15?'中学生':s.age<18?'高校生':s.student?'大学生':s.age>=65?'年金生活':'社会人';
 const jobs=[
 // name, skill, difficulty, salary, titles, variable, graduate, transition
 ['会社員',0,1,[1000,1750,3000,4700],'平社員 課長 部長 社長'],
 ['料理人',1,1,[900,1750,3200,5500],'見習い 副料理長 料理長 オーナー'],
 ['公務員',0,2,[2200,3000,3900,5200],'主事 主任 課長 局長',0,1],
 ['アナウンサー',2,3,[2900,4000,5600,7900],'新人 レポーター キャスター 看板司会者',0,1],
 ['医師',0,3,[3400,4800,6900,9500],'研修医 医員 医長 院長',0,1],
 ['宇宙飛行士',1,3,[3800,5300,7500,10500],'候補生 搭乗員 操縦士 船長',0,1],
 ['フリーター',-1,0,[80],'フリーター',1],
 ['YouTuber',2,1,[200,400,800,1500],'新人 話題の配信者 人気配信者 大スター',1],
 ['漫画家',0,2,[310,550,950,1600],'新人 連載作家 人気作家 巨匠',1],
 ['俳優',2,2,[360,650,1050,1700],'新人 助演 主演 大スター',1],
 ['格闘技選手',1,2,[520,850,1400,2100],'新人 ランカー 国内王者 世界王者',1,0,[45,15]],
 ['サッカー選手',1,3,[750,1150,1800,2700],'新人 レギュラー 代表選手 世界のエース',1,0,[40,14]],
 ['アイドル',2,3,[850,1350,2100,3200],'新人 人気メンバー センター 国民的スター',1,0,[35,13]],
 ['タレント',2,0,[800,1500,2500,4000],'ひな壇 準レギュラー 司会者 大御所'],
 ['コーチ',1,0,[1000,1800,3000,4500],'アシスタント ヘッドコーチ 監督 総監督'],
 ['ジム経営者',1,0,[1200,2000,3000,4000],'店主 支店長 統括部長 会長']
 ].map(([name,skill,stars,rates,titles,variable,degree,retire],id)=>({id,name,skill,stars,rates,titles:titles.split(' '),variable,degree,retire}));
 const odds=[[10,10,10,10,10,10],[4,6,8,10,10,10],[2,3,5,7,9,10],[0,1,2,4,6,8]];
 function chance(s,j){
   if(j.id>=13||s.age<18||s.age>=65||s.student||(j.degree&&!s.degree)||(j.retire&&s.age>=j.retire[0]))return 0;
   return j.id===6?10:odds[j.stars][grade(s.stats[j.skill])]
 }
 function enroll(s,n){s.student=n<=entryOdds(s);return s.student}
 const entryOdds=s=>[5,7,8,9,10,10][grade(s.stats[0])];
 function apply(s,id,n,change=false){
   const j=jobs[id],limit=chance(s,j);if(!limit||change&&(!s.change||s.used||s.job===id))throw Error('応募条件');
   if(change){s.change--;s.used=true}
   const success=n<=limit;
   if(success||!change){archive(s);s.job=success?id:6;s.rank=0;s.tenure=0}
   return success
 }
 function archive(s){
   if(s.job!=null)s.career.push({id:s.job,rank:s.rank,end:s.age})
 }
 function transition(s){
   const j=jobs[s.job];
   if(j?.retire&&s.age>=j.retire[0]){archive(s);s.job=j.retire[1];return j.name}
 }
 const position=s=>s.age>=65?'年金生活':s.job==null?period(s):s.job===6?'フリーター':jobs[s.job].name+'・'+jobs[s.job].titles[s.rank];
 function rate(s){
   if(s.age>=65)return s.job===6?300:[500,800,1200,2000][s.rank];
   if(s.job==null)return s.age<6?1:s.age<12?2:s.age<15?4:s.age<18?7:15;
   return jobs[s.job].rates[s.rank]
 }
 const variable=s=>s.job==null||s.age>=65||!!jobs[s.job]?.variable;
 // Allowances and variable wages use a multiplier. Only pensions target a mean.
 function income(s,n){
   const base=rate(s);
   if(s.age>=65){
     const amount=Math.max(1,Math.round(base*Math.min(n,11-n)/5.5));
     return n<=5?amount:2*base-amount
   }
   return base*(variable(s)?n:1)
 }
 function paydayPath(pos){
   const path=track(pos,cells.length,0);
   return path.length&&cells[path.at(-1)].k==='p'?path:[]
 }
 function pay(s,n=1){
   s.pays++;
   const cash=income(s,n);s.cash+=cash;
   const employed=s.job!=null&&s.age<65;
   if(employed)s.tenure++;
   const card=employed&&s.job===6&&s.tenure%2===0;
   if(card)s.change++;
   return {cash,trial:employed&&s.rank<3&&s.job!==6,card}
 }
 function prize(s,n){
   const early=jobs[s.job]?.retire;
   return n<=(early?5:3)?'昇格':n>(early?7:9)?s.rank?'降格':'解雇':'維持'
 }
 function promote(s,n){
   if(s.rank===3||s.job==null||s.job===6||s.age>=65)throw Error('試験対象外');
   const result=prize(s,n);
   if(result==='昇格')s.rank++;
   if(result==='降格')s.rank--;
   if(result==='解雇'){archive(s);s.job=6;s.tenure=0}
   return result
 }
 function grow(s,i,effort=1){
   const delta=Math.round([1.12,.96,.67,.4,.25,0][grade(s.stats[i])]*effort*100)/100;
   const prev=s.stats[i];s.stats[i]=Math.min(55,Math.round((prev+delta)*100)/100);return s.stats[i]-prev
 }
 return {studyLane,paydayPath,cells,forks,paydays,areas,kind,end,track,options,stepOption,initial,attrs,clubs,bounds,grade,modes,types,tick,effective,period,jobs,chance,entryOdds,enroll,apply,transition,position,rate,income,variable,pay,prize,promote,grow}
})();
if(typeof module!=='undefined')module.exports=Bay;