'use strict';
// All amounts are 万円. Pay tables are per stop, NOT annual rates.
const Rules=(()=>{
  const modes={
    short:{name:'短時間',stride:4,minutes:[15,30],turns:32},
    normal:{name:'通常',stride:2,minutes:[45,60],turns:52},
    long:{name:'長時間',stride:1,minutes:[90,120],turns:89}
  };
  const chapters=[
    [6,'小学校入学','桜の下で、はじめての友だちに出会う。','school','book'],
    [12,'中学校入学','放課後、夢中になれるものを探そう。','school','baton'],
    [15,'高校入学','仲間といよいよ最後の大会へ。','school','mic'],
    [18,'それぞれの進路へ','旅立ちの日。学びを深める？　働き始める？','school','letter'],
    [20,'大人への第一歩','新しい街で、学ぶ人も働く人も。','city','tower'],
    [35,'人生の折り返し','積み重ねた経験が、次の扉を開く。','city','camera'],
    [65,'第二の人生へ','おつかれさま。ここからは自由な毎日！','sea','boat'],
    [0,'人生の最終決算','歩んできた道を振り返り、4つの特別賞を発表！','sunset','camera']
  ];
  const tips={
    basic:['手番のはじめ','カードは移動前に1枚まで。使ってもルーレットで進めます。最後は総資産で勝負！'],
    friend:['友人との出会い','出会った人と好感度は「交友」から確認できます。再会すると仲が深まります。'],
    club:['部活と能力','知力は進学、体力はスポーツ、魅力は交友に役立ちます。得意分野を伸ばそう。'],
    exam:['卒業後の選択','進学すると22歳まで勉強。高卒なら18歳から給料がもらえます。'],
    work:['働きはじめたら','家と車の購入券を各1枚配布。移動前の「カードを見る」から使えます。'],
    love:['交友関係カード','20歳以上で就職済みなら友人を誘えます。交友関係カードは毎手番使えます。'],
    pension:['引退後の収入','65歳からは給料に代わって年金が入ります。就職した子どもの収入も続きます。']
  };
  const cards={
    house:['住宅購入券','home','家を1軒購入。住居費を節約','就職後〜64歳・一生に1回','#168b72',10],
    car:['自動車購入券','flag','車を1台購入。移動中の姿も変化','就職後〜64歳・一生に1回','#2674cf',17],
    career:['転職カード','case','仕事を選んで再挑戦。失敗しても今の仕事を継続','就職後〜64歳','#6356ce',8],
    social:['交友関係カード','heart','友人を誘う・告白・プロポーズ・家族の時間','20歳以上の社会人・毎手番使える','#df497f',12],
    growth:['能力成長カード','leaf','選んだ能力を＋3','いつでも','#309952',31],
    bonus:['臨時収入カード','coin','所持金＋300万円','いつでも','#c07609',6]
  };
  const outings=[['カフェ',1,5,'shop','bread'],['映画館',3,10,'show','camera'],['遊園地',5,15,'park','balloon'],['島めぐり',15,25,'sea','boat']];
  const jobs=[];
  function add(id,name,stat,base,fixed,pay,work,trait,hit=0){
    jobs[id]={id,name,stat,base,fixed,pay,work,trait,hit};
  }
  add(0,'会社員',0,6,true,[2400,3250,4100,5050],'チームで商品を企画','昇進するたび固定給が大きく増える');
  add(3,'公務員',0,4,true,[3000,3300,3600,3900],'市役所で暮らしを支える','退職金に勤続1年ごと＋100万円');
  add(19,'医師',0,1,true,[3950,4150,4350,4550],'島の病院で患者を診る','難関。最初から高い固定給');
  add(12,'料理人',1,5,false,[510,610,695,800],'地元の食材で料理を作る','体力Bで最初の昇進が3年早い');
  add(9,'漫画家',0,4,false,[480,545,600,675],'物語を描いて連載','給料の出目10で映画化 ＋4,000万円',4000);
  add(14,'サッカー選手',1,3,false,[1010,1110,1200,1310],'プロの試合で活躍','35歳からコーチ。固定給2,650万円');
  add(25,'YouTuber',2,10,false,[335,395,460,520],'島で動画を撮影・配信','給料の出目10で大ヒット ＋7,800万円',7800);
  add(24,'フリーター',1,10,false,[310,380,460,540],'街の店で働き経験を積む','転職成功率＋20ポイント。収入日に転職カードを補充');
  add(26,'サッカーコーチ',1,10,true,[2650,3050,3400,3800],'選手を育てる','固定給で指導を続ける');
  const openings=[0,3,12,9,14,19,25,24];
  const tuition=480, bonus=300, prize=10000, gifts={wedding:10,birth:5};
  const family={education:120,wages:[190,210,240],dreams:['絵本作家','音楽家','料理人']};
  const promotionYears=[8,18,30];
  function estimate(mode,n,adult){
    const mult=n/4*(adult?.8:1);
    return modes[mode].minutes.map(x=>Math.max(1,Math.round(x*mult))).join('〜')+'分';
  }
  return {modes,chapters,tips,cards,outings,jobs,openings,tuition,bonus,prize,gifts,family,promotionYears,estimate};
})();
if(typeof module!=='undefined')module.exports=Rules;
