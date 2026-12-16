'use strict';
// Orthographic tabletop. X and Z lie on the board, Y is height.
// The static geometry is projected once per district and camera angle.
const World = (() => {
  const D=LifeData, L=Life, PI=Math.PI, TAU=2*PI;
  const baseRoute=[[-7,2.5],[-5.65,3.22],[-4.18,3.53],[-2.68,3.46],[-1.22,3.14],[.23,2.85],[1.71,3],[3.14,3.42],[4.64,3.55],[6.05,3.12],[7,1.96],[7.17,.48],[6.39,-.79],[4.96,-1.16],[3.5,-.95],[2.12,-.37],[.72,.16],[-.74,.46],[-2.22,.36],[-3.62,-.12],[-5.09,-.34],[-6.42,-1.04],[-6.75,-2.48],[-5.72,-3.55],[-4.25,-3.84],[-2.77,-3.58],[-1.31,-3.23],[.16,-3.42],[1.58,-3.93],[3.04,-4.18],[4.53,-4],[5.98,-3.62]];
  const detour=[...baseRoute.slice(0,6),[1.84,3.39],[3.36,3.78],[4.93,3.93],[6.42,3.39],[7.57,2.39],[8.11,.99],[8.32,-.55],[7.1,-1.51],[5.73,-2.13]];
  let route=baseRoute,branch='';
  const paths={
    alert:'M12 1L24 22H0ZM10.5 8h3l-.4 7h-2.2ZM10.5 17v3h3v-3Z',
    cards:'M2 5L14 1 15 4H5V20L2 21ZM7 6H22V23H7ZM14.5 9L12.8 12.5 9 13 11.7 15.5 11 19 14.5 17 18 19 17.3 15.5 20 13 16.2 12.5Z',
    people:'M7 4A4 4 0 1 1 7 12A4 4 0 1 1 7 4ZM17 4A4 4 0 1 1 17 12A4 4 0 1 1 17 4ZM0 21V18Q1 12 7 13Q11 13 11.5 18V21ZM12.5 21V18Q13 12 17 13Q23 12 24 18V21Z',
    coin:'M12 1A11 11 0 1 0 12 23A11 11 0 1 0 12 1ZM5 5H9L12 10 15 5H19L15 11H18V13H14V14H18V16H14V19H10V16H6V14H10V13H6V11H9Z',
    heart:'M12 21C-7 10 5 -1 12 7C19 -1 31 10 12 21Z',
    star:'M12 1L15.3 8 23 9 17.3 14.5 19 22 12 18 5 22 6.7 14.5 1 9 8.7 8Z',
    gem:'M5 3H19L23 9 12 22 1 9ZM4 10L10 17 8 10ZM10 10L12 17 14 10ZM16 10L14 17 20 10ZM9 8L12 5 15 8Z',
    case:'M2 6H7V3H17V6H22V20H2ZM9 5V6H15V5ZM4 10V12H10V14H14V12H20V10Z',
    bag:'M4 7H7C7 0 17 0 17 7H20L22 22H2ZM9 7H15C15 2 9 2 9 7Z',
    quiz:'M4 8C4 3 7.5 1 12 1C17 1 20 3.5 20 7.5C20 11 17.6 12.4 15.7 13.6Q14.1 14.5 14.1 16.4H9.6Q9.4 12.8 12 11.2C14.3 9.7 15.2 9.1 15.2 7.6C15.2 4.4 8.8 4 8.6 8.5ZM9.4 18.5H14.3V23H9.4Z',
    book:'M1 4Q6 2 11 5V21Q6 18 1 20ZM13 5Q18 2 23 4V20Q18 18 13 21Z',
    home:'M1 11L12 1 23 11H20V22H14V14H10V22H4V11Z',
    leaf:'M2 22L7 16C1 6 12 4 22 2Q23 21 9 18L4 23ZM8 15L17 7 7 13Z',
    sun:'M10 2H14V5H10ZM10 19H14V22H10ZM2 10H5V14H2ZM19 10H22V14H19ZM4 6L6 4 8 6 6 8ZM16 18L18 16 20 18 18 20ZM4 18L6 16 8 18 6 20ZM16 6L18 4 20 6 18 8ZM6 12A6 6 0 1 0 18 12A6 6 0 1 0 6 12Z',
    flag:'M4 2H6V22H4ZM7 3H22L18 8 22 13H7Z',
    play:'M6 2L22 12 6 22Z',pause:'M5 3H10V21H5ZM14 3H19V21H14Z',
    volume:'M2 8H6L12 3V21L6 16H2ZM15 7Q21 12 15 17L14 15Q18 12 14 9ZM18 3Q28 12 18 21L17 19Q25 12 17 5Z',
    fast:'M2 4L12 11V4L23 12 12 20V13L2 20Z',
    back:'M2 12L11 3V9H21V15H11V21Z',
    pad:'M6 5H18Q22 5 23 16Q23 22 17 17L15 15H9L7 17Q1 22 1 16Q2 5 6 5ZM6 8V10H4V12H6V14H8V12H10V10H8V8ZM15 11A1.5 1.5 0 1 0 18 11A1.5 1.5 0 1 0 15 11ZM18 8A1 1 0 1 0 20 8A1 1 0 1 0 18 8Z',
    map:'M2 4L8 2V19L2 21ZM9 2L15 5V22L9 19ZM16 5L22 3V20L16 22Z',
    list:'M3 4H21V7H3ZM3 11H21V14H3ZM3 18H21V21H3Z',
    trophy:'M6 2H18V5H23Q23 14 16 14L13 16V19H18V22H6V19H11V16L8 14Q1 14 1 5H6ZM6 7H3Q3 11 7 12ZM18 7L17 12Q21 11 21 7Z'
  };
  const icon=k=>'<svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
  const mix=(a,b,t)=>a+(b-a)*t;
  const mul=(col,m)=>'#'+col.slice(1).match(/../g).map(v=>Math.min(255,Math.round(parseInt(v,16)*m)).toString(16).padStart(2,'0')).join('');
  const frac=n=>n-Math.floor(n);
  // Deterministic scenery only. It never consumes a game draw.
  const noise=i=>frac(Math.sin(i*78.233+43.51)*43758.545);
  let ctx,u=90,ca,sa,tilt,up,angle=.26,cache,cacheKey='',mill,anchors=[];
  function camera(a){ca=Math.cos(a);sa=Math.sin(a);tilt=.661;up=Math.sqrt(1-tilt*tilt)}
  const proj=(x,z,y=0)=>[(ca*x-sa*z)*u,((sa*x+ca*z)*tilt-y*up)*u];
  const depth=(x,z)=>sa*x+ca*z;
  function polygon(points,fill,stroke,line=.01){
    ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
    ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line*u;ctx.stroke()}
  }
  function oval(x,z,y,w,d,color,rot=0){
    const [a,b]=proj(x,z,y);
    ctx.beginPath();ctx.ellipse(a,b,w*u,d*u,rot,0,TAU);ctx.fillStyle=color;ctx.fill();
  }
  function shadow(x,z,r,base=.01){
    oval(x+.12*r,z+.12*r,base,r*1.22,r*.61,'#214f4725');
    oval(x,z,base,r*.89,r*.44,'#264d5530');
  }
  function face(x,z,y,w,h,c){
    const [a,b]=proj(x,z,y);
    const g=ctx.createRadialGradient(a-w*u*.31,b-h*u*.52,w*u*.08,a,b,Math.max(w,h)*u*1.06);
    g.addColorStop(0,mul(c,1.14));g.addColorStop(.55,c);g.addColorStop(.94,mul(c,.82));g.addColorStop(1,mul(c,.76));
    oval(x,z,y,w,h,g);
  }
  function block(x,z,y,w,d,h,c,roof=mul(c,1.09)){
    const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2;
    const pts=[[a,l],[b,l],[b,r],[a,r]],top=pts.map(([x,z])=>proj(x,z,y+h)),bottom=pts.map(([x,z])=>proj(x,z,y));
    const side=sa>=0?1:3,next=(side+1)%4;
    polygon([top[side],top[next],bottom[next],bottom[side]],mul(c,.77));
    polygon([top[2],top[3],bottom[3],bottom[2]],c);
    polygon(top,roof);
  }
  function tube(x,z,y,r,h,c,t=r,N=18){
    const ring=(w,y)=>Array.from({length:N},(_,i)=>proj(x+w*Math.cos(i*TAU/N),z+w*Math.sin(i*TAU/N),y));
    const bot=ring(r,y),top=ring(t,y+h);
    for(let i=0;i<N;i++){
      const a=(i+.5)*TAU/N,b=(i+1)%N;
      if(Math.sin(a+Math.atan2(sa,ca))<0)continue;
      const f=mul(c,.91-.16*Math.cos(a));
      polygon([bot[i],bot[b],top[b],top[i]],f,f,.007);
    }
    if(t)polygon(top,mul(c,1.08));
  }
  function tree(x,z,r,i,bio){
    const snow=bio===6;
    const col=(bio===4||bio===5?['#eb7041','#f8b34d','#e99435']:['#22aa76','#65c94c','#36bb86','#8bd451','#ff98b9'])[i%(bio===0||bio===3?5:3)];
    shadow(x,z,.49*r);tube(x,z,0,.105*r,.65*r,'#a56540',.072*r,7);
    if(i%3===1||snow){
      for(let j=0;j<3;j++)tube(x,z,(.41+j*.33)*r,(.52-.075*j)*r,.72*r,snow&&j>0?'#f4fcff':mul(col,.9+.08*j),.014,10);
    }else{
      face(x,z,.95*r,.48*r,.52*r,col);
      face(x-.23*r,z+.1*r,.85*r,.32*r,.32*r,col);
      face(x+.23*r,z+.09*r,.89*r,.31*r,.34*r,col);
      face(x+.02*r,z+.015*r,1.22*r,.38*r,.38*r,mul(col,1.04));
      oval(x-.13*r,z+.26*r,1.52*r,.082*r,.044*r,'#ffffff76',-.5);
    }
  }
  function house(x,z,s,i,bio){
    const c=['#ef5252','#1e9bbf','#f6933d','#df5579','#497ec6'][i%5],snow=bio===6;
    const tall=(bio===2||bio===3||bio===5)&&i%2===1, h=(tall?1.7+.56*(i%3):.82)*s;
    shadow(x,z,s*.92);
    block(x,z,0,1.38*s,1.05*s,h,'#ffefcd');
    if(tall){
      block(x,z,h,1.48*s,1.15*s,.15*s,c);
      block(x+.24*s,z,h+.15*s,.45*s,.5*s,.27*s,'#b6ced9');
    }else{
      for(const sign of [-1,1]){
        const e=x+sign*.85*s;
        const pts=[[e,z-.69*s,h],[e,z+.69*s,h],[x,z+.69*s,h+.64*s],[x,z-.69*s,h+.64*s]];
        if(sign===-1)polygon([proj(x-.82*s,z+.63*s,h),proj(x+.82*s,z+.63*s,h),proj(x,z+.63*s,h+.66*s)],'#fff8e7');
        polygon(pts.map(q=>proj(...q)),snow?'#fbffff':mul(c,sign===1?.87:1.05));
      }
      block(x+.37*s,z-.32*s,h+.28*s,.24*s,.26*s,.49*s,'#bd6042');
      block(x+.37*s,z-.32*s,h+.77*s,.29*s,.3*s,.07*s,'#fff3d4');
      const [a,b]=proj(x,z+.68*s,h+.21*s);
      ctx.beginPath();ctx.arc(a,b,.116*s*u,0,TAU);ctx.fillStyle='#497493';ctx.fill();
    }
    for(let k=0;k<(tall?Math.floor(h/s/.53):1);k++)for(let j=-1;j<=1;j++){
      const door=!k&&!j;
      block(x+j*.44*s,z+.542*s,(door?.01:.29+k*.52)*s,.26*s,.04*s,(door?.58:.28)*s,door?c:'#4e9fbd');
      if(!door)block(x+j*.44*s,z+.572*s,(.29+k*.52)*s,.032*s,.025*s,.28*s,'#ffffee');
    }
    if(i%2===0)for(let k=0;k<7;k++)block(x+(k-3)*.195*s,z+.65*s,.63*s,.2*s,.4*s,.13*s,k%2?'#fff2d5':c);
  }
  function tower(x,z,s,wind){
    shadow(x,z,.85*s);
    for(let i=0;i<4;i++)tube(x,z,i*.63*s,(.7-.085*i)*s,.64*s,wind||i%2?'#fff3da':'#ec4844',(.7-.085*(i+1))*s,16);
    tube(x,z,2.52*s,.58*s,.13*s,'#385270');
    if(!wind)tube(x,z,2.65*s,.35*s,.52*s,'#ffc94a');
    tube(x,z,(wind?2.65:3.17)*s,.64*s,.56*s,'#de454c',.01);
    block(x,z+.64*s,0,.32*s,.09*s,.62*s,'#834332');
    if(wind)mill=[x,z+.72*s,2.28*s,s];
    else anchors.push([x,z,2.92*s]);
  }
  const ink=new Map();
  function stamp(shape,x,y,size,color='#fff',height=.84){
    if(!ink.has(shape))ink.set(shape,new Path2D(paths[shape]));
    ctx.save();ctx.translate(x,y);ctx.scale(size/24,size*height/24);ctx.translate(-12,-12);
    ctx.fillStyle=color;ctx.fill(ink.get(shape),'evenodd');ctx.restore();
  }
  function plaque(x,y,w,h,col,outline,r){
    ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,r);
    ctx.fillStyle=col;ctx.fill();
    if(outline){ctx.lineWidth=u*.038;ctx.strokeStyle=outline;ctx.stroke()}
  }
  // The same symbols and mandatory-stop rule are used by the dock, map and actual moves.
  function chip(x,z,k,start,age,kind){
    const id=branch==='summit'?L.cape[k]:start+k,t=kind||L.tile(id,age,branch);
    const [,shape,col]=D.types[t]||['','flag',t==='goal'?'#de3460':'#1689bb'];
    const big=L.mandatory(t),gold=t==='pay'||t==='cash',radius=big?.95:gold?.717:.605;
    const height=big?.36:gold?.285:.18;
    const [a,b]=proj(x,z,height),r=u*radius,ry=r*tilt;
    ctx.save();
    const badge=['all','show','find','work','market','learn','home','gift'].includes(t);
    const pad=(y,s,c)=>{
      ctx.fillStyle=c;ctx.beginPath();
      if(badge)ctx.roundRect(a-r*s,b+y-ry*s,2*r*s,2*ry*s,ry*.54*s);
      else ctx.ellipse(a,b+y,r*s,ry*s,0,0,TAU);
      ctx.fill();
    };
    pad(height*u*up+u*.052,1.045,'#31433544');
    pad(height*u*up,1,gold?'#104884':big?'#af2032':mul(col,.65));
    pad(height*u*up*.55,1,gold?'#1587d9':big?'#f74249':'#deccb0');
    pad(0,1,big?'#e9383f':gold?'#0866bc':'#fffdf3');
    pad(0,big?.938:.91,big?'#fffcdb':gold?'#3eaeff':'#ffffff');
    const grad=ctx.createLinearGradient(0,b-ry,0,b+ry);
    const colors=gold?['#79f2ff','#219ae8','#145cc1']:[mul(col,1.18),col,mul(col,.9)];
    colors.forEach((c,i)=>grad.addColorStop(i*.5,c));
    pad(0,big?.861:.842,grad);
    if(gold){
      ctx.lineWidth=r*.045;ctx.strokeStyle='#ffe58a';ctx.beginPath();ctx.ellipse(a,b,r*.71,ry*.71,0,0,TAU);ctx.stroke();
      ctx.beginPath();ctx.ellipse(a,b,r*.755,ry*.755,0,PI*1.04,PI*1.58);ctx.strokeStyle='#fffbd4';ctx.lineWidth=r*.077;ctx.stroke();
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 '+Math.round(r*1.18)+'px Arial,sans-serif';
      ctx.fillStyle='#134078';ctx.fillText('¥',a,b+r*.11);ctx.fillStyle='#fff688';ctx.fillText('¥',a,b+r*.04);
      stamp('star',a+r*.62,b-ry*.6,r*.47,'#fffef1',1);
    }else{
      stamp(shape,a,b+u*.04,r*1.11,'#192f5a35');
      stamp(shape,a,b,r*1.11);
    }
    if(big||t==='start'){
      const label=t==='goal'?'GOAL':t==='start'?'START':'STOP';
      const y=b+ry*.98;
      plaque(a,y,r*1.44,r*.424,t==='start'?'#16467e':'#dc263d','#fff',r*.14);
      ctx.font='900 '+Math.round(r*.333)+'px Arial,sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white';
      ctx.fillText(label,a,y+r*.023);
    }else if(t==='all'){
      plaque(a,b+ry*.82,r*.98,r*.39,'#b72640',null,r*.12);
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 '+r*.33+'px Arial';ctx.fillStyle='white';ctx.fillText('ALL',a,b+ry*.84);
    }
    ctx.restore();
  }
  function terrain(bio){
    const pts=Array.from({length:126},(_,i)=>{
      const t=TAU*i/126,f=1+.033*Math.cos(7*t)+.019*Math.sin(13*t);
      const shape=a=>Math.sign(a)*Math.pow(Math.abs(a),.68);
      return [9.36*shape(Math.cos(t))*f,6.38*shape(Math.sin(t))*f];
    });
    for(const [y,r,c] of [[-1.18,1.105,'#72e6df'],[-1.13,1.075,'#d6ffef'],[-1.08,1.055,'#dfae63'],[-.85,1.05,'#ffdf9d'],[-.48,1.025,'#fff0bd'],[-.44,.997,'#75ae4c'],[-.11,.994,'#79bc50'],[0,1,D.regions[bio][1]]]){
      polygon(pts.map(([x,z])=>proj(x*r,z*r,y)),c);
    }
    for(let i=0;i<540;i++){
      const x=noise(i+11)*18-9,z=noise(i+1291)*12-6;
      if((x/8.85)**4+(z/6)**4>1)continue;
      oval(x,z,.006,.035+noise(i)*.12,.04,i%3?'#fff6b740':'#1d99642c');
      if(i%6===1){
        for(let j=0;j<3;j++)oval(x+.10*Math.cos(j*2),z+.13*Math.sin(j*2),.053,.055,.054,['#fff','#ff8298','#ffe94d'][j]);
      }
    }
    ctx.lineJoin='round';ctx.lineCap='round';
    for(const [w,c] of [[1.23,'#41713040'],[1.16,'#fff2cf'],[.92,'#e9c08b'],[.78,branch==='summit'?'#bd74e5':'#ffda96']]){
      ctx.beginPath();route.forEach(([x,z],i)=>i?ctx.lineTo(...proj(x,z,.02)):ctx.moveTo(...proj(x,z,.02)));
      ctx.lineWidth=w*u;ctx.strokeStyle=c;ctx.stroke();
    }
  }
  function build(start,age){
    const bio=Math.min(7,Math.floor(start/31*8/14));
    u=88;cache=document.createElement('canvas');cache.width=2160;cache.height=1750;
    ctx=cache.getContext('2d');ctx.translate(cache.width/2,cache.height/2);
    camera(angle);mill=null;anchors=[];terrain(bio);
    const objs=[];
    const add=(x,z,fn)=>objs.push({z:depth(x,z),fn});
    const houses=[[-5.2,1.39,.94],[-3.35,1.55,.78],[3.45,1.36,.85],[5.07,1.1,.9],[-4.7,-2.09,.8],[-2.91,-1.91,.78],[.98,-1.85,1.08],[2.72,-2.59,.7],[-2.02,-5.06,.92],[.06,-5.17,1.05],[2.07,-5.49,.82],[5.41,-5.26,.84],[-7.82,.52,.94]];
    houses.forEach(([x,z,s],i)=>{if(!route.some(([a,b])=>Math.hypot(a-x,b-z)<1.01))add(x,z,()=>house(x,z,s,i,bio))});
    add(-.63,1.72,()=>tower(-.63,1.72,.86,true));
    add(7.62,-2.82,()=>tower(7.62,-2.82,1.09,false));
    const grown=[];
    for(let i=0;i<380;i++){
      const x=(noise(i*3+7)-.5)*18,z=(noise(i*2+409)-.5)*11.9;
      if((x/9)**4+(z/6.05)**4>.91||Math.hypot(x+.63,z-1.72)<1.52||Math.hypot(x-7.62,z+2.82)<1.41)continue;
      if(route.some(([a,b])=>Math.hypot(a-x,b-z)<1.09)||houses.some(([a,b])=>Math.hypot(a-x,b-z)<1.11)||grown.some(([a,b])=>Math.hypot(a-x,b-z)<.69))continue;
      grown.push([x,z]);add(x,z,()=>tree(x,z,(.53+noise(i+2)*.54)*(z>4?.66:1),i,bio));
    }
    route.forEach(([x,z],k)=>add(x,z,()=>chip(x,z,k,start,age)));
    objs.sort((a,b)=>a.z-b.z).forEach(o=>o.fn());
  }
  const position=(v,start)=>{const k=Math.min(route.length-1,Math.max(0,v-start)),i=Math.floor(k);return route[i].map((n,j)=>mix(n,route[Math.min(route.length-1,i+1)][j],k-i))};
  function car(x,z,c,i,hop,scale=1,passengers=null){
    ctx.save();const [a,b]=proj(x,z,.25);ctx.translate(a,b);ctx.scale(scale,scale);
    shadow(0,0,.61,0);ctx.translate(0,-hop*u);
    for(const a of [-1,1])for(const b of [-1,1]){
      face(a*.425,b*.29,.18,.164,.167,'#233149');
      if(b>0)oval(a*.425,b*.29+.088,.19,.072,.072,'#b6d1df');
    }
    block(0,0,.16,1.02,.76,.255,c);
    block(0,.39,.17,.81,.08,.105,'#fff4da');
    for(const j of [-1,1])face(.35*j,.418,.334,.086,.073,'#fff3b3');
    block(0,-.06,.415,.86,.48,.135,c);
    const model=passengers?.car;
    if(model===1||model===3){
      block(0,-.5,.21,1.05,.63,model===1?.43:.9,'#fff6cf');
      block(0,-.48,.51,.87,.64,model===1?.2:.32,'#459abb');
      if(model===3)block(0,-.45,1.12,1.15,.7,.13,c);
    }
    if(model===2){block(0,.43,.16,1.27,.4,.15,c);block(0,-.4,.42,1.34,.13,.09,'#282844');block(0,.53,.32,.14,.32,.01,'#fff')}
    if(passengers?.petAt&&passengers.age-passengers.petAt<=14){
      face(.58,.18,.68,.19,.16,'#c07b43');
      for(const j of [-1,1]){face(.58+j*.16,.19,.72,.06,.13,'#7a482f');oval(.58+j*.061,.33,.7,.024,.029,'#2a2234')}
    }
    if(passengers?.married){
      const family=[D.partners[passengers.partner][3],...passengers.children.filter((_,n)=>passengers.age-passengers.kids[n]<18).map(k=>k.id)];
      for(let n=family.length-1;n>=0;n--){
        const a=(n%2?1:-1)*(n<2?.39:.53),z=n<2?-.26:-.56;
        block(a,z,.29,.41,.6,.24,c);
        face(a,z,.76,.202,.2,'#ffd19b');
        face(a,z-.019,.91,.21,.116,D.colors[family[n]]);
        for(const j of [-1,1])oval(a+j*.066,z+.195,.76,.021,.032,'#472d29');
      }
    }
    // Driver with a coloured cap.
    face(0,-.06,.78,.315,.315,'#ffcf99');
    for(const j of [-1,1])oval(.11*j,.196,.81,.029,.053,'#3b2e35');
    face(0,-.088,1.004,.355,.21,c);
    oval(.014,.195,1.084,.36,.094,mul(c,1.14));
    face(0,-.087,1.24,.068,.06,'#fffef1');
    ctx.restore();
  }
  function sea(w,h,t){
    const grad=ctx.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#199bce');grad.addColorStop(.63,'#31c7dd');grad.addColorStop(1,'#0cadce');
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    for(let i=0;i<240;i++){
      const x=((noise(i)*w+t*(2+i%5))%(w+40))-20,y=h*noise(i+822);
      ctx.fillStyle=i%3?'#caffff42':'#077db826';
      ctx.beginPath();ctx.ellipse(x,y,3+noise(i+5)*13,1.8+.6*Math.cos(t+i),0,0,TAU);ctx.fill();
    }
  }
  function boat(x,z,s,t){
    ctx.save();ctx.translate(...proj(x,z,-.75));ctx.scale(s,s);
    ctx.rotate(Math.sin(t)*.06);
    oval(0,0,0,1.04,.3,'#ffffff88');
    polygon([[-.85*u,-.21*u],[.88*u,-.21*u],[.56*u,.1*u],[-.63*u,.1*u]],'#a74c39');
    polygon([[-.04*u,-.29*u],[-.04*u,-1.51*u],[-.71*u,-.29*u]],'#fff9e7');
    polygon([[.04*u,-.29*u],[.04*u,-1.29*u],[.72*u,-.29*u]],'#ff735c');
    ctx.restore();
  }
  function balloon(x,y,r,t){
    ctx.save();ctx.translate(x,y+Math.sin(t*1.1)*r*.13);ctx.rotate(.1*Math.cos(t));
    ctx.strokeStyle='#915545';ctx.lineWidth=r*.045;
    for(const j of [-1,1]){ctx.beginPath();ctx.moveTo(j*r*.51,r*.66);ctx.lineTo(j*r*.27,r*1.57);ctx.stroke()}
    ctx.fillStyle='#bf7043';ctx.fillRect(-.33*r,1.39*r,.66*r,.42*r);
    ctx.fillStyle='#ffca55';ctx.fillRect(-.37*r,1.39*r,.74*r,.13*r);
    for(const [k,c] of [[1,'#ee4b51'],[.75,'#ffe8ac'],[.37,'#ff5546']]){
      ctx.beginPath();ctx.ellipse(0,0,k*r,r*1.04,0,0,TAU);ctx.fillStyle=c;ctx.fill();
    }
    ctx.restore();
  }
  const A=Island;
  const region=v=>Math.max(0,Math.min(D.regions.length-1,Math.floor(v/24)));
  const biome=v=>[0,1,0,1,2,3,0,4,1,2,4,5,3,6,6,1,5,7,7][region(v)];
  const inside=([x,y])=>A.coast.reduce((flag,[a,b],i)=>{
    const [c,d]=A.coast[(i+1)%A.coast.length];
    return (y>b)!==(y>d)&&x<a+(c-a)*(y-b)/(d-b)?!flag:flag;
  },false);
  const scenery=[];
  function grow(){
    // Keep a clear space around every route, including the two unused choices.
    const plots=new Map();
    const key=(x,z)=>Math.floor(x/5)+100*Math.floor(z/5);
    const occupy=(x,z,r)=>{
      const k=key(x,z);if(!plots.has(k))plots.set(k,[]);plots.get(k).push([x,z,r]);
    };
    for(const {pt:[x,z],v} of A.tiles){
      occupy(x,z,v%24===0||v===420||v===434?1.1:.74);
      occupy(x,z+1.13,.72);
    }
    for(const [x,z,r] of A.hills)occupy(x,z,r);
    for(const [x,z] of A.sites)occupy(x,z,1.59);
    for(let j=0;j<7500;j++){
      const x=noise(179+j*3)*152-3,z=noise(180+j*3)*111-17,k=key(x,z);
      const dwelling=j%6===1,size=dwelling?.71+noise(j)*.33:.48+noise(j)*.66;
      const reach=dwelling?size*1.13:.59*size;
      if([0,-100,100].some(a=>[-1,0,1].some(b=>plots.get(k+a+b)?.some(([X,Z,R])=>(X-x)**2+(Z-z)**2<(reach+R+.18)**2))))continue;
      if(A.lakes.some(([a,b,w,h])=>((x-a)/(w+reach+.45))**2+((z-b)/(h+reach+.45))**2<1)||!inside([x,z]))continue;
      let n=0,d=1e6;
      A.places.forEach(([a,b],i)=>{const r=(a-x)**2+(b-z)**2;if(r<d){d=r;n=i}});
      scenery.push([x,z,size,j,biome(n*24),dwelling]);occupy(x,z,reach);
    }
  }
  function mountain(x,z,r,i){
    const b=biome(i*24),colors=b===6?['#5a98ae','#a5c6e4']:b===4||b===5?['#bc734b','#e6a36d']:['#3c9d77','#6bc47c'];
    shadow(x,z,r*.85);
    for(const [dx,dz,size] of [[-.46,-.18,.53],[.36,-.12,.61],[0,.1,.83]]){
      const a=x+r*dx,b=z+r*dz,s=r*size;
      tube(a,b,0,s*.85,s*.89,colors[0],s*.385,10);
      tube(a,b,s*.89,s*.385,s*.32,colors[1],s*.2,10);
      tube(a,b,s*1.21,s*.211,s*.31,'#fffdf8',s*.062,10);
      for(let j=0;j<5;j++){
        const f=(j+1)*TAU/6;
        face(a+s*.71*Math.cos(f),b+s*.71*Math.sin(f),s*.14,s*.21,s*.17,colors[1]);
      }
    }
  }
  function lake(x,z,rx,rz,id){
    const outline=(scale,level)=>Array.from({length:64},(_,i)=>{
      const a=i*TAU/64,r=scale*(1+.064*Math.sin(3*a+id)+.054*Math.cos(5*a+id));
      return proj(x+rx*r*Math.cos(a),z+rz*r*Math.sin(a),level);
    });
    polygon(outline(1.07,0),'#6fb065');
    polygon(outline(1.027,0),'#ffeca8');
    polygon(outline(.986,0),'#b17846');
    polygon(outline(.962,-.061),'#e0ffff');
    polygon(outline(.918,-.081),'#5ee5d5');
    const [a,b]=proj(x,z),g=ctx.createRadialGradient(a,b,0,a,b,rx*u);
    g.addColorStop(0,'#078dcb');g.addColorStop(.73,'#16bcdb');g.addColorStop(1,'#73ece5');
    polygon(outline(.855,-.09),g);
    for(let j=0;j<55;j++){
      const k=id*200+j,ang=noise(k)*TAU,r=.84*Math.sqrt(noise(k+100));
      oval(x+rx*r*Math.cos(ang),z+rz*r*Math.sin(ang),-.045,.08+.21*noise(k+290),.025,j%3?'#fff8':'#147bbb66');
    }
    for(let j=0;j<7;j++){
      const a=id*2+j*.15,x1=x+rx*Math.sin(a)*.97,z1=z+rz*Math.cos(a)*.97;
      face(x1,z1,.1,.13+noise(j)*.17,.15,j%3?'#8a998d':'#606f78');
    }
  }
  function landmark(x,z,i){
    const r=region(i);
    if([0,1,11].includes(r)){tower(x,z,.92,true);return}
    if([3,7,9,15,16,17,18].includes(r)){tower(x,z,.92,false);return}
    if(r===2||r===12){
      for(const j of [-1,1]){
        block(x+1.34*j,z,0,1.85,1.24,1.38,'#f6dfbd');
        block(x+1.34*j,z,1.38,2,1.36,.21,'#437bc3');
        for(let k=0;k<3;k++)for(let row=0;row<2;row++)
          block(x+1.34*j+.5*(k-1),z+.64,.23+row*.61,.31,.08,.32,'#48a5c1');
      }
      block(x,z,.01,1.11,1.49,2.38,'#ffefdb');
      block(x,z+.76,0,.64,.08,.71,'#aa6254');
      tube(x,z,2.35,.96,.67,'#de5c58',.01,4);
      oval(x,z+.8,1.88,.36,.36,'#385588');oval(x,z+.8,1.88,.3,.3,'#fffcec');
      const [a,b]=proj(x,z+.8,1.88);
      ctx.strokeStyle='#194066';ctx.lineWidth=.04*u;ctx.beginPath();ctx.moveTo(a,b-u*.23);ctx.lineTo(a,b);ctx.lineTo(a+u*.17,b);ctx.stroke();
    }else if(r===13||r===14||r===8){
      tube(x,z,0,1.95,2.56,r===8?'#708c57':'#6588ad',.62,9);
      tube(x,z,2.51,.7,1.22,'#fffffe',.01,9);
    }else{
      house(x,z,1.18,3,biome(i));house(x+1.6,z+.5,.88,1,biome(i));
    }
  }
  function theme(x,z,k){
    if(k===0){landmark(x,z,52);return}
    if(k===1||k===3){
      for(let i=-1;i<=1;i++){
        const h=i?1.5:2.42;
        block(x+i,z,0,.92,.9,h,k===1?'#6195bd':'#b476dd');
        for(let a=.24;a<h-.12;a+=.45)block(x+i,z+.46,a,.7,.02,.24,'#b7edfd');
      }
      if(k===3){tube(x,z,2.42,.08,.83,'#f6785e');face(x,z,3.25,.24,.22,'#fff2ab')}
    }else if(k===2){
      tube(x,z,0,1.53,2.14,'#8e6463',.47,9);tube(x,z,2.14,.49,.14,'#fc6234',.4);
      for(let j=0;j<3;j++)face(x+j*.17,z,2.68+j*.51,.22+j*.099,.26,'#f0ece2');
      for(let j=0;j<3;j++)tube(x+1.7+j*.5,z,.02,.19,.63+.18*j,'#e5cd92');
    }else if(k===4){
      shadow(x,z,1.14);
      block(x,z,1.42,.48,3.1,.42,'#fffdf6');face(x,z+1.5,1.65,.23,.22,'#39abd0');
      block(x,z,1.45,3.62,.67,.1,'#f95b69');block(x,z-1.24,1.49,1.54,.43,.19,'#fffefd');block(x,z-1.36,1.77,.13,.53,.58,'#f95b69');
    }else{
      const [a,b]=proj(x,z,1.31);
      ctx.save();ctx.translate(a,b);
      ctx.strokeStyle='#ff647d';ctx.lineWidth=.087*u;
      ctx.beginPath();ctx.arc(0,0,1.15*u,0,TAU);ctx.stroke();
      for(let j=0;j<8;j++){
        const dx=Math.cos(j*TAU/8)*u*1.13,dy=Math.sin(j*TAU/8)*u*1.13;
        ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(dx,dy);ctx.stroke();
        ctx.fillStyle=['#f95678','#ffdc52','#46bed2'][j%3];ctx.fillRect(dx-.18*u,dy-.18*u,.36*u,.36*u);
      }ctx.restore();
    }
  }
  let panorama,panKey='',baseU=55,center=[0,0],visibleChips=[],boats=[],spinners=[];
  const water='#149ec5';
  // Reuse projected miniatures when the camera scrolls. Rebuild only for a new viewing angle.
  const miniatures=new Map();
  function miniature(x,z,size,j,b,building){
    const k=building?'house-'+(b===6?'snow':[2,3,5].includes(b)?'city':'town')+'-'+(j%30):
      'tree-'+(b===6?'snow':b===4||b===5?'red':b===0||b===3?'pink':'green')+'-'+(j%15);
    let pic=miniatures.get(k);
    if(!pic){
      pic=document.createElement('canvas');pic.width=168;pic.height=272;
      const old=ctx,saveU=u;
      ctx=pic.getContext('2d');u=64;ctx.translate(84,214);ctx.lineJoin='round';
      if(building)house(0,0,1,j,b);else tree(0,0,1,j,b);
      u=saveU;ctx=old;
      miniatures.set(k,pic);
    }
    const [a,c]=proj(x,z),f=u*size/64;
    ctx.drawImage(pic,a-84*f,c-214*f,168*f,272*f);
  }
  function paintLand(p,anchor,wide,players){
    if(!scenery.length)grow();
    baseU=wide?33:64;center=anchor;u=baseU;
    if(!panorama)panorama=document.createElement('canvas');
    panorama.width=wide?2640:2688;panorama.height=wide?1660:1800;
    ctx=panorama.getContext('2d');
    camera(angle>0?.185:-.23);
    const [ax,ay]=proj(...center);
    ctx.translate(panorama.width/2-ax,panorama.height/2-ay);
    const inView=(x,z,margin=0)=>{
      const [px,py]=proj(x,z);
      return Math.abs(px-ax)<panorama.width/2+margin*u&&Math.abs(py-ay)<panorama.height/2+margin*u;
    };
    ctx.lineJoin='round';ctx.lineCap='round';mill=null;anchors=[];spinners=[];boats=[];branch='';
    const shore=A.coast.map(pt=>proj(...pt));
    for(const [y,d,col] of [[-.88,1.62,'#7de4e1'],[-.78,1.12,'#d9ffff'],[-.67,.92,'#ce9256'],[-.36,.86,'#ffdd8b'],[-.2,.35,'#fff1b2'],[-.125,.03,'#5d9e63'],[0,0,'#a3d96f']]){
      polygon(shore.map(([x,z])=>[x,z-y*u*up]),col,d?col:null,d);
    }
    ctx.save();ctx.clip();
    // Irregular fields blend neighbouring climates without dividing the island into strips.
    for(let i=0;i<18;i++){
      const color=D.regions[i][1],pts=A.main.slice(i*24,i*24+25);
      if(!pts.some(pt=>inView(...pt,12)))continue;
      ctx.beginPath();
      pts.forEach((pt,k)=>{const [x,y]=proj(...pt);if(!k)ctx.moveTo(x,y);else ctx.lineTo(x,y)});
      for(const [width,alpha] of [[17,.23],[13,.39],[10,.47],[8,.52]]){
        ctx.strokeStyle=color;ctx.lineWidth=width*u;ctx.globalAlpha=alpha;ctx.stroke();
      }
      ctx.globalAlpha=1;
    }
    const [cx,cz]=center;
    const span=wide?51:29;
    for(let x=Math.floor(cx-span);x<=cx+span;x++)for(let z=Math.floor(cz-span);z<=cz+span;z++){
      if(!inView(x,z,1))continue;
      const k=20000+x*190+z,a=x+noise(k),b=z+noise(k+100);
      if(k%4===0)oval(a,b,.002,.35+.36*noise(k),.21,'#f8ffae31');
      oval(a,b,.01,.091+.105*noise(k+100),.057,k%3?'#fff4b451':'#286c3e2c');
      if(k%12===0)for(let f=0;f<5;f++)oval(a+.096*f,b+.114*Math.sin(f*2),.024,.057,.057,['#fff','#ffba2a','#ff7291','#fff','#f06686'][f]);
    }
    ctx.restore();
    for(const [x,z,w,h,i] of A.lakes)if(inView(x,z,8)){
      lake(x,z,w,h,i);boats.push([x,z,Math.min(1,w*.24),i]);
    }
    const objs=[],add=(x,z,fn)=>objs.push({d:depth(x,z),fn});
    const homes=[];
    for(const q of players){
      if(!q.home||q.houseAt==null)continue;
      const pt=A.point(q,q.houseAt);
      if(!pt||!inView(...pt,6))continue;
      let spot,dist=Infinity;
      for(const node of scenery){
        if(homes.some(h=>A.distance(node,h)<1.94))continue;
        const d=A.distance(pt,node)+(node[5]?0:1);
        if(d<dist){spot=node;dist=d}
      }
      if(!spot)continue;
      const [x,z]=spot;homes.push(spot);
      add(x,z,()=>{
        const s=.72+q.home*.145;house(x,z,s,q.id,0);
        const [a,b]=proj(x,z,s*1.8);plaque(a,b,.76*u,.43*u,D.colors[q.id],'#fff',.21*u);
        ctx.fillStyle='#fff';ctx.font='900 '+u*.29+'px sans-serif';ctx.textAlign='center';ctx.fillText('P'+(q.id+1),a,b+.105*u);
      });
    }
    for(const n of scenery){
      const [x,z,s,j,b,houseHere]=n;
      if(!inView(x,z,3)||homes.some(h=>A.distance(n,h)<1.56))continue;
      add(x,z,()=>miniature(x,z,s,j,b,houseHere));
    }
    for(const [x,z,r,i] of A.hills)if(inView(x,z,r+3))add(x,z,()=>mountain(x,z,r,i));
    for(const [x,z,kind,i] of A.sites)if(inView(x,z,4))add(x,z,()=>{
      mill=null;
      if(kind==='theme')theme(x,z,L.forks.indexOf(24*i));else if(kind==='wheel')theme(x,z,5);else landmark(x,z,i*24);
      if(mill)spinners.push(mill);
    });
    objs.sort((a,b)=>a.d-b.d).forEach(o=>o.fn());
    const routes=A.paths.filter(([pts])=>pts.some(pt=>inView(...pt,3)));
    for(const [width,color] of [[1.19,'#77582f77'],[1.09,'#fff9dc'],[.84,null]]){
      for(const [pts,tint] of routes){
        ctx.strokeStyle=color||tint;ctx.lineWidth=u*width;
        ctx.beginPath();pts.forEach(([x,z],i)=>i?ctx.lineTo(...proj(x,z,.053)):ctx.moveTo(...proj(x,z,.053)));ctx.stroke();
      }
    }
    visibleChips=[];
    for(const {pt,v,lane} of A.tiles)if(inView(...pt,1.5)){
      if(v<408&&v%(p.stride||1))continue;
      const kind=L.tileFor({...p,route:lane===3?'summit':''},v,L.ageAt(p,v),lane);
      visibleChips.push({pt,v,lane,kind});
    }
    visibleChips.sort((a,b)=>depth(...a.pt)-depth(...b.pt));
    for(const {pt,v,kind} of visibleChips)chip(...pt,0,v,p.age+1,kind);
  }
  function chevron(pt,next,t,size){
    const [a,b]=proj(...pt,.18),[x,y]=proj(...next,.18),d=Math.atan2(y-b,x-a);
    const s=u*size;
    ctx.save();ctx.translate(mix(a,x,t),mix(b,y,t));ctx.rotate(d);
    ctx.beginPath();ctx.moveTo(-s*.54,-s);ctx.lineTo(s*.4,0);ctx.lineTo(-s*.54,s);
    ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle='#75450988';ctx.lineWidth=s*.95;ctx.stroke();ctx.lineWidth=s*.62;ctx.strokeStyle='#fff';ctx.stroke();ctx.restore();
  }
  function adventure(canvas,s,walk,t,w,h,ratio){
    const p=L.player(s),choose=s.card?.grid==='roads',wide=overview||choose;
    const from=walk?.from??p.pos,to=walk?.to??from,r=walk?.frac??0;
    const smooth=to-from>1&&p.route!=='summit',n=smooth?from+r*(to-from):from;
    const origin=A.point(p,Math.floor(n)),dest=A.point(p,smooth?Math.ceil(n):to);
    const [x,z]=origin.map((v,i)=>mix(v,dest[i],smooth?n%1:r));
    const stop=choose?A.main[p.pos+12]:null;
    const focus=choose?[(x+stop[0])/2,(z+stop[1])/2]:[x,z];
    const anchor=panKey&&A.distance(focus,center)<(wide?8:5.25)?center:focus.map(v=>Math.round(v/4)*4);
    const key=[...anchor,angle,p.pos,p.age,p.turns,p.stride,L.lifeStage(p.age+1),p.age+1===19,p.track==='college'&&p.age+1<22,s.players.map(q=>q.home+'@'+q.houseAt+'@'+L.activePath(q,q.houseAt)?.lane).join(','),wide].join('/');
    if(panKey!==key){panKey=key;paintLand(p,anchor,wide,s.players)}
    camera(angle>0?.185:-.23);
    ctx=canvas.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);sea(w,h,t);
    u=wide?Math.min(w/30,h/18):Math.min(w/18.1,h/11.35);
    u=Math.max(u,w/(wide?58:31),h/(wide?34:21));
    const ahead=A.point(p,L.trail(p,3).at(-1)??from);
    const look=proj(...ahead),here=proj(...A.point(p,p.pos));
    const clamp=v=>Math.max(-1,Math.min(1,v));
    let left=w*(.49-.055*clamp((look[0]-here[0])/u/4)),top=h*(.46-.055*clamp((look[1]-here[1])/u/3));
    if(choose){
      const lanes=visibleChips.filter(c=>c.v>=p.pos&&c.v<=p.pos+12);
      const projected=lanes.map(c=>proj(...c.pt).map(q=>q/u));
      const box=[0,1].map(k=>[Math.min(...projected.map(v=>v[k])),Math.max(...projected.map(v=>v[k]))]);
      const avail=w<690?h*.425:h*.475;
      u=Math.min(w*.678/(box[0][1]-box[0][0]+2.6),avail/(box[1][1]-box[1][0]+3.2));
      left=w*.523;top=h*(w<690?.325:.392);
      const [X,Y]=proj(...focus);
      left+=X-(box[0][0]+box[0][1])*u/2;
      top+=Y-(box[1][0]+box[1][1])*u/2;
    }
    const [a,b]=proj(...focus),[cx,cy]=proj(...center);
    ctx.save();ctx.translate(left-a,top-b);
    const factor=u/baseU;
    ctx.drawImage(panorama,cx-panorama.width*factor/2,cy-panorama.height*factor/2,panorama.width*factor,panorama.height*factor);
    for(const [dx,dz,size,id] of boats)boat(dx+.47*Math.cos(t*.47+id),dz-.4+.22*Math.sin(t*.35),size,t+id);
    for(const m of spinners){mill=m;blades(t)}
    if(p.route==='summit'||(p.pos>20&&Math.floor(p.age/4)%4===3)){
      ctx.save();ctx.resetTransform();ctx.fillStyle=p.route==='summit'?'#16124e48':'#3b285720';ctx.fillRect(0,0,w*ratio,h*ratio);ctx.restore();
      for(let j=0;j<52;j++)oval(x-12+noise(j)*24,z-7+noise(j+80)*15,.48,.045+.024*Math.sin(t*3+j),.06,'#fff9c4');
    }
    for(const {pt,v,kind,lane} of visibleChips){
      const side=L.activePath(p,v)?.lane,alt=v>408&&v<434;
      if(!choose&&((side!=null&&v>L.forkAt(v)&&lane!==side)||(alt&&p.route&&(lane===3)!==(p.route==='summit')))){
        oval(...pt,.19,.66,.44,'#edffff88');continue;
      }
      if(kind==='cash'||kind==='pay'||kind==='summit'||kind==='goal'){
        const [X,Y]=proj(...pt,.28);
        for(const sign of [-1,1]){
          const scale=.12+.115*Math.sin(t*4+sign+v);
          stamp('star',X+sign*u*(kind==='cash'?.57:.79),Y-u*(sign===1?.42:.25),u*scale*1.6,'#fffece',1);
        }
      }
    }
    if(!choose){
      const path=[p.pos,...L.trail(p,10)];
      for(let i=0;i<path.length-1;i++){
        const c=A.point(p,path[i]),next=A.point(p,path[i+1]);
        if(walk&&path[i]<from)continue;
        chevron(c,next,i?.515:.53+.04*Math.sin(t*5),i?.152:.246);
      }
    }
    const group={};
    for(const q of s.players){
      if(q===p||q.done)continue;
      const spot=A.point(q,q.pos);if(A.distance(spot,focus)>(wide?32:19))continue;
      const [ax,bz]=spot,key=spot.join(),j=group[key]||0;group[key]=j+1;
      car(ax+(j%3-1)*.48,bz-.59-Math.floor(j/3)*.49,D.colors[q.id],q.id,0,.46,q);
    }
    oval(x,z,.24,.79+.07*Math.sin(t*5),.55,'#fff19daa');
    car(x,z,D.colors[p.id],p.id,walk?.hop||.024*Math.sin(t*4),wide?1.12:1,p);
    if(choose){
      for(const option of s.card.options){
        const lane=option.e.lane;
        const v=p.pos+6,[X,Y]=proj(...(A.sides[lane][v]||A.main[v]),.19);
        const size=Math.min(1,w/680,u/30);
        ctx.save();ctx.translate(X,Y+Math.cos(t*3+lane)*2);ctx.scale(size,size);
        ctx.fillStyle=lane===2?'#47dfba':lane?'#ff83a9':'#ffc948';ctx.strokeStyle='#fff';ctx.lineWidth=3;
        ctx.beginPath();ctx.roundRect(-71,-17,142,34,17);ctx.fill();ctx.stroke();
        ctx.font='900 16px "Noto Sans JP",sans-serif';ctx.fillStyle='#19334c';ctx.textAlign='center';ctx.fillText(option.label,0,6);ctx.restore();
      }
    }
    ctx.restore();
    const [px,py]=proj(x,z);
    ctx.save();ctx.translate(left+px-a,top+py-b-u*1.36-8+Math.sin(t*4)*3);
    ctx.fillStyle=D.colors[p.id];ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-26,-29,52,27,12);ctx.fill();ctx.stroke();
    polygon([[-7,-3],[0,6],[7,-3]],D.colors[p.id]);
    ctx.font='900 15px "Noto Sans JP",sans-serif';ctx.fillStyle='white';ctx.textAlign='center';ctx.fillText('P'+(p.id+1),0,-10);ctx.restore();
    if(from>300&&from<355)for(let j=0;j<64;j++)oval2(w*noise(j+15)+8*Math.sin(j+t),(h*noise(j)+t*28)%(h+10));
    function oval2(x,y){ctx.fillStyle='#fffc';ctx.beginPath();ctx.arc(x,y,2,0,TAU);ctx.fill()}
  }
  function blades(t){
    ctx.save();ctx.translate(...proj(...mill));ctx.scale(u*.84,u*.78);ctx.rotate(t*.64);
    for(let i=0;i<4;i++){
      ctx.rotate(PI/2);ctx.fillStyle='#8d4f33';ctx.fillRect(-.061,0,.122,1.33);
      ctx.fillStyle='#fff6dd';ctx.fillRect(-.206,.41,.28,.86);ctx.fillStyle='#f09942';ctx.fillRect(-.206,1.09,.28,.12);
    }
    ctx.beginPath();ctx.arc(0,0,.175,0,TAU);ctx.fillStyle='#ffba39';ctx.fill();ctx.restore();
  }
  let focusX=0,focusY=0,lastKey='',overview=false;
  function atlas(canvas,s){
    const g=canvas.getContext('2d'),p=L.player(s);
    g.setTransform(canvas.width/1600,0,0,canvas.height/980,0,0);
    g.lineJoin='round';g.lineCap='round';g.textAlign='center';g.textBaseline='middle';
    const X=x=>106+x*9.6,Y=z=>158+z*8.22;
    const gradient=g.createLinearGradient(0,0,0,980);gradient.addColorStop(0,'#2aa5d6');gradient.addColorStop(1,'#0a83ba');
    g.fillStyle=gradient;g.fillRect(0,0,1600,980);
    function line(pts,color,width,area=false,off=0){
      g.beginPath();
      pts.forEach(([x,z],i)=>i?g.lineTo(X(x),Y(z)+off):g.moveTo(X(x),Y(z)+off));
      if(area){g.closePath();g.fillStyle=color;g.fill()}
      g.lineWidth=width;g.strokeStyle=color;g.stroke();
    }
    function ellipse(x,y,w,h,col){
      g.beginPath();g.ellipse(x,y,w,h,0,0,TAU);g.fillStyle=col;g.fill();
    }
    for(let k=0;k<800;k++)ellipse(noise(k)*1600,noise(k+1000)*980,4+noise(k+2000)*19,1.6,'#fff3');
    line(A.coast,'#5ee3eb',41,true,9);line(A.coast,'#fffce0',23,true,7);
    line(A.coast,'#daa256',16,true,6);line(A.coast,'#ffdb87',16,true);line(A.coast,'#96cf67',1,true);
    g.save();g.clip();
    for(let i=0;i<A.places.length;i++){
      line(A.main.slice(i*24,i*24+25),D.regions[i][1],177);
    }
    for(const [x,z,w,h] of A.lakes){
      ellipse(X(x),Y(z),10*w,8.7*h,'#fcf4b6');ellipse(X(x),Y(z),9.5*w,8.2*h,'#18b2d5');
    }
    for(const [a,b,r] of A.hills){
      const x=X(a),y=Y(b),w=r*7.5;
      g.beginPath();g.moveTo(x-w,y+w*.45);g.lineTo(x,y-w);g.lineTo(x+w,y+w*.45);g.closePath();g.fillStyle='#477864';g.fill();
      g.beginPath();g.moveTo(x-.34*w,y-.5*w);g.lineTo(x,y-w);g.lineTo(x+.34*w,y-.5*w);g.fillStyle='#fff';g.fill();
    }
    for(const [x,z,size,id] of scenery)if(id%3===0){
      ellipse(X(x),Y(z),4*size,5*size,'#418e5e90');
      ellipse(X(x),Y(z)-2,3*size,3.5*size,'#68af5f');
    }
    g.restore();
    for(const [pts] of A.paths)line(pts,'#345a62b8',16);
    for(const [pts] of A.paths)line(pts,'white',12);
    for(const [pts,color] of A.paths)line(pts,color,8);
    const driven=[];
    for(let i=0;i<=p.pos;i++)if(i>=L.ADULT||!s.adult){
      if(p.route==='summit'&&i>408&&!A.cape[i])continue;
      driven.push(A.point(p,i));
    }
    if(driven.length>1)line(driven,'#165079',6);
    for(const {pt:[x,z],v,lane} of A.tiles){
      if(v<408&&v%(p.stride||1))continue;
      const t=L.tileFor({...p,route:lane===3?'summit':''},v,L.ageAt(p,v),lane);
      if(!L.mandatory(t)&&v!==0){ellipse(X(x),Y(z),2,2,'#fff');continue}
      ellipse(X(x),Y(z),12,12,'#df3545');ellipse(X(x),Y(z),9,9,'#fff');ellipse(X(x),Y(z),6,6,'#ffb702');
    }
    function label(text,x,y,col,size){
      g.font='900 '+size+'px "Yu Gothic",sans-serif';
      const w=g.measureText(text).width+size*.93,h=size*1.47;
      x=Math.max(w/2+6,Math.min(1594-w/2,x));y=Math.max(h/2+5,Math.min(975-h/2,y));
      g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,h/2);g.fillStyle=col;g.fill();g.strokeStyle='white';g.lineWidth=4;g.stroke();
      g.fillStyle='#fff';g.fillText(text,x,y+1.5);
    }
    const start=A.main[s.adult?L.ADULT:0];
    label('スタート',X(start[0]),Y(start[1])+54,'#157555',30);
    label('ゴール',X(A.main[434][0]),Y(A.main[434][1])-59,'#c93456',30);
    const markers=[[X(start[0]),Y(start[1])+54],[X(A.main[434][0]),Y(A.main[434][1])-59]];
    for(const q of [p,...s.players.filter(v=>v!==p)]){
      const [x,z]=A.point(q,q.pos),a=X(x),b=Y(z);
      const options=[];
      for(const yOffset of [-45,45,-99,99]){
        for(const dx of [0,-82,82,-167,167])options.push([a+dx,b+yOffset]);
      }
      const [xx,yy]=options.find(([i,j])=>i>45&&i<1555&&j>29&&j<951&&!markers.some(([u,v],k)=>Math.abs(u-i)<(k<2?121:78)&&Math.abs(v-j)<50))||[a,b-44];
      markers.push([xx,yy]);
      g.beginPath();g.moveTo(a,b);g.lineTo(xx,yy);g.strokeStyle='#133f61';g.lineWidth=5;g.stroke();
      ellipse(a,b,12,12,'white');ellipse(a,b,8,8,D.colors[q.id]);
    }
    markers.slice(2).forEach(([x,y],i)=>{
      const q=i?s.players.filter(v=>v!==p)[i-1]:p;
      label('P'+(q.id+1),x,y,D.colors[q.id],q===p?33:27);
    });
  }
  function draw(canvas,s,walk,time,mode){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(window.devicePixelRatio||1,1.65);
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    if(s){cacheKey='';return adventure(canvas,s,walk,time/1000,w,h,ratio)}
    panKey='';
    const t=time/1000,demo=!s,p=demo?{pos:4,age:25,id:0}:L.player(s);
    const displayed=p.route==='summit'?403+L.cape.indexOf(p.pos):p.pos;
    const pos=walk?.ferry?Math.max(p.pos+walk.cross,walk.pos):(walk?.pos??displayed);
    const start=Math.min(L.GOAL-31,Math.floor(pos/31)*31);
    branch=p.route||'';
    route=branch==='summit'?detour:baseRoute;
    const key=[start,branch,angle,p.age<6?0:p.age<20?1:p.age<65?2:3].join('/');
    if(key!==cacheKey){cacheKey=key;build(start,p.age)}
    ctx=canvas.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);sea(w,h,t);
    const whole=demo||mode==='map'||overview;
    const scale=whole?Math.min(w/(demo?20:22),h/(demo?12:13.8)):Math.min(w/12,h/7.6);
    const [x,z]=position(pos,start);
    u=scale;
    const [a,b]=proj(x,z,0);
    const cx=whole?w*(demo?.68:.5)+Math.sin(t*.24)*8:w*.51-a;
    const cy=whole?h*(demo?.535:.52)+Math.cos(t*.27)*5:h*.56-b;
    const camkey=[demo,whole,start,angle,w,h].join('/');
    const ease=camkey===lastKey?(walk?.moving ? .37 : .15):1;lastKey=camkey;
    focusX=mix(focusX,cx,ease);focusY=mix(focusY,cy,ease);
    ctx.save();ctx.translate(focusX,focusY);
    boat(-8.6+Math.sin(t*.12)*1.45,7,.82,t);
    boat(3.1+Math.sin(t*.14)*3,-8.85,.68,t);
    boat(10.3,3.46+Math.sin(t*.14),.87,t);
    ctx.drawImage(cache,-cache.width*scale/176,-cache.height*scale/176,cache.width*scale/88,cache.height*scale/88);
    if(mill)blades(t);
    for(const q of anchors){
      const [x,y]=proj(...q);const g=ctx.createRadialGradient(x,y,1,x,y,u*1.48);
      g.addColorStop(0,'#fff9b9');g.addColorStop(1,'#fffbbb00');ctx.globalAlpha=.56+.38*Math.sin(t*2);ctx.fillStyle=g;ctx.fillRect(x-u*2,y-u*2,u*4,u*4);ctx.globalAlpha=1;
    }
    const others=demo?[{pos:12,id:1},{pos:24,id:2}]:s.players.filter(q=>q!==p&&!q.done&&q.pos>=start&&q.pos<start+31);
    const group={};
    for(const q of others){
      if(start===403&&p.route&&q.route!==p.route)continue;
      const [a,b]=position(branch==='summit'?403+L.cape.indexOf(q.pos):q.pos,start);const j=group[q.pos]||0;group[q.pos]=j+1;
      car(a+((j%3)-1)*.52,b-.65-Math.floor(j/3)*.51,D.colors[q.id],q.id,0,.48);
    }
    oval(x,z,.26,.78+.046*Math.sin(t*5),.51,'#fff7aeab');
    car(x,z,D.colors[p.id],p.id,walk?.hop||.016*Math.sin(t*4),demo?1.31:1);
    if(!demo){
      const [a,b]=proj(x,z,1.78);
      ctx.save();ctx.translate(a,b-12+Math.sin(t*4)*4);
      polygon([[-10,-5],[0,5],[10,-5]],D.colors[p.id],'white',.05);
      ctx.font='900 14px "Noto Sans JP",sans-serif';ctx.textAlign='center';
      ctx.fillStyle=D.colors[p.id];ctx.strokeStyle='white';ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-23,-34,46,28,12);ctx.fill();ctx.stroke();
      ctx.fillStyle='white';ctx.fillText('P'+(p.id+1),0,-14);ctx.restore();
    }
    ctx.restore();
    const crossing=walk?.transition||0;
    if(crossing){
      ctx.save();
      ctx.globalAlpha=Math.min(1,Math.sin(Math.PI*crossing)*1.28);
      ctx.fillStyle='#40c5df';ctx.fillRect(0,0,w,h);
      ctx.translate(w*(.22+.56*crossing),h*.5);
      boat(0,0,1.5,t);
      ctx.restore();
    }
    if(demo)balloon(w*.79+Math.sin(t*.2)*16,h*.16,Math.min(w,h)*.059,t);
    for(let i=0;i<26;i++){
      const x=(noise(i*13)*w+t*(7+i%8))%(w+30),y=(noise(i*32)*h+t*9)%(h+15);
      ctx.fillStyle=i%2?'#fffbc499':'#ffdae6b3';ctx.beginPath();ctx.ellipse(x,y,3.2,1.76,t+i,0,TAU);ctx.fill();
    }
  }
  return {draw,atlas,icon,paths,turn(){angle=angle>0?-.36:.26;miniatures.clear()},zoom(){overview=!overview},reset(){overview=false}};
})();

