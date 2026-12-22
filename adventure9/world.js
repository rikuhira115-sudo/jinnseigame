'use strict';
function harbor(canvas){
 const T=THREE,PI=Math.PI, scene=new T.Scene(), renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
 const cam=new T.PerspectiveCamera(36,1,.3,480);
 scene.background=new T.Color(0x56d8ec);scene.fog=new T.Fog(0xc2f3fa,14,27);
 const sun=new T.DirectionalLight(0xfff3d9,2.05);sun.position.set(-6,11,5);scene.add(sun,new T.HemisphereLight(0xfffcff,0xb5cced,2.06));
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 sun.target.position.set(1,0,-5);sun.position.set(-6,16,1);scene.add(sun.target);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.2,far:45});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1536,1536);
 sun.shadow.bias=-.00035;sun.shadow.normalBias=.023;
 const box=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,12,9),tube=new T.CylinderGeometry(.5,.5,1,16),cone=new T.CylinderGeometry(.06,.5,1,10),roof=new T.CylinderGeometry(0,.707,1,4).rotateY(PI/4);
 const palette=['#f85247','#1e97bf','#f79b37','#555abc','#00ab95'], cream='#fff6d6',navy='#284867';
 function round(){
  const s=new T.Shape();s.moveTo(-.39,-.5);s.lineTo(.39,-.5);s.quadraticCurveTo(.5,-.5,.5,-.39);s.lineTo(.5,.39);s.quadraticCurveTo(.5,.5,.39,.5);s.lineTo(-.39,.5);s.quadraticCurveTo(-.5,.5,-.5,.39);s.lineTo(-.5,-.39);s.quadraticCurveTo(-.5,-.5,-.39,-.5);
  return new T.ExtrudeGeometry(s,{depth:.94,bevelEnabled:true,bevelSize:.02,bevelThickness:.03,bevelSegments:2,curveSegments:3}).translate(0,0,-.47).rotateX(-PI/2)
 }
 const slab=round(),batch=new Map(),o=new T.Object3D(),mat=new T.MeshLambertMaterial();
 function shape(g,x,y,z,w,h,d,c,ry=0,rz=0,rx=0){
   o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(w,h,d);o.updateMatrix();
   if(!batch.has(g))batch.set(g,[]);batch.get(g).push([o.matrix.clone(),new T.Color(c)])
 }
 const b=(...a)=>shape(box,...a),s=(...a)=>shape(ball,...a),cy=(...a)=>shape(tube,...a);
 let seed=965;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 function paint(w,h,draw){let a=document.createElement('canvas');a.width=w;a.height=h;draw(a.getContext('2d'),w,h);let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
 const plane=new T.PlaneGeometry(),tex=new Map();
 function label(m,x,y,z,w,h,flat=true){
   const mesh=new T.Mesh(plane,m);mesh.scale.set(w,h,1);mesh.position.set(x,y,z);if(flat)mesh.rotation.x=-PI/2;scene.add(mesh);return mesh
 }
 function badge(k){
  if(tex.has(k))return tex.get(k);
  const map=paint(256,256,c=>{
    c.translate(128,128);c.textAlign='center';c.textBaseline='middle';c.font='1000 205px Arial';c.fillStyle='white';c.strokeStyle=k==='l'?'#d57901':'#122c5b44';c.lineWidth=10;c.lineJoin='round';
    if(k==='f'){c.font='900 78px Arial';c.fillText('GOAL',0,6)}else if(k==='l'||k==='r'||k==='h'){
     c.beginPath();
     if(k==='l')for(let j=0;j<10;j++){let t=j*PI/5,r=j%2?55:112;c.lineTo(Math.sin(t)*r,-Math.cos(t)*r)}
     if(k==='r'){c.moveTo(-10,-104);for(let p of [[66,-104],[19,-22],[72,-22],[-49,110],[-15,18],[-72,18]])c.lineTo(...p)}
     if(k==='h'){c.moveTo(0,95);c.bezierCurveTo(-206,-39,-56,-138,0,-57);c.bezierCurveTo(56,-138,206,-39,0,95)}
     c.closePath();c.stroke();c.fill()
    }else if(k==='x'){
     c.beginPath();c.arc(0,-18,85,0,PI*2);c.fill();c.fillRect(-45,26,90,63);c.fillStyle='#803ac0';
     for(let i of [-1,1]){c.beginPath();c.arc(i*35,-12,21,0,PI*2);c.fill();c.fillRect(i*12-4,66,8,25)}
    }else if(k==='p'){c.fillStyle='#ffe445';c.font='900 175px Arial';c.fillText('¥',0,-27);c.fillStyle='#ef384f';c.fillRect(-111,54,222,69);c.fillStyle='white';c.font='900 62px Arial';c.fillText('STOP',0,92)}
    else{c.strokeText('!',0,16);c.fillText('!',0,16)}
  });const m=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});tex.set(k,m);return m
 }
 const shade=(x,z,w,d)=>cy(x+.09,.009,z-.06,w,.014,d,'#67be61');
 function tree(x,z,h=1,pink=false){
   const c=pink?(era===3?'#ff9240':'#ff91b1'):era===3?'#ddb338':rnd()<.5?'#39b476':'#70c744';
   shade(x,z,.95*h,.79*h);cy(x,.34*h,z,.15*h,.64*h,.15*h,'#985934');
   if(!pink&&rnd()<.27){for(let i=0;i<3;i++)shape(cone,x,(.62+i*.26)*h,z,(.81-i*.14)*h,.8*h,(.81-i*.14)*h,i===0?'#19996c':i===1?'#13ab75':'#53c96c')}
   else {s(x,.93*h,z,.88*h,1.02*h,.86*h,c);s(x-.23*h,.85*h,z+.07,.63*h,.69*h,.61*h,c);s(x+.22*h,.85*h,z,.62*h,.66*h,.7*h,c)}
 }
 function shop(x,z,i,floors=1,w=1.65,d=1.37){
  let col=palette[i%5],h=.8+(floors-1)*.56;
  shape(slab,x,.056,z,w+.3,.11,d+.36,'#f8dfac');
  b(x,.11+h/2,z,w,h,d,i%2?cream:'#fffbf9');
  for(let a=0;a<floors;a++){
   for(let q of [-1,0,1])for(let side of [-1,1]){
    const y=.52+a*.56,door=!q&&!a;
    b(x+q*w*.32,y-(door?.055:0),z+(d/2+.01)*side,w*.21,door?.62:.33,.032,door?navy:'#64bedb');
    b(x+q*w*.32,y+.015,z+(d/2+.032)*side,.023,.32,.02,cream);
    b(x+q*w*.32,y,z+(d/2+.031)*side,w*.2,.027,.02,cream);
    b(x+(w/2+.01)*side,y,z+q*d*.31,.024,.31,d*.19,'#68bdd9')
   }
   b(x,.82+a*.56,z,w+.04,.052,d+.04,'#ffdb99')
  }
  if(floors===1)shape(roof,x,h+.38,z,w+.23,.58,d+.22,col);
  else{b(x,h+.14,z,w+.12,.12,d+.12,col);b(x-.24,h+.31,z,.64,.23,.58,cream);b(x-.24,h+.44,z,.64,.04,.58,col)}
  for(let j=-4;j<=4;j++){
   const color=j%2?'#fff6df':col;
   b(x+j*w/9,.8,z+d*.5+.13,w/9,.065,.39,color,0,0,.33);
   b(x+j*w/9,.7,z+d*.5+.31,w/9,.105,.045,color)
  }
  if(i%2===0)cy(x+.48,h+.41,z-.27,.19,.53,.2,'#c05f40')
 }
 function tower(x,z){
  shade(x,z,1.48,1.23);cy(x,.14,z,1.12,.23,1.12,cream);
  for(let j=0;j<5;j++)cy(x,.42+j*.39,z,.86-j*.061,.39,.86-j*.061,j%2?'#f45242':'#fffaf6');
  cy(x,2.22,z,.9,.13,.9,navy);cy(x,2.53,z,.55,.53,.55,'#ffdc62');cy(x,2.8,z,.85,.065,.85,navy);shape(cone,x,2.99,z,.89,.4,.89,'#f63b42');s(x,3.2,z,.15,.15,.15,navy)
  for(let a of [-1,1])for(let q of [-1,1])b(x+.207*a,2.51,z+.207*q,.05,.5,.05,navy)
  b(x,.5,z+.417,.28,.5,.032,navy)
 }
 function fountain(x,z){
   cy(x,.09,z,1.81,.18,1.81,cream);cy(x,.19,z,1.61,.046,1.61,'#2dc9e6');cy(x,.44,z,.23,.56,.23,cream);cy(x,.71,z,.8,.15,.8,cream);cy(x,.795,z,.7,.04,.7,'#45d9ef');s(x,.94,z,.3,.42,.3,'#6af7ff');
   for(let i=0;i<9;i++){let a=i*2*PI/9;s(x+.39*Math.cos(a),.441,z+.39*Math.sin(a),.05,.47,.055,'#94fbff')}
 }
 let era=0,age=0,noRomance=true,lastChunk='',shadowX=999,shadowZ=999;
 const flush=group=>{
  for(const [g,list] of batch){
   const pack=new T.InstancedMesh(g,mat,list.length);
   list.forEach(([m,c],i)=>{pack.setMatrixAt(i,m);pack.setColorAt(i,c)});
   pack.castShadow=group!==scene;pack.receiveShadow=true;group.add(pack)
  }
  batch.clear()
 };
 // A continuous contour wraps both rings of the board, including the arrival jetty.
 const edge=Array.from({length:360},(_,i)=>{
   const angle=i*PI/180,dx=Math.cos(angle),dz=Math.sin(angle);
   let r=49;
   for(const t of Bay.cells){
     const a=t.x-45,b=t.z+45,f=a*dx+b*dz,w=a*dz-b*dx;
     if(f>0&&Math.abs(w)<11)r=Math.max(r,f+Math.sqrt(121-w*w)-6)
   }
   return r+Math.sin(angle*14)*.86+Math.sin(angle*6)*1.14+1.8*(1+Math.cos(angle*9+.42))
 });
 function coast(x,z){return edge[(360+Math.round(Math.atan2(z+45,x-45)*180/PI))%360]-Math.hypot(x-45,z+45)}
 function waterline(margin,y,color){
   const path=new T.Shape();
   edge.forEach((r,i)=>{const a=i*PI/180;path[i?'lineTo':'moveTo'](45+(r+margin)*Math.cos(a),45-(r+margin)*Math.sin(a))});
   path.closePath();
   const shore=new T.Mesh(new T.ExtrudeGeometry(path,{depth:.19,bevelEnabled:false}),new T.MeshLambertMaterial({color}));
   shore.rotation.x=-PI/2;shore.position.y=y-.19;shore.receiveShadow=true;scene.add(shore)
 }
 b(45,-.52,-45,880,.2,880,'#21b7db');
 for(const [w,y,c] of [[4,-.405,'#36cddf'],[2.3,-.386,'#6de1df'],[1.7,-.34,'#f5ffec'],[1.45,-.289,'#ffe2a1'],[.7,-.15,'#efbe78'],[0,0,'#94d762']])waterline(w,y,c);
 for(let i=0;i<4800;i++){
   const x=-35+166*rnd(),z=-128+163*rnd();if(coast(x,z)>-2)continue;
   b(x,-.371,z,.2+rnd()*.67,.02,.047,i%3?'#72e3f3':'#fffff9')
 }
 // The inner lake is surrounded by the second lap.
 function lake(x,z){return ((x-45)/15.8)**2+((z+43)/18.2)**2}
 for(const [v,h,c] of [[1.05,.02,'#fff2b7'],[1,.04,'#4ed7d9'],[.94,.06,'#249ede']])cy(45,h,-43,31.6*v,.03,36.4*v,c);
 for(let i=0;i<290;i++){
   const x=29+rnd()*32,z=-62+rnd()*37;if(lake(x,z)<.97)b(x,.085,z,.28+rnd()*.66,.017,.065,i%2?'#7fe6ff':'#f3fffc')
 }
 for(let i=0;i<4;i++){const x=45+Math.sin(i*1.99)*6,z=-41+Math.cos(i*2.2)*6;
   cy(x,.1,z,7.8,.4,7.8,'#7fce54');shape(cone,x,2.8,z,7.2,5.1,7.2,'#309874');shape(cone,x,4.83,z,1.62,1.1,1.62,'#fffbe9')}
 tower(55,-18);
 for(let i=0;i<13;i++){b(-1,.028,7+i*.66,1.85,.119,.59,'#d49050');if(i%3===0)for(let sign of [-1,1])cy(-1+.86*sign,.125,7+i*.66,.17,.7,.17,'#955f41')}
 flush(scene);
 const tones={s:'#31b6ff',g:'#15bd7c',r:'#fb484d',h:'#ff5c98',p:'#147be7',l:'#ffbd10',x:'#8f45cf',f:'#f2751e'};
 const districts=new Map(),roadSet=new Set(Bay.cells.map(t=>t.x+','+t.z));
 // Distant, batched town on the title screen. It follows the same shore and exact route.
 const panorama=new T.Group();scene.add(panorama);panorama.visible=false;
 for(const t of Bay.cells){
   const scale=t.k==='p'?1.5:1.04;
   b(t.x,.11,t.z,scale,.24,scale,cream);
   b(t.x,.27,t.z,scale*.87,.14,scale*.87,tones[t.k])
 }
 for(let i=-12;i<=104;i+=3)for(let j=-101;j<=10;j+=3){
   const x=i+rnd(),z=j+rnd();
   if(coast(x,z)<1.7||lake(x,z)<1.2)continue;
   const a=Math.round(x),d=Math.round(z);
   if([[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([q,w])=>roadSet.has((a+q)+','+(d+w))))continue;
   const h=1.2+rnd()*1.8;
   if(rnd()<.46){shape(cone,x,h*.53,z,1.6,h,1.6,rnd()<.6?'#139966':'#3eb241');shade(x,z,1.9,1.67)}
   else if(rnd()<.46){
     b(x,.62,z,1.53,1.21,1.68,cream);shape(roof,x,1.81,z,1.87,1.21,2,palette[Math.floor(rnd()*5)]);
     b(x,.41,z+.86,.49,.84,.08,navy)
   }else if(rnd()<.44){
     const height=h*1.71;
     b(x,height/2,z,1.5,height,1.6,'#f6feff');b(x,height,z,1.56,.18,1.7,'#325890');
     for(let f=.86;f<height-.4;f+=.87)b(x,f,z+.82,1.36,.45,.04,'#2a9ed7')
   }
 }
 for(let i=0;i<22;i++){
   const a=i*PI/11,r=edge[Math.floor(360*i/22)]+8+rnd()*10,x=45+Math.cos(a)*r,z=-45+Math.sin(a)*r;
   s(x,-.37,z,2.1,1.2,3.94,cream);cy(x,1.12,z,.16,3.29,.16,navy);
   shape(cone,x+.54,1.16,z,1.35,2.42,.23,'#ff5346');shape(cone,x-.54,1.01,z,1.15,2,.24,'#fffdf0')
 }
 flush(panorama);
 for(const mesh of panorama.children){mesh.castShadow=false;mesh.receiveShadow=false}
 const sprites=new Map();
 function terrain(bx,bz){
   const district=new T.Group();scene.add(district);
   const left=bx*12,north=bz*12;
   seed=1259+367*(bx+40)+5339*(bz+40);
   const distance=t=>(t.x-left-6)**2+(t.z-north-6)**2;
   const region=Bay.cells.reduce((a,t)=>distance(a)<distance(t)?a:t).region;
   function clear(x,z,size){
     for(let i=Math.round(x)-size;i<=Math.round(x)+size;i++)for(let j=Math.round(z)-size;j<=Math.round(z)+size;j++)if(roadSet.has(i+','+j))return false;
     return true
   }
   function boat(x,z){
     s(x,-.34,z,1,.54,1.94,'#fffbea');cy(x,.32,z,.05,1.48,.05,navy);
     shape(cone,x+.26,.47,z,.6,1.2,.15,'#ff6457');shape(cone,x-.24,.31,z,.51,1,.12,'white')
   }
   function alpine(x,z){
     shape(cone,x,1.25,z,2.7,2.55,2.7,'#289581');
     shape(cone,x,2.21,z,1.02,.7,1.04,'#fffef2')
   }
   function park(x,z){
     cy(x,.06,z,2.82,.11,2.51,'#fee7ad');cy(x,.12,z,2.55,.03,2.27,'#1bc5e0');
     for(let i=0;i<3;i++)b(x+i*.21-.22,.14,z-.43+i*.3,.46,.01,.06,'#95fcff');
     b(x-.99,.2,z,.83,.1,.47,'#b77a41');cy(x-.66,.25,z-.17,.07,.38,.08,'#81522c')
   }
   function school(x,z){
     shop(x,z,2,2,2.3,1.45);b(x,1.91,z+.13,.84,1.33,.86,'#fff1bd');
     shape(roof,x,2.76,z+.13,1.05,.43,1.02,'#318cbb');
     for(const side of [-1,1]){
       shape(tube,x,2.1,z+.13+side*.46,.66,.07,.66,navy,0,0,PI/2);
       shape(tube,x,2.1,z+.13+side*.5,.56,.02,.56,'#ffffed',0,0,PI/2);
       b(x,2.19,z+.13+side*.53,.045,.21,.025,navy);b(x+.08,2.09,z+.13+side*.53,.19,.044,.025,navy)
     }
   }
   function meadow(x,z){
     tree(x-.42,z-.31,.84+rnd()*.32,era===1||rnd()<.2);
     for(let j=-2;j<3;j++){
       const a=x+j*.3;
       b(a,.16,z+.76,.12,.31,.08,cream);
       s(a,.134,z+.46,.28,.3,.28,'#44b651');s(a,.285,z+.46,.19,.16,.2,j%2?'#fff6a1':'#fc6a88')
     }
     b(x,.17,z+.76,1.62,.11,.07,'white')
   }
   // Keep roads independent of the age palette and building silhouettes.
   for(let q=0;q<12;q+=3){
     for(let w=0;w<12;w+=3){
       const x=left+q+1,z=north+w+1,u=rnd(),v=rnd();
       if(coast(x,z)<1.55||lake(x,z)<1.26||Math.hypot(x-55,z+18)<2){
         if(coast(x,z)<-3&&u<.115)boat(x,z);
         continue
       }
       if(!clear(x,z,1)){
         if(clear(x,z,0)&&u>.37)tree(x,z,.6,u>.76);
         continue
       }
       if(region===2&&u<.39)park(x,z);
       else if(region===4&&u<.29)alpine(x,z);
       else if((region===1||era===1)&&u<.17)school(x,z);
       else if((region===0||region===5)&&u<.085)tower(x,z);
       else if(u<.19)fountain(x,z);
       else if(u<.32)meadow(x,z);
       else if(u<.49){tree(x-.6,z+.4,.87,era===1);tree(x+.55,z-.56,1.15)}
       else{
          const floors=region===3?2+Math.floor(v*2):era===2&&v>.56?2:1;
          shop(x,z,Math.floor(v*5)+era,floors);
          if(v>.5)tree(x-.96,z+.87,.57,era===1)
       }
     }
   }
   // Roads occupy narrow corridors between the building lots.
   for(let i=0;i<12;i++){
     const x=left+2.5,z=north+i;
     if(coast(x,z)<1.2||lake(x,z)<1.1)continue;
     b(x,.018,z,.93,.026,1,'#748399');
     b(x,.037,z,.038,.014,.43,cream);
     for(let side of [-1,1])b(x+side*.411,.036,z,.027,.014,1,'#fff5dc')
   }
   for(const cell of Bay.cells){
     const {id,x,z}=cell;if(x<left||x>=left+12||z<north||z>=north+12)continue;
     if(cell.roads){
       const side=cell.roads[1],paint=side==='恋愛通り'&&age>=15?'#ee2772':side==='波乱の道'?'#e56921':'#6651c1';
       const guide=Bay.cells[cell.next[1]];
       const sx=guide.x-x,sz=guide.z-z,next=Bay.cells[cell.next[0]];
       const xx=x-.72*sx+.62*(next.x-x),zz=z-.72*sz+.62*(next.z-z);
       cy(xx,.57,zz,.085,1.13,.085,cream);
       s(xx,1.17,zz,.25,.25,.25,paint);
       b(xx+.06*sx,.85,zz+.06*sz,sx?.56:.08,.24,sz?.56:.08,paint);
       b(xx+.36*sx,.85,zz+.36*sz,.22,.22,.22,paint,0,Math.PI/4)
     }
     const k=Bay.effective({age,noRomance},cell.k),sz=k==='p'||k==='f'?1.06:.967;
     shape(slab,x,.071,z,sz,.145,sz,'#fcf5ec');shape(slab,x,.163,z,sz-.084,.07,sz-.084,tones[k]);
     if(k==='p'||k==='f')for(let i of [-1,1]){cy(x+i*.57,.45,z-.55,.062,.88,.062,navy);s(x+i*.57,.95,z-.55,.153,.153,.153,'#ffcd1e')}
     const icon=label(badge(k),x,.204,z,.81,.81);district.add(icon);sprites.set(id,icon);icon.userData.id=id;
     if(k==='f')for(let i=-4;i<=4;i++)b(x+i*.155,1.67,z,.155,.24,.07,i%2?navy:'white')
   }
   flush(district);return district
 }
 function discard(group){
   for(const m of group.children){if(m.isInstancedMesh)m.dispose();else sprites.delete(m.userData.id)}
   scene.remove(group)
 }
 function loadWorld(x,z){
   const bx=Math.floor(x/12),bz=Math.floor(z/12),key=bx+','+bz;
   if(key===lastChunk)return;
   lastChunk=key;const keep=new Set();
   for(let u=bx-2;u<=bx+2;u++)for(let v=bz-2;v<=bz+2;v++){
     if(Math.abs(u-bx)+Math.abs(v-bz)>3)continue;
     let id=u+','+v;keep.add(id);if(!districts.has(id))districts.set(id,terrain(u,v))
   }
   for(const [id,g] of districts)if(!keep.has(id)){discard(g);districts.delete(id)}
   renderer.shadowMap.needsUpdate=true
 }
 function season(a,blocked=a<15){
   const stage=a<6?0:a<18?1:a<65?2:3;
   if(stage!==era||(a>=15)!==(age>=15)){
     for(const g of districts.values())discard(g);
     era=stage;districts.clear();lastChunk='';
     scene.fog.color.set(['#b1effc','#ffe9ef','#bdeefa','#ffdfa7'][era]);
     sun.color.set(era===3?'#ffd5a4':'#fff3d9')
   }
   age=a;noRomance=blocked;dirty=2
 }
 const car=new T.Group();scene.add(car);
 function part(g,x,y,z,w,h,d,c,a=0){
   const m=new T.Mesh(g,new T.MeshPhongMaterial({color:c,shininess:28}));m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.z=a;car.add(m);return m
 }
 const red='#fa383e',dark='#342239',skin='#ffcca1';
 part(slab,0,.2,0,.62,.24,.79,red);part(slab,0,.33,-.265,.64,.135,.28,red);
 part(slab,0,.34,.319,.64,.11,.16,red);
 part(box,0,.336,.04,.54,.054,.34,navy);
 part(box,0,.143,.417,.53,.065,.042,cream);
 part(box,0,.25,.408,.19,.072,.026,'#fff8cb');
 for(let q of [-1,1]){
  part(box,q*.285,.355,0,.062,.11,.54,red);
  part(ball,q*.217,.266,.4,.112,.091,.04,'#ffbb1a');
  part(ball,q*.212,.3,-.392,.123,.104,.06,cream);
  for(let i of [-1,1]){
   part(tube,q*.32,.14,i*.25,.254,.092,.254,navy,PI/2);
   part(tube,q*.372,.14,i*.25,.126,.03,.126,cream,PI/2)
  }
 }
 const driverStart=car.children.length;
 part(ball,0,.467,.047,.32,.38,.29,'#2285f2');part(ball,0,.698,.038,.444,.435,.419,skin);
 const hairParts=[part(ball,0,.751,.09,.49,.472,.437,dark)];
 for(let i of [-1,1]){
   part(ball,.22*i,.67,.01,.084,.096,.08,skin);
   part(ball,.092*i,.69,-.159,.037,.071,.034,dark);
   hairParts.push(part(ball,.08*i,.919,.04,.2,.18,.175,dark))
 }
 const driver=car.children.slice(driverStart),paintwork=car.children.filter(m=>m.material.color.getHexString()==='fa383e');
 const riders=Array.from({length:7},(_,i)=>{
   const row=Math.floor(i/2),x=(i%2?-.146:.146),z=-.19+row*.18;
   const parts=[part(ball,x,.48,z,.2,.19,.19,skin),part(ball,x,.523,z+.015,.206,.15,.198,dark),part(ball,x,.38,z,.18,.18,.16,i%2?'#58cfde':'#ffb433')];
   parts.forEach(a=>a.visible=false);return parts
 });
 const ghosts=Array.from({length:5},()=>{
   const group=new T.Group();scene.add(group);group.visible=false;
   for(const [g,y,w,h,d,col] of [[slab,.16,.55,.23,.68,red],[ball,.4,.3,.31,.32,skin],[ball,.48,.33,.19,.35,dark]]){
     const part=new T.Mesh(g,new T.MeshPhongMaterial({color:col}));part.scale.set(w,h,d);part.position.y=y;group.add(part)
   }
   return group
 });
 for(const m of driver){m.userData.start=m.position.clone();m.userData.size=m.scale.clone()}
 function ride(color,family,peers,snap){
   for(const m of paintwork)m.material.color.set(color);
   for(const m of driver){
     m.position.copy(m.userData.start);m.scale.copy(m.userData.size);
     if(family.length){m.scale.multiplyScalar(.49);m.position.multiplyScalar(.49);m.position.add(new T.Vector3(-.146,.14,-.19))}
   }
   riders.forEach((parts,i)=>{parts.forEach(m=>m.visible=i<family.length);if(family[i])parts[1].material.color.set(family[i])});
   const used=new Set();
   ghosts.forEach((g,i)=>{
     const p=peers[i];g.visible=!!p&&!used.has(p[0].id);if(!g.visible)return;
     used.add(p[0].id);g.position.set(p[0].x,.22,p[0].z);g.children[0].material.color.set(p[1])
   });
   if(snap){heading=yaw;zoom=mix=0}
   dirty=2
 }
 const glow=new T.Mesh(new T.RingGeometry(.5,.546,36),new T.MeshBasicMaterial({color:'#fff340',side:T.DoubleSide}));
 glow.rotation.x=-PI/2;glow.position.y=.23;scene.add(glow);
 const rings=[glow.clone(),glow.clone()];rings.forEach(q=>{q.geometry=new T.RingGeometry(.415,.56,32);q.material=new T.MeshBasicMaterial({color:0xffff44,depthTest:false,transparent:true});q.renderOrder=5;scene.add(q);q.visible=false});
 const arrow=new T.Group();scene.add(arrow);
 for(const i of [-1,1]){
  const mesh=new T.Mesh(box,new T.MeshBasicMaterial({color:'#13d8ff'}));
  mesh.scale.set(.38,.09,.13);mesh.position.set(i*.136,.05,0);mesh.rotation.y=-i*.59;arrow.add(mesh)
 }
 const aim=new T.Vector3();let x=0,z=0,yaw=0,heading=0,lastFrame=0,mode='normal',focus=[],mix=0,zoom=0;
 const setFocus=(a=[])=>{focus=a;rings.forEach((q,i)=>{q.visible=a[i]!=null;if(q.visible){const t=Bay.cells[a[i]];q.position.set(t.x,.22,t.z)}})};
 let dirty=2,overlay=null,canShowArrow=false;
 function resize(){renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();dirty=2}
 addEventListener('resize',resize);resize();
 function pose(a,d=a,f=1,hop=0){
   x=a.x+(d.x-a.x)*f;z=a.z+(d.z-a.z)*f;
   if(a!==d)yaw=Math.atan2(d.x-a.x,a.z-d.z);
   else if(a.next.length){const u=Bay.cells[a.next[0]];yaw=Math.atan2(u.x-x,z-u.z)}
   canShowArrow=a===d&&a.next.length>0&&!a.roads;arrow.position.set(x+Math.sin(yaw)*.89,.63,z-Math.cos(yaw)*.89);arrow.rotation.y=-yaw;car.rotation.y=-yaw;car.position.set(x,.214+hop,z);glow.position.set(x,.22,z);dirty=2
 }
 function draw(now){
  const dt=Math.min(80,Math.max(1,now-lastFrame));lastFrame=now;
  const target=yaw,delta=Math.atan2(Math.sin(target-heading),Math.cos(target-heading));
  if(Math.abs(delta)>.001){heading+=delta*(1-Math.exp(-dt/119));dirty=2}
  let v=mode==='wheel'?1:0,j=mode==='fork'?1:0;
  if(Math.abs(v-mix)>.002||Math.abs(j-zoom)>.002){mix+=(v-mix)*.14;zoom+=(j-zoom)*.13;dirty=2}
  if(!dirty)return;dirty--;
  const wide=mode==='title';
  if(wide!==panorama.visible){
    panorama.visible=wide;car.visible=glow.visible=!wide;
    for(const g of districts.values())g.visible=!wide
  }
  if(wide){
    arrow.visible=false;
    const d=202*Math.max(1,1.35/cam.aspect),offset=d*cam.aspect*Math.min(.113,Math.max(0,(cam.aspect-.91)*.21));
    const x0=45-offset;
    aim.set(x0,0,-36);cam.position.set(x0,.81*d,-36+.586*d);cam.lookAt(aim);
    scene.fog.near=d*1.18;scene.fog.far=d*1.7;
    renderer.render(scene,cam);return
  }
  arrow.visible=mode==='fork'||mode==='pick'?false:canShowArrow;
  const angle=heading,dx=Math.sin(angle),dz=-Math.cos(angle),side=cam.aspect>1?.258*cam.aspect*10:0;
  aim.set(x+dx*(1.52+mix)-dz*side*mix,.15,z+dz*(1.52+mix)+dx*side*mix);
  if(zoom>.002&&focus.length&&mode==='fork'){
    const list=focus.map(i=>Bay.cells[i]);
    aim.x+=(list.reduce((a,t)=>a+t.x,0)/list.length*.65+x*.35-dx*2-aim.x)*zoom;
    aim.z+=(list.reduce((a,t)=>a+t.z,0)/list.length*.65+z*.35-dz*2-aim.z)*zoom
  }
  if(mode==='pick'&&focus.length){
    const t=Bay.cells[focus[0]];aim.set(t.x-dx*1.8,.1,t.z-dz*1.8)
  }
  let l=(14.5+mix*1.7+zoom*6.5+(mode==='pick'?3:0))*Math.max(1,1.08/cam.aspect);
  cam.position.set(aim.x-dx*l*(.71-.27*zoom),l*(.71+.18*zoom),aim.z-dz*l*(.71-.27*zoom));cam.lookAt(aim);
  loadWorld(aim.x,aim.z);
  if(Math.hypot(aim.x-shadowX,aim.z-shadowZ)>4){
    shadowX=aim.x;shadowZ=aim.z;sun.position.set(aim.x-7,16,aim.z+6);sun.target.position.set(aim.x,0,aim.z);renderer.shadowMap.needsUpdate=true
  }
  for(let t of sprites.values()){
    t.visible=(t.position.x-aim.x)**2+(t.position.z-aim.z)**2<520;
    if(t.visible)t.rotation.set(-PI/2,-angle,0,'YXZ')
  }
  scene.fog.near=14+zoom*6;scene.fog.far=27+zoom*7;
  renderer.render(scene,cam);if(overlay)overlay(project)
 }
 function project(id){
  const o=Bay.cells[id];let v=new T.Vector3(o.x,.32,o.z).project(cam);return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]
 }
 function frame(now=performance.now()){draw(now);requestAnimationFrame(frame)}
 pose(Bay.cells[0]);frame();
 return {pose,ride,project,setFocus,season,tileArt(k){return {icon:badge(k).map.image,color:tones[k]}},hair(c){for(let h of hairParts)h.material.color.set(c);dirty=2},mode(m){mode=m;dirty=2;overlay=null},guide(fn){overlay=fn;dirty=2}}
}


