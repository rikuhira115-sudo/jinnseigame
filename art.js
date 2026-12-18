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
  function wheel(canvas,rotation,value,time,target=0,eligible=null){
    const c=init(canvas,500,500);
    c.translate(250,255);
    const disc=(r,col,y=0)=>oval(c,0,y,r,r,col);
    disc(231,'#924725',9);disc(232,grad(c,-232,464,'#fff9d4','#f9ad2e','#df7515','#ffed78'));
    disc(223,'#ac551b');disc(217,'#ffd139');disc(198,'#fff7dd');
    c.save();c.rotate(rotation);
    for(let i=0;i<10;i++){
      c.save();c.rotate(i*T/10);
      c.beginPath();c.moveTo(0,0);c.arc(0,0,194,-Math.PI*.6,-Math.PI*.4);c.closePath();
      c.fillStyle=(eligible&&!eligible.includes(i+1))||target&&i+1>target?'#536985':target?(i%2?'#0aac82':'#00896c'):sectors[i];c.fill();
      c.strokeStyle='#fff4d8';c.lineWidth=4;c.stroke();
      if(eligible?.includes(i+1)||target&&i+1<=target)badge(c,'star',0,-179,16,'#fff8b3');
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
  const professions=['#335381','#287e89','#cf6347','#42648e','#a75347','#e87ea5','#fff1cc','#f29038','#ef713a','#4879c4','#e25e9f','#61b4b7','#fff8e6','#5b608c','#61bd58','#982961','#6797b4','#e76442','#675099','#f6fcff','#dddff9','#344560','#5793a4','#ed8532'];
  function polish(c,x,y,r,col){
    const g=c.createRadialGradient(x-r*.26,y-r*.48,.2,x,y,r);
    g.addColorStop(0,'#ffffff40');g.addColorStop(.6,'#ffffff00');g.addColorStop(1,'#3616393b');
    oval(c,x,y,r,r,col);oval(c,x,y,r,r,g);
  }
  professions.push('#13ad97','#fa4f65','#2e5797','#f54f99');
  function profession(c,k,x,y,s){
    c.save();c.translate(x,y);c.scale(s,s);
    if(k===27){
      badge(c,'star',-32,-137,32,'#ffca38');
      rect(c,32,-85,9,42,'#502654',4);
      polish(c,36,-86,12,'#ffdf77');
      poly(c,'#fff6c5',-20,-66,0,-57,20,-66,20,-45,0,-54,-20,-45);
    }else if(k===24){
      rect(c,-44,-147,88,16,'#008a83',7);rect(c,-36,-138,85,8,'#5ae7ce',5);rect(c,-18,-54,36,25,'#fff6d5',5);
    }else if(k===25){
      for(const d of [-1,1])rect(c,d*47-8,-116,16,28,'#212e58',7);
      rect(c,-19,-57,38,24,'#dd233c',7);poly(c,'#fff',-5,-53,9,-45,-5,-37);
    }else if(k===26){
      rect(c,-44,-145,88,16,'#24385d',6);rect(c,-39,-136,91,8,'#5989da',3);polish(c,0,-47,8,'#ffdc64');
    }else if([6,12].includes(k)){
      for(let i=-1;i<2;i++)polish(c,i*23,-155+(i?5:0),20,'#fffefa');
      rect(c,-33,-151,66,23,grad(c,-151,25,'#fff','#e8d7bd'),5);
    }else if([1,8,13,17].includes(k)){
      const col=k===8?'#f14732':'#ffb32a';
      c.save();
      c.beginPath();c.rect(-56,-173,112,51);c.clip();
      oval(c,0,-126,51,42,grad(c,-168,45,'#fff49a',col));
      c.restore();
      rect(c,-54,-131,108,10,col,5);
      badge(c,'star',0,-145,21,k===8?'#ffdc69':'#086c9a');
    }else if([11,16,19,20,22].includes(k)){
      if(k===20){
        c.beginPath();c.arc(0,-103,56,0,T);c.strokeStyle='#fff';c.lineWidth=8;c.stroke();
        for(const j of [-1,1])rect(c,j*55-8,-115,16,32,'#59bada',4);
      }else if(k===19||k===11){
        rect(c,-46,-142,92,12,'#f2f6fa',6);polish(c,11,-137,18,'#bfccd9');polish(c,11,-137,10,'#7ca4cc');
      }else{
        rect(c,-5,-103,10,4,'#53456f');
        for(const j of [-1,1]){c.beginPath();c.arc(16*j,-102,14,0,T);c.lineWidth=3;c.strokeStyle='#213964';c.stroke()}
      }
    }else if([5,10,15,18,23].includes(k)){
      for(let i=0;i<5;i++)oval(c,-36+Math.sin(i*T/5)*10,-136+Math.cos(i*T/5)*10,8,8,k===5?'#ff7189':'#ffe17a');
      oval(c,-36,-136,7,7,k===5?'#ffdc51':'#f78040');
    }else if([9,21].includes(k)){oval(c,-9,-149,39,13,'#172c50');rect(c,-13,-166,7,13,'#172c50',4)}
    else if(k===14){rect(c,-44,-140,88,10,'#fffbf2',4);oval(c,0,-135,5,5,'#f55059')}
    else{poly(c,'#f7fbff',-23,-69,0,-56,23,-69,0,-35);poly(c,'#da495e',0,-62,-6,-53,0,-37,6,-53)}
    c.restore();
  }
  function jobBadge(canvas,p,k){
    const c=init(canvas,140,140),outfit=professions[k];
    c.save();c.translate(70,166);c.scale(.92,.92);
    person(c,p.id,0,0,1,1.1,'idle',31,outfit,p.gender);
    profession(c,k,0,0,1);c.restore();
  }
  function friends(canvas,ms){
    const c=init(canvas,490,220),t=ms*.001;
    // Cast standing on the front edge of the moving island.
    for(const [id,job,x,y,size,act] of [[4,14,47,200,.82,'wave'],[2,12,135,194,.97,'idle'],[3,9,382,201,.92,'cheer'],[1,19,305,202,1.05,'wave'],[0,-1,215,210,1.09,'cheer']]){
      person(c,id,x,y,size,t*.68+.41*id,act,24,job<0?null:professions[job],[1,3].includes(id)?1:0);
      if(job>=0)profession(c,job,x,y-(act==='cheer'?Math.abs(Math.sin((t*.68+.41*id)*6+id))*12:0)*size,size);
    }
  }
  function scenery(c,t,scene){
    const rose=scene==='wedding'||scene==='love',urban=scene==='city',indoor=['school','shop','home'].includes(scene);
    if(scene==='show'||scene==='sunset')return;
    if(!urban&&!indoor){
      for(const sign of [-1,1])for(let i=0;i<4;i++){
        const x=350+sign*(292-23*i),y=224+13*Math.sin(i*3);
        oval(c,x,y,39,25,rose?'#e26789':'#2b9669');
        oval(c,x,y-8,38,24,rose?'#fda9be':'#53c884');
        for(let j=0;j<5;j++)oval(c,x+Math.sin(j+i)*23,y+Math.cos(j*4)*15,3,3,j%2?'#ffe76f':'#fff');
      }
    }
    if(urban||indoor){
      rect(c,0,199,700,81,grad(c,199,81,'#c27b58','#ffc98b'));
      for(let i=0;i<10;i++)poly(c,'#ffe3ba59',70*i,199,70*i+2,199,70*i+(i-5)*15+4,280,70*i+(i-5)*15,280);
      for(let i=0;i<4;i++)rect(c,0,204+i*19,700,1.5,'#ffe3bd75');
      for(let i of [0,1]){
        const x=58+i*582;
        rect(c,x-19,190,38,27,'#8a493b',5);rect(c,x-22,186,44,12,'#d98255',4);
        for(let j=0;j<3;j++)polish(c,x+20*Math.sin(j*3.8),165-j*17,19,'#5ac38c');
      }
    }
    const light=c.createLinearGradient(0,0,660,219);
    light.addColorStop(0,'#fffad977');light.addColorStop(.45,'#fff3b90c');light.addColorStop(1,'#20285027');
    rect(c,0,0,700,280,light);
    if(rose||scene==='park')for(let j=0;j<19;j++){
      const x=(j*197+t*17)%740-19,y=(j*67+t*24)%296-10;
      c.save();c.translate(x,y);c.rotate(j+t*.9);oval(c,0,0,5,2.7,rose?'#fff1e1bd':'#eeffb2bd');c.restore();
    }
  }
  function stageDetails(c,card,t){
    if(card.scene==='love'&&card.options?.some(o=>o.e.place)){
      c.save();c.translate(118,125);c.rotate(t*.12);c.strokeStyle='#fff7cc';c.lineWidth=3;
      c.beginPath();c.arc(0,0,77,0,T);c.stroke();
      for(let i=0;i<10;i++){c.rotate(T/10);rect(c,0,0,2,77,'#fff4ce');polish(c,0,77,11,i%2?'#f85d78':'#ffc34f')}c.restore();
    }
    if(card.cause)for(let j=0;j<14;j++)badge(c,'star',37+j*49,43+12*Math.cos(j+t*3),8+5*Math.sin(j+t*3),'#fff8a5',t*.62);
  }
  function person(c,id,x,y,s,t,act='idle',age=28,outfit,gender){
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
    rect(c,-29,-80,58,56,col,17);rect(c,-29,-80,58,56,grad(c,-80,56,'#ffffff54','#ffffff00','#09235042'),17);poly(c,'#fffdf2',-14,-75,14,-75,0,-56);
    if(act==='wed'){poly(c,'#fff7e5',-16,-60,16,-60,47,-12,-47,-12);badge(c,'heart',0,-53,18,'#ff6988')}
    else badge(c,'star',0,-41,15,'#ffdf69');
    c.save();c.translate(0,-108);c.rotate(Math.sin(t*3+id)*.055);
    if(gender===1||gender==null&&id%3===2||act==='wed')rect(c,-50,-37,100,94,h,31);
    if(act==='wed'){oval(c,0,-51,30,17,'#fff9eb');badge(c,'heart',0,-56,23,'#ff8276')}
    for(const j of [-1,1])oval(c,j*45,5,10,12,'#ffba89');
    polish(c,0,-7,49,h);oval(c,0,3,45,43,grad(c,-39,86,'#e29a79','#ffdfb5','#ffddb7','#f7b28c'));
    oval(c,-17,-32,30,15,h);oval(c,20,-33,26,17,h);
    for(let j=0;j<3;j++)oval(c,-21+8*j,-43+Math.cos(j)*2,3,2.6,'#fff5cb60');
    if(id%3===0)poly(c,h,-32,-34,-4,-13,-9,-38);
    if(id%3===1)oval(c,7,-29,14,15,h);
    if(id%3===2)for(const a of [-1,1])oval(c,a*32,-23,11,14,h);
    if(gender===1){oval(c,-37,-35,10,9,col);oval(c,-28,-43,9,9,col);oval(c,-32,-39,5,5,'#ffdf57')}
    else if(id%3===1)oval(c,15,-47,13,17,h);
    for(const j of [-1,1]){
      oval(c,j*28,19,9,5,'#f68c77a6');oval(c,j*28-2,18,4,1.4,'#ffac93');
      if(happy||t%3.5<.11){
        c.beginPath();c.arc(j*16,9,5,Math.PI,T);c.lineWidth=3.6;c.strokeStyle='#473334';c.stroke();
      }else{
        oval(c,j*16,6,5.5,8,grad(c,-2,16,'#221d32','#6a3e33'));oval(c,j*16-1,2.6,2.2,2.4,'#fff');oval(c,j*16+2,9,1.1,1.1,'#fff');
      }
    }
    if(happy){oval(c,0,22,8,7,'#ad4756');oval(c,0,25,5,3,'#fe9391')}
    else{c.beginPath();c.arc(0,16,6,.2,Math.PI-.2);c.strokeStyle='#913e3c';c.lineWidth=2.6;c.stroke()}
    if(age>=65)for(const j of [-1,1]){c.beginPath();c.arc(j*16,7,13,0,T);c.strokeStyle='#65534b';c.lineWidth=2;c.stroke()}
    c.restore();c.restore();
  }
  function avatar(canvas,id,age=22,gender){const c=init(canvas,110,110);person(c,id,55,160,.965,1.1,'idle',age,null,gender)}
  function confetti(c,w,h,t,count){
    for(let i=0;i<count;i++){
      const x=(i*137.25)%w+Math.sin(t*3+i)*17,y=(t*(62+i%6*12)+i*71)%(h+40)-20;
      c.save();c.translate(x,y);c.rotate(i+t*3);rect(c,-3,-6,6,12,['#ff545e','#ffd843','#68ecb6','#fff','#8580ff'][i%5],1);c.restore();
    }
  }
  function storyProp(c,i,t){
    const wave=Math.sin(t*2),bob=Math.sin(t*4);
    c.save();c.translate(451+wave*22,149+bob*12);c.rotate(wave*.09);
    const ink='#24476a',red='#f45960',gold='#ffbc33',cream='#fff7dd';
    function eyes(y){
      for(const a of [-1,1]){
        oval(c,a*17,y,5,7,ink);oval(c,a*24,y+12,8,4,'#ff998a');
      }
    }
    if(['dog','cat','rabbit'].includes(i)){
      const pet=i==='rabbit'?'#fff4ec':i==='dog'?'#cf8e52':'#f6ad55';
      for(const a of [-1,1]){
        if(i==='rabbit'){
          oval(c,a*22,-52,15,42,pet);oval(c,a*22,-56,8,31,'#ffb6bf');
        }else if(i==='cat')poly(c,pet,a*48,-24,a*46,-74,a*8,-39);
        else oval(c,a*47,-15+bob*6,19,38,'#8d5244');
      }
      oval(c,0,4,56,51,pet);oval(c,0,16,42,38,'#fffcf1');eyes(-3);
      poly(c,'#b4584d',-9,4,9,4,0,13);
    }else if(i==='pudding'){
      oval(c,0,40,81,20,'#89c5e8');oval(c,0,33,84,20,'#fffef4');
      poly(c,'#ffdb61',-44,-34,44,-34,61,28,-61,28);oval(c,0,28,61,12,'#ffdb61');
      oval(c,0,-33,45,14,'#bd622c');oval(c,-5,-43,22,10,cream);oval(c,3,-51,15,12,cream);
      oval(c,8,-67-5*bob,12,12,red);eyes(-4);
    }else if(i==='duck'){
      oval(c,0,23,58,31,'#ffbd1b');oval(c,-19,-12,35,35,'#ffda39');
      oval(c,-49,-7,21,9,'#ff8830');oval(c,-30,-20,5,6,ink);oval(c,18,18,27,15,'#fff28c');
      for(let j=0;j<5;j++)oval(c,j*34-64,48+5*Math.sin(t*5+j),21,10,'#63cdf2');
    }else if(i==='shoe'||i==='boot'){
      for(const a of [-1,1]){
        c.save();c.translate(a*39,8+a*bob*10);c.rotate(a*0.13);
        const h=i==='shoe'?36:74;
        rect(c,-13,14-h,42,h+8,i==='shoe'?red:gold,7);
        rect(c,-36,-4,65,31,i==='shoe'?red:gold,17);rect(c,-37,20,68,10,cream,4);
        badge(c,'star',7,-4,22,'white');c.restore();
      }
    }else if(i==='bread'){
      oval(c,0,7,70,43,'#c2753e');oval(c,0,-1,69,41,'#ffbf62');
      for(const a of [-1,0,1]){c.save();c.translate(a*27,-27);c.rotate(.5);oval(c,0,0,7,14,cream);c.restore()}
      eyes(6);
    }else if(i==='book'){
      rect(c,-74,-42,148,100,'#327bc0',8);
      for(const a of [-1,1]){
        c.save();c.scale(a,1);rect(c,0,-49,67,96,cream,7);
        for(let j=0;j<4;j++)rect(c,10,-8+12*j,41+7*Math.sin(j),4,'#abbcca',2);
        c.restore();
      }
      badge(c,'star',-34,-28,29,gold);badge(c,'heart',32,-28,25,red);
      for(let j=0;j<3;j++)badge(c,'star',-40+43*j,-45-(t*35+j*21)%50,15,gold,t*.6);
    }else if(i==='baton'){
      c.rotate(.5);rect(c,-12,-65,24,130,red,9);rect(c,-8,-55,6,96,'#ffc59f',4);
      for(const j of [-1,1])rect(c,-12,j*43,24,7,cream);
      for(let j=0;j<3;j++)rect(c,-51,-24+j*28,22+wave*11,5,'white',3);
    }else if(i==='paper'||i==='calendar'){
      rect(c,-54,-62,108,124,cream,7);rect(c,-54,-62,108,26,red,6);
      for(let j=0;j<4;j++)rect(c,-34+j*22,-69,7,20,ink,3);
      if(i==='calendar'){
        for(let j=0;j<15;j++)rect(c,-43+j%5*18,-22+19*Math.floor(j/5),12,12,'#adc9dd',2);
        badge(c,'star',0,4,29+bob*5,red);
      }else{
        for(let j=0;j<4;j++)rect(c,-40,-20+j*19,58+Math.sin(j)*16,5,ink,3);
        c.rotate(-.22);type(c,'?',26,15,61,red,'#fff');
      }
    }else if(i==='ghost'){
      rect(c,-48,-61,96,104,'#fefbff',42);
      for(let j=0;j<3;j++)oval(c,-32+32*j,34+5*Math.sin(t*4+j),16,19,'#fefbff');
      eyes(-18);oval(c,0,9,10,13,ink);
    }else if(i==='scope'){
      for(const a of [-1,1]){c.save();c.rotate(a*.44);rect(c,-5,0,10,78,ink,5);c.restore()}
      c.rotate(-.39);rect(c,-80,-25,135,22,ink,5);rect(c,-51,-34,110,40,'#548eff',8);
      rect(c,45,-40,18,52,ink,5);badge(c,'star',80,-20,23+9*bob,gold);
    }else if(i==='model'||i==='box'){
      rect(c,-55,-35,110,93,'#dc9043',5);rect(c,-63,-48,126,26,'#ffbd60',5);
      rect(c,-11,-48,22,106,cream,2);badge(c,i==='model'?'star':'home',0,14,47,red);
      if(i==='model')badge(c,'star',0,-64-bob*12,36,gold,t);
    }else if(i==='tower'){
      poly(c,'#fffaf3',-18,-52,18,-52,36,62,-36,62);rect(c,-26,-3,52,20,red);rect(c,-24,-67,48,25,gold,4);
      poly(c,red,-35,-67,0,-91,35,-67);poly(c,'#fff9bca6',0,-56,109*wave,-91,109*wave,-26);
    }else if(i==='shirt'){
      poly(c,'#347ed0',-20,-56,20,-56,66,-29,48,1,34,-7,34,54,-34,54,-34,-7,-48,1,-66,-29);
      poly(c,cream,-16,-56,16,-56,0,-28);badge(c,'star',0,8,35,gold);
    }else if(i==='shop'){
      rect(c,-57,-36,114,90,cream,6);rect(c,-42,-13,38,67,'#16879c',4);rect(c,6,-13,38,42,'#8ad9ef',6);
      for(let j=0;j<6;j++)rect(c,-66+j*22,-58,23,40,j%2?'#fafcd7':red,6);
    }else if(i==='leaf'){
      badge(c,'leaf',0,0,133,'#12846c',wave*.26);badge(c,'star',43,-43,30+9*bob,gold);
    }else if(i==='mic'){
      c.rotate(-.45);rect(c,-9,0,18,61,'#214060',6);oval(c,0,-15,24,26,'#4a5670');
      for(let j=-1;j<2;j++)rect(c,-17,-15+j*9,34,3,'#baddf4');
      for(let j=0;j<4;j++)type(c,'♪',40+26*j,-6-((t*40+j*36)%86),33,j%2?'#ffcd35':'#ff5280');
    }else if(i==='letter'){
      rect(c,-60,-43,120,86,'#d89f5b',9);rect(c,-56,-40,112,79,'#fff8d3',6);
      poly(c,'#e7b46c',-55,-36,0,17,55,-36,55,-27,0,26,-55,-27);
      badge(c,'heart',0,10,40,'#fa6570',.05);
    }else if(i==='clock'){
      oval(c,0,0,56,56,ink);oval(c,0,0,45,45,cream);
      c.save();c.rotate(t*2);rect(c,-3,-38,6,39,ink,4);c.restore();rect(c,0,-3,25,6,ink,4);
    }else if(i==='fruit'){
      const fruit='#ff942e';
      oval(c,0,0,61,52,fruit);oval(c,0,0,33,54,'#ffc46a');
      badge(c,'leaf',12,-59,44,'#169c5c');
      for(let j of [-1,1])oval(c,j*22,6,5,8,'#672e2c');
    }else if(i==='boat'){
      c.translate(wave*42,18);
      poly(c,'#a45040',-76,-6,76,-6,53,29,-53,29);
      poly(c,'#fffbdf',-5,-12,-5,-98,-67,-12);poly(c,'#ff5555',5,-12,5,-85,56,-12);
      for(let j=0;j<6;j++)oval(c,j*32-90,29+4*Math.sin(j+t*5),20,8,'#8ceef1');
    }else if(i==='camera'){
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
    scenery(c,t,scene);stageDetails(c,card,t);
    if(scene==='wedding'){
      if(p.wedding==='星空のテラス'){rect(c,0,0,700,214,'#243472');for(let j=0;j<31;j++)badge(c,'star',(59*j)%700,(93*j)%188,6+j%8,'#ffe087',t)}
      if(p.wedding==='花の庭園')for(let j=0;j<27;j++){oval(c,j*28,158,44,61,'#61bf76');oval(c,j*28,125+15*sin(j),13,12,j%2?'#ff9dbb':'#ffec83')}
      (card.guests||[]).forEach(({id,age,gender},i)=>person(c,id,i%2?625-56*Math.floor(i/2):38+55*Math.floor(i/2),234,.59,t+i,'cheer',age,null,gender));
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
    if(card.shared){
      const ages=card.cast||[p.age];
      ages.forEach(({age,id,gender},j)=>person(c,id,350+(j-(ages.length-1)/2)*108,248,age<6?.65:.92,t+j*.22,'cheer',age,null,gender));
      confetti(c,700,280,t,40);return;
    }
    if(card.options?.some(o=>o.e.route)){forkScene(c,t);return}
    if(card.friend!=null&&scene!=='love'){
      person(c,p.id,260,249,1.05,t,'wave',p.age,null,p.gender);
      const q=D.partners[card.friend];person(c,q[3],440,249,1.05,t+.4,'wave',p.age,null,q[4]);
      badge(c,'star',350,112+sin(t*3)*8,42,'#ffdd46',sin(t)*.2);
    }else if(scene==='love'||scene==='wedding'||scene==='baby'){
      const q=D.partners[p.partner]?.[3]??(p.id+2)%8;
      const dx=70+Math.max(0,1-t)*65;
      const suit=(id,x,gender,time)=>person(c,id,x,249,1.13,time,scene==='wedding'?(gender?'wed':'cheer'):'wave',p.age,scene==='wedding'?(gender?'#fff':'#324472'):null,gender);
      suit(p.id,350-dx,p.gender,t);suit(q,350+dx,1-p.gender,t+.55);
      if(scene==='baby'&&card.child)person(c,card.child.id,350,267,.38+Math.min(18,card.child.age)*.032,t,'cheer',card.child.age);
      for(let j=0;j<5;j++)badge(c,'heart',350+sin(j*4+t)*49,137-(t*54+j*28)%138,15+7*(j%3),j%2?'#ff527a':'#ffe4f6',sin(t)*.23);
    }else{
      const run=scene==='park'||scene==='sea';
      const x=scene==='sunset'?350:run?310+sin(t*2)*50:275;
      const working=scene==='city'&&p.job>=0&&p.age<65;
      const uniform=professions;
      person(c,p.id,x,253,p.age<6?.84:1.17,t,party?'cheer':run?'run':'wave',p.age,working?uniform[p.job]:null,p.gender);
      if(working)badge(c,['case','star','bag','book','case','leaf','star','book','star','book','heart','heart','star','home','star','star','book','flag','star','heart','star','star','gem','flag','bag','star','leaf'][p.job],x,203,19,D.colors[p.id]);
      if(working)profession(c,p.job,x,253-1.17*(party?Math.abs(Math.sin(t*6+p.id))*12:Math.cos(t*3+p.id)*2),1.17);
      if(card.flash&&t<1.45){
        rect(c,405,36,182,207,'#fff8dc',6);rect(c,414,44,164,153,'#f8c482',6);person(c,p.id,495,193,.82,1,'wave',card.flash.age,null,p.gender);
        type(c,card.flash.age+'歳のころ',496,220,20,'#725634');
      }else if(card.house||card.car!==undefined){build(c,t,card.house,card.car,D.colors[p.id])}
      else if(idx!=null){storyProp(c,idx,t)}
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
  function property(canvas,home,car,col){
    const c=init(canvas,266,254);
    if(home===0){
      rect(c,52,38,162,181,'#ffd887',7);rect(c,42,27,182,20,'#2777a7',4);
      for(let j=0;j<3;j++)for(let i=0;i<3;i++)rect(c,68+48*i,61+j*54,34,39,i===1&&j===2?'#956344':'#56b9da',4);
      return;
    }
    c.translate(133,home?229:200);c.translate(-500,-212);
    build(c,2,home,car,col,true);
  }
  function build(c,t,level,car,col,plain=false){
    c.save();c.translate(500+(level?0:Math.max(0,1-t)*300),212);
    oval(c,0,0,124,14,'#13405733');
    if(level){
      for(let j=0;j<level;j++){
        const y=-44*j-Math.max(0,1+(level-j)*.19-t*2)*125;
        rect(c,-89,y-42,178,44,j%2?'#fff5d4':'#ffe597',4);
        for(let k=-1;k<=1;k++)rect(c,k*54-14,y-34,28,29,k||j?'#6dc9dc':'#a17353',3);
        if(j+1===level){
          poly(c,col,-110,y-39,0,y-89,110,y-39);
          if(level===3){rect(c,-65,y-71,17,30,col,2);oval(c,0,y-62,10,10,'#fff9dd')}
          if(level===1)for(const d of [-1,1]){rect(c,d*91-4,-42,8,42,'#976541');oval(c,91*d,-39,16,24,'#58b567')}
        }
      }
      if(!plain&&t>.72)confetti(c,220,130,t,12);
    }else{
      const h=[48,64,31,90][car];
      rect(c,-92,-h-40,car===2?121:165,h+33,'#fff8df',17);
      rect(c,-78,-h-30,car===2?96:133,h,'#59c2de',11);
      rect(c,-19,-h-30,12,h,'#fff8df');
      rect(c,-105,-53,216,43,col,17);rect(c,83,-47,24,12,'#ffefac',4);
      for(let j of [-1,1]){oval(c,66*j,-14,21,21,'#1a3756');oval(c,66*j,-14,11,11,'#ccc')}
    }
    c.restore();
  }
  function token(canvas,id){
    const c=init(canvas,156,116),it=D.items[id],props={4:'book',7:'camera',9:'bread',12:'letter',13:'paper',15:'camera',16:'book',18:'tower',22:'camera',23:'paper',24:'letter',25:'letter',26:'camera',28:'model',29:'shoe',30:'book',31:'book',33:'model',34:'paper',35:'clock',37:'flower',38:'bread',39:'paper',40:'model',41:'book',42:'mic',43:'dog',45:'model',46:'shirt',47:'book',48:'paper',52:'scope',53:'camera',54:'paper',56:'scope',57:'model',59:'mic',60:'boat',61:'camera',62:'dog',63:'shop'};
    oval(c,78,59,63,50,'#fff6dc');oval(c,78,60,58,45,['#bee7fb','#ffc9a2','#bcf2ce','#ffe386'][id%4]);
    if(props[id]){c.save();c.translate(78,59);c.scale(.58,.58);c.translate(-451,-149);storyProp(c,props[id],0);c.restore()}
    else badge(c,it.icon,78,59,63,['#16a577','#e66363','#7663da','#da8040'][id%4],-.12);
    badge(c,'star',19,18,18,'#fff58b');badge(c,'star',132,98,17,'#fff9cf',.45);
  }
  function sprite(canvas,g,ms,ok,slot,id){
    const c=init(canvas,100,100),t=ms*.001,wave=Math.sin(t*9),ink='#203c64';
    if(g===0)person(c,id,50,94,.54,t*2,'run',10);
    if(g===1)badge(c,'book',50,52,70,'#368ae4',.15*wave);
    if(g===2){
      oval(c,50,54,41,43,ok?'#247cdf':'#d84248');
      oval(c,50,47,33,28,'#ffeed4');
      for(const a of [-1,1]){
        oval(c,50+15*a,47,7,9,'white');oval(c,50+15*a,47,5,6,ink);
        poly(c,ink,50+a*5,ok?29:37,50+23*a,26,50+23*a,33,50+6*a,41);
      }
      rect(c,42,61,16,4,ink,2);badge(c,'star',50,84,21,'#ffdc4b');
    }
    if(g===3){
      c.save();c.translate(50,51);c.rotate(.2*wave);
      if(slot===0){
        poly(c,'#ff8c20',-38,35,-13,-28,24,-8);oval(c,6,-17,20,19,'#ff9124');
        for(let a=0;a<3;a++)oval(c,4+a*12,-31+a*7,7,13,'#1ea963');
      }else{
        oval(c,0,-8,43,20,ink);oval(c,0,-8,39,15,'#fbb337');for(let a=0;a<5;a++)oval(c,a*12-24,-9+4*Math.cos(a+t),5,5,a%2?'#31a969':'#ff7144');
        poly(c,slot===1?'#cd6741':'#5ab4d9',-42,-3,42,-3,25,26,-25,26);oval(c,0,26,26,6,ink);
        for(let j=-1;j<2;j++)oval(c,j*16+wave*3,-31,4,10,'#7dcddc');
      }c.restore();
    }
    if(g===4){
      rect(c,11,42,78,41,'#985833',7);rect(c,13,ok?26:37,74,21,'#d88439',7);
      rect(c,11,46,78,9,'#ffcd45');rect(c,43,43,14,20,'#fff3ac',4);oval(c,50,52,3,4,ink);
      if(ok)badge(c,'gem',50,29+wave*4,56,'#1baacb');
    }
    if(g===5){
      c.save();c.translate(48,52);if(Math.cos(ms/620-1.55)<0)c.scale(-1,1);
      poly(c,'#2e8bc3',-18,6,-42,-3,-38,19);
      oval(c,0,3,30,22,'#1b96d5');oval(c,0,11,22,12,'#fffded');
      oval(c,18,-8,17,18,'#42b2e4');poly(c,'#f1802d',30,-10,45,-4,30,0);oval(c,22,-10,3,4,ink);
      oval(c,-10,-7+13*wave,19,11,'#78dbfb');c.restore();
    }
  }
  function fireworks(c,w,h,time){
    c.save();c.globalCompositeOperation='lighter';
    for(let b=0;b<9;b++){
      const start=(time-b*.19)*1.25;if(start<0||start>1)continue;
      const x=w*(.1+(b*37%81)/100),y=h*(.13+(b*19%42)/100),r=Math.min(w,h)*.22*(1-(1-start)**3);
      c.globalAlpha=1-start;
      for(let j=0;j<36;j++){
        const a=j*T/36,dx=Math.cos(a)*r,dy=Math.sin(a)*r;
        c.strokeStyle=['#ffd765','#f365a4','#84c6ff','#a8ffd5'][b%4];c.lineWidth=3.5;
        c.beginPath();c.moveTo(x+dx*.82,y+dy*.82+start*start*32);c.lineTo(x+dx,y+dy+start*start*40);c.stroke();
      }
    }c.restore();
  }
  return {property,friends,jobBadge,fireworks,sprite,token,wheel,avatar,vignette,confetti};
})();

