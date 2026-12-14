'use strict';
const Art=(()=>{
  const D=LifeData,T=Math.PI*2;
  const grad=(c,y,h,...cols)=>{let g=c.createLinearGradient(0,y,0,y+h);cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g};
  function init(canvas,w,h){
    const c=canvas.getContext('2d');
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);c.clearRect(0,0,w,h);c.lineJoin='round';c.lineCap='round';return c;
  }
  function oval(c,x,y,w,h,col){c.beginPath();c.ellipse(x,y,w,h,0,0,T);c.fillStyle=col;c.fill()}
  function rect(c,x,y,w,h,col,r=0){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
  function poly(c,col,...ps){c.beginPath();for(let i=0;i<ps.length;i+=2)c.lineTo(ps[i],ps[i+1]);c.closePath();c.fillStyle=col;c.fill()}
  function badge(c,k,x,y,size,col,rotation=0){
    c.save();c.translate(x,y);c.rotate(rotation);c.scale(size/24,size/24);c.translate(-12,-12);
    c.fillStyle=col;c.fill(new Path2D(World.paths[k]),'evenodd');c.restore();
  }
  function type(c,text,x,y,size,col,edge,width=5){
    c.font='900 '+size+'px "Arial Black","Noto Sans JP",sans-serif';c.textAlign='center';c.textBaseline='middle';
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.strokeText(text,x,y)}
    c.fillStyle=col;c.fillText(text,x,y);
  }
  const sectors=['#f34865','#198ef0','#00b998','#ff933b','#9970eb','#ea418e','#08b8da','#77be38','#ff6543','#fdb617'];
  function wheel(canvas,rotation,value,time,target=0){
    const c=init(canvas,500,500);
    c.translate(250,255);
    const disc=(r,col,y=0)=>oval(c,0,y,r,r,col);
    disc(231,'#924725',9);disc(232,grad(c,-232,464,'#fff9d4','#f9ad2e','#df7515','#ffed78'));
    disc(223,'#ac551b');disc(217,'#ffd139');disc(198,'#fff7dd');
    c.save();c.rotate(rotation);
    for(let i=0;i<10;i++){
      c.save();c.rotate(i*T/10);
      c.beginPath();c.moveTo(0,0);c.arc(0,0,194,-Math.PI*.6,-Math.PI*.4);c.closePath();
      c.fillStyle=target&&i+1<target?'#537a9c':sectors[i];c.fill();
      c.strokeStyle='#fff4d8';c.lineWidth=4;c.stroke();
      if(target&&i+1>=target)badge(c,'star',0,-179,16,'#fff8b3');
      type(c,i+1,0,-135,i===9?48:58,'#fff','#14315a45',7);
      c.restore();
    }
    c.restore();
    for(let j=0;j<30;j++){
      const x=Math.sin(j*T/30)*209,y=Math.cos(j*T/30)*209,lit=(j+Math.floor(time/90))%3===0;
      oval(c,x,y,6.8,6.8,'#ce791e');oval(c,x,y-1,5.25,5.25,lit?'#fff':'#fff49e');
      if(lit)oval(c,x,y,10,10,'#fff9c04d');
    }
    disc(80,'#91411d88',5);disc(77,grad(c,-80,160,'#fff7b9','#eca632'));disc(66,'#fffcee');
    if(value)type(c,value,0,3,74,'#ee4152');
    else{badge(c,'star',0,-19,31,'#fdb122');type(c,'LIFE',0,15,30,'#193a62')}
    for(const [y,col] of [[6,'#8b3f24'],[0,'#fff4cb']])poly(c,col,-27,-244+y,27,-244+y,21,-213+y,0,-171+y,-21,-213+y);
    poly(c,'#f33e56',-20,-238,20,-238,15,-216,0,-184,-15,-216);
    oval(c,0,-222,7.6,7.6,'#fff8bb');
  }
  const hair=['#613d31','#384669','#783f2c','#5d4164','#4d3737','#965437','#31475a','#644434'];
  function person(c,id,x,y,s,t,act='idle',age=28,outfit){
    const col=outfit||D.colors[id],h=age>64?'#b1a69f':hair[id];
    c.save();c.translate(x,y);c.scale(s,s);
    const wave=Math.sin(t*6+id),happy=act==='cheer'||act==='dance';
    const lift=happy?Math.abs(wave)*12:Math.cos(t*3+id)*2;
    oval(c,0,0,46,8,'#30515c35');c.translate(0,-lift);
    for(const j of [-1,1]){
      const step=act==='run'?wave*j*9:0;
      rect(c,13*j-8,-35+step,16,31,'#254575',6);rect(c,13*j-11,-10+step,22,11,'#fcf3df',5);
      c.save();c.translate(25*j,-63);c.rotate(j*(happy?2.32+wave*.42:act==='run'?.8+j*wave*.8:act==='wave'&&j>0?2.2+.4*wave:.24));
      rect(c,-9,-4,18,29,col,8);oval(c,0,25,9,10,'#ffd2a4');c.restore();
    }
    rect(c,-29,-80,58,56,col,17);poly(c,'#fffdf2',-14,-75,14,-75,0,-56);
    if(act==='wed'){poly(c,'#fff7e5',-16,-60,16,-60,47,-12,-47,-12);badge(c,'heart',0,-53,18,'#ff6988')}
    else badge(c,'star',0,-41,15,'#ffdf69');
    c.save();c.translate(0,-108);c.rotate(Math.sin(t*3+id)*.055);
    if(id%3===2||act==='wed')rect(c,-50,-37,100,94,h,31);
    if(act==='wed'){oval(c,0,-51,30,17,'#fff9eb');badge(c,'heart',0,-56,23,'#ff8276')}
    for(const j of [-1,1])oval(c,j*45,5,10,12,'#ffba89');
    oval(c,0,-7,49,49,h);oval(c,0,3,45,43,'#ffd4a7');
    oval(c,-17,-32,30,15,h);oval(c,20,-33,26,17,h);
    if(id%3===1)oval(c,15,-47,13,17,h);
    for(const j of [-1,1]){
      oval(c,j*28,19,8,4,'#f79980');
      if(happy||t%3.5<.11){
        c.beginPath();c.arc(j*16,9,5,Math.PI,T);c.lineWidth=3.6;c.strokeStyle='#473334';c.stroke();
      }else{
        oval(c,j*16,6,4.6,7,'#3b3038');oval(c,j*16+1,3,1.65,2,'#fff');
      }
    }
    if(happy)oval(c,0,22,8,7,'#ad4756');
    else{c.beginPath();c.arc(0,16,6,.2,Math.PI-.2);c.strokeStyle='#913e3c';c.lineWidth=2.6;c.stroke()}
    if(age>=65)for(const j of [-1,1]){c.beginPath();c.arc(j*16,7,13,0,T);c.strokeStyle='#65534b';c.lineWidth=2;c.stroke()}
    c.restore();c.restore();
  }
  function avatar(canvas,id,age=22){const c=init(canvas,110,110);person(c,id,55,160,.965,1.1,'idle',age)}
  function confetti(c,w,h,t,count){
    for(let i=0;i<count;i++){
      const x=(i*137.25)%w+Math.sin(t*3+i)*17,y=(t*(62+i%6*12)+i*71)%(h+40)-20;
      c.save();c.translate(x,y);c.rotate(i+t*3);rect(c,-3,-6,6,12,['#ff545e','#ffd843','#68ecb6','#fff','#8580ff'][i%5],1);c.restore();
    }
  }
  function storyProp(c,i,t){
    const wave=Math.sin(t*2),bob=Math.sin(t*4);
    c.save();c.translate(451+wave*22,149+bob*12);c.rotate(wave*.09);
    if([5,9,21].includes(i)){
      const pet=i===21?'#285383':'#ee9847';
      if(i!==21){
        for(const a of [-1,1])poly(c,pet,a*48,-30,a*46,-74,a*8,-39);
      }
      oval(c,0,4,56,51,pet);oval(c,0,16,42,38,'#fff1d9');
      for(const a of [-1,1]){
        oval(c,a*17,-3,5,8,'#39314a');
        oval(c,a*24,9,8,4,'#ff998a');
        if(i===21)oval(c,a*26,52,17,8,'#ffaf37');
      }
      poly(c,i===21?'#ff9825':'#b4584d',-9,4,9,4,0,13);
      if(i===9){rect(c,-40,-56,80,15,'#e94557',7);rect(c,-28,-78,56,25,'#f35057',5)}
    }else if([2,7,18].includes(i)){
      c.rotate(-.45);rect(c,-9,0,18,61,'#214060',6);oval(c,0,-15,24,26,'#4a5670');
      for(let j=-1;j<2;j++)rect(c,-17,-15+j*9,34,3,'#baddf4');
      for(let j=0;j<4;j++)type(c,'♪',40+26*j,-6-((t*40+j*36)%86),33,j%2?'#ffcd35':'#ff5280');
    }else if([10,23,25,26].includes(i)){
      rect(c,-60,-43,120,86,'#d89f5b',9);rect(c,-56,-40,112,79,'#fff8d3',6);
      poly(c,'#e7b46c',-55,-36,0,17,55,-36,55,-27,0,26,-55,-27);
      badge(c,'heart',0,10,40,'#fa6570',.05);
    }else if([0,3,8,17].includes(i)){
      c.rotate(t*.5);oval(c,0,0,56,56,'#185287');oval(c,0,0,45,45,'#fff3bf');
      if(i===17){
        rect(c,-3,-38,6,39,'#1b547f',4);rect(c,0,-3,25,6,'#1b547f',4);
      }else badge(c,'star',0,0,78,'#ffb029');
    }else if([1,6,12,13,20,22].includes(i)){
      const fruit=i===12?'#53b763':i===1?'#ebaa53':'#ff942e';
      oval(c,0,0,61,52,fruit);oval(c,0,0,33,54,'#ffc46a');
      badge(c,'leaf',12,-59,44,'#169c5c');
      for(let j of [-1,1])oval(c,j*22,6,5,8,'#672e2c');
    }else if([4,11,16].includes(i)){
      c.translate(wave*42,18);
      poly(c,'#a45040',-76,-6,76,-6,53,29,-53,29);
      poly(c,'#fffbdf',-5,-12,-5,-98,-67,-12);poly(c,'#ff5555',5,-12,5,-85,56,-12);
      for(let j=0;j<6;j++)oval(c,j*32-90,29+4*Math.sin(j+t*5),20,8,'#8ceef1');
    }else if([14,15,19].includes(i)){
      rect(c,-65,-38,131,81,'#255177',14);rect(c,-37,-55,53,22,'#193659',8);
      oval(c,0,0,38,38,'#fff7dd');oval(c,0,0,29,29,'#1992c2');oval(c,-9,-9,10,10,'#abebff');
      badge(c,'star',55,-33,32+18*bob,'#fff785');
    }else{
      for(let j=0;j<7;j++)oval(c,40*Math.sin(j*T/7),40*Math.cos(j*T/7),26,26,'#ff769d');
      oval(c,0,0,31,31,'#ffdf52');
    }
    c.restore();
  }
  function forkScene(c,t){
    for(const j of [-1,1]){
      const x=350+j*154,y=139+Math.sin(t*2+j)*4;
      oval(c,x,y+28,117,60,'#fff1ad');oval(c,x,y+16,109,61,j===1?'#9586e0':'#94dc72');
      for(let k=0;k<4;k++){
        const a=3.1+j*k*.53;
        oval(c,x+89*Math.sin(a),y-40*Math.cos(a)+15,15,10,'#fff9de');
      }
      badge(c,j===1?'trophy':'gem',x,y-21,83,j===1?'#ffce43':'#18a9cd',Math.sin(t+j)*.11);
    }
    rect(c,344,84,12,159,'#874e2e',5);
    poly(c,'#17ac8e',350,87,253,87,235,108,253,128,350,128);
    poly(c,'#7e4bc4',350,139,447,139,465,160,447,180,350,180);
    type(c,'港',297,108,24,'#fff');type(c,'岬',397,160,24,'#fff');
  }
  function vignette(canvas,scene,p,ms,card={},idx=null){
    const c=init(canvas,700,280),t=ms*.001,sin=Math.sin,party=['wedding','show','treasure','baby'].includes(scene);
    const dark=scene==='show',dusk=scene==='sunset'||scene==='love';
    rect(c,0,0,700,280,grad(c,0,280,...(dark?['#1d2162','#96308d']:dusk?['#8576d1','#ff9d88','#ffda82']:['#55caff','#d2faff'])));
    if(!dark){
      oval(c,547,dusk?137:60,dusk?53:35,dusk?53:35,'#fff1b3');
      for(let i=0;i<5;i++){
        let x=((i*171+t*11)%900)-100,y=35+i%3*23;
        for(let j=-1;j<2;j++)oval(c,x+j*29,y+8*Math.abs(j),31,21,'#ffffffce');
      }
      for(let i=0;i<9;i++)oval(c,i*100,186,91,35+(i*53)%61,dusk?'#82688f':'#66c798');
      rect(c,0,162,700,119,dusk?'#eb8583':'#25c0d2');
      for(let i=0;i<27;i++)rect(c,(i*197+t*23)%760-30,169+i*29%94,24,3,'#fff9b68a',2);
    }
    const ground=dark?'#782e79':dusk?'#ffc388':scene==='sea'||scene==='treasure'?'#ffe29d':'#9cdf70';
    oval(c,350,303,516,103,ground);
    const hut=(x,y,w,h,col)=>{
      rect(c,x,y,w,h,'#fff1c8',5);
      for(let j=0;j<Math.floor(h/33);j++)for(let k=0;k<Math.floor(w/35);k++)rect(c,x+10+k*34,y+8+j*32,20,20,'#539cc8',2);
      rect(c,x+w/2-14,y+h-34,28,34,col,3);
      poly(c,col,x-10,y,x+w/2,y-41,x+w+10,y);
    };
    if(['city','school','shop','home','baby'].includes(scene)){
      for(let j=0;j<6;j++){
        const h=scene==='city'?73+(j*37)%105:55+j%2*20;
        hut(125*j-18,208-h,105,h,j%2?'#48a3c3':'#fa705b');
      }
      if(scene==='school'){
        hut(201,94,298,122,'#ec624b');
        oval(c,350,80,18,18,'#fff');rect(c,349,69,3,13,'#33405b');rect(c,349,80,9,3,'#33405b');
      }
      if(scene==='shop')for(let j=0;j<8;j++)rect(c,169+j*45,78,46,44,j%2?'#ff5d54':'#fff9df',9);
    }
    if(scene==='park'||scene==='love'||scene==='wedding'){
      for(let j=0;j<4;j++){
        const x=[48,137,554,657][j];
        rect(c,x-10,107,20,111,'#b37147',7);
        for(let k=-1;k<=1;k++)oval(c,x+k*28,76+Math.abs(k)*27,41,46,scene==='park'?'#3fba79':'#ffa0b9');
      }
    }
    if(scene==='wedding'){
      rect(c,190,82,22,145,'#fff9ea',6);rect(c,488,82,22,145,'#fff9ea',6);
      poly(c,'#ff8399',285,214,415,214,480,280,220,280);
      for(let i=0;i<=24;i++){
        const a=i*Math.PI/24;
        oval(c,350+148*Math.cos(a),100-74*sin(a),19,17,['#ff8291','#fff7de','#ffce50'][i%3]);
      }
    }
    if(dark){
      for(let i=0;i<5;i++){
        let x=70+i*140,j=x+sin(t*2+i)*90;
        poly(c,'#ffeccc25',x-6,0,x+6,0,j+104,242,j-104,242);oval(c,j,242,106,14,'#ffc77744');
      }
      for(let j=0;j<16;j++)oval(c,12+j*45,16,8,8,j%2?'#ffbd31':'#fff4e0');
    }
    if(card.options?.some(o=>o.e.route)){forkScene(c,t);return}
    if(scene==='love'||scene==='wedding'||scene==='baby'){
      const q=D.partners[p.partner]?.[3]??(p.id+2)%8;
      const dx=70+Math.max(0,1-t)*65;
      person(c,p.id,350-dx,249,1.13,t,scene==='wedding'?'cheer':'wave',p.age,scene==='wedding'?'#324472':null);
      person(c,q,350+dx,249,1.13,t+.55,scene==='wedding'?'wed':'wave',p.age,scene==='wedding'?'#fff':null);
      if(scene==='baby')person(c,2,350,267,.54,t,'cheer',3);
      for(let j=0;j<5;j++)badge(c,'heart',350+sin(j*4+t)*49,137-(t*54+j*28)%138,15+7*(j%3),j%2?'#ff527a':'#ffe4f6',sin(t)*.23);
    }else{
      const run=scene==='park'||scene==='sea';
      const x=scene==='sunset'?350:run?310+sin(t*2)*50:275;
      person(c,p.id,x,253,p.age<6?.84:1.17,t,party?'cheer':run?'run':'wave',p.age);
      if(Number.isInteger(idx)){storyProp(c,idx,t)}
      else if(scene==='babyPlay'){
        for(let j=0;j<3;j++){
          const y=190-50*j-Math.max(0,Math.sin(t*3-j))*(14+j*8);
          rect(c,417,y,54,52,['#ef5866','#ffb636','#459bdd'][j],7);type(c,'ABC'[j],444,y+27,32,'white');
        }
      }else if(scene==='sunset'){
        for(let j=0;j<8;j++)badge(c,'star',100+75*j,65+22*Math.sin(t+j),11+6*Math.sin(t*3+j),'#fff3c4',t*.3);
      }else if(card.heading?.includes('給与')||card.heading?.includes('年金')||card.heading?.includes('おこづかい')){
        for(let j=0;j<5;j++)badge(c,'coin',402+j*34,68+(t*105+j*45)%157,48,'#ffb31a',Math.sin(t*3+j)*.2);
      }else{
        const prop=({treasure:'gem',city:'case',shop:'bag',school:'book',home:'home',sea:'flag',park:'leaf',show:'trophy'})[scene]||'star';
        const y=143+sin(t*3)*9;
        oval(c,441,y,62,62,'#fff7e5cf');oval(c,441,y,51,51,'#fffdf4');
        badge(c,prop,441,y,74,({treasure:'#9864df',park:'#1fc08f',school:'#428edf',city:'#2762a0'})[scene]||'#ffa527',.14*sin(t*2));
        for(let j=0;j<5;j++)badge(c,'star',441+69*Math.cos(j*1.3+t*.55),y+68*sin(j*1.3+t*.55),10+7*sin(t*4+j),'#fff7bc',t);
      }
    }
    if(party)confetti(c,700,280,t,51);
  }
  return {wheel,avatar,vignette,confetti};
})();

