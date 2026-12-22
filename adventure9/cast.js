'use strict';
const Cast=(()=>{
const {reg,pictures}=Art,clothes=[...reg.roles,...reg.extra],images={};
const ready=Promise.all(Object.values(reg).flat().map(r=>new Promise((ok,fail)=>{
 const im=new Image();images[r.id]=im;im.onload=ok;im.onerror=()=>fail(Error(r.name));im.src=pictures[r.id];
})));
const placement=[0,0,0,0,0,0,0,-.083,0,.02,.018,-.008]
function headpos(h,i){
 const s=Math.min(320/h.width,319/h.height)
 return [200-(h.width/2+6+placement[i]*h.width)*s,326-(h.height+6)*s,(h.width+12)*s,(h.height+12)*s]
}
function bodypos(o){const s=193/o.height
 return [200-(o.width/2+6)*s,304-6*s,(o.width+12)*s,(o.height+12)*s]}

const backRect=[
[200,51,280,249],[200,55,320,265],[200,38,317,268],[200,31,317,260],[200,53,314,265],
[200,31,330,268],[166,52,348,249],[200,54,356,258],[234,52,348,249],[200,13,269,289],
[200,52,290,276],[200,56,322,274],[200,59,316,289],[200,52,319,274],[200,46,323,266]]
const lens=[206,206,202,200,200,200,200,201,191,197]
function piece(ctx,r,im,cx,y,w,h){
 const sw=w/r.width,sh=h/r.height
 ctx.drawImage(im,cx-w/2-6*sw,y-6*sh,w+12*sw,h+12*sh)
}
function pair(ctx,r,im,w,h,cy,offset){
 const split=Math.floor((r.width+12)*.5)
 for(let i=0;i<2;i++){
  let start=i?split:0,len=i?r.width+12-split:split,m=r.width
  const width=len*w/(m/2),height=h*(r.height+12)/r.height
  const center=(r.gap?r.gap[i]:[.25,.75][i])
  let pos=(center*m+6-start)*width/len
  ctx.drawImage(im,start,0,len,r.height+12,200+(i?offset:-offset)-pos,cy-height/2,width,height)
 }
}
function makePerson(ctx,opt,images){
 const {back=0,face=0,front=0,eye=0,brow=0,mouth=0,glasses=-1,job=0,hue=0}=opt
 const paint=(r,...args)=>piece(ctx,r,images[r.id],...args)
 const twin=(r,...args)=>pair(ctx,r,images[r.id],...args)
 ctx.clearRect(0,0,400,520)
 ctx.save();if(hue)ctx.filter='hue-rotate('+hue+'deg)'
 paint(reg.backs[back],...backRect[back]);ctx.restore()
 const o=clothes[job]
 ctx.drawImage(images[o.id],...bodypos(o))
 paint(reg.faces[face],200,101,270,225)
 
 const eyw=[34,30,39,39,39,34,40,39,39,47,37,45,40,47,47][eye],eyh=[32,19,10,19,19,31,34,25,27,35,33,18,41,31,34][eye]
 twin(reg.eyes[eye],eyw,eyh,221,45)
 const bw=[32,27,29,33,31,32,30,31,29,20][brow],bh=[13,8,17,12,15,15,12,19,19,12][brow]
 twin(reg.features[brow],bw,bh,189,48)
 const mw=[46,48,56,36,44,24,51,42,40,51][mouth],mh=[19,36,28,7,18,26,13,16,26,24][mouth]
 paint(reg.features[mouth+10],200,268-mh/2,mw,mh)
 if(glasses>=0){const lensw=lens[glasses];paint(reg.faces[glasses+5],200,221-35,lensw,70)}
 ctx.save();if(hue)ctx.filter='hue-rotate('+hue+'deg)'
 const fh=[185,157,158,151,160,137,155,148,139,131,146,178,153,147,155,139,154,151,171,150][front]
 const fy=[195,181,191,179,181,173,182,187,175,173,178,190,188,183,185,177,188,180,187,180][front]-fh
 paint(reg.fringe[front],200,fy,288,fh)
 ctx.restore()
}
const parts=[
 ['face','輪郭',reg.faces.slice(0,5)],['back','後ろ髪',reg.backs],['front','前髪',reg.fringe],
 ['hue','髪色',['栗色','赤茶','金茶','緑','青緑','青','紫','ピンク'].map(name=>({name}))],
 ['eye','目',reg.eyes],['brow','まゆ',reg.features.slice(0,10)],['mouth','口',reg.features.slice(10)],
 ['glasses','メガネ',[{name:'なし'},...reg.faces.slice(5)]]
];
const defaults=()=>Object.fromEntries(parts.map(([k])=>[k,0]));
const names=reg.heads.map(r=>r.name);
const hues=[0,-22,26,93,160,193,254,310];
function actor(player,mood=0,casual=false,outfit=null){
 const i=player.preset;
 if(outfit?.age<6&&[0,6].includes(i)&&!player.custom)return pictures[reg[i===0?'ageH':'ageA'][outfit.age<1?0:1].id];
 if(!outfit?.formal&&player.id==null&&outfit?.age>=65&&[0,6].includes(i)&&!player.custom)return pictures[reg[i===0?'ageH':'ageA'][7].id];
 if(!outfit?.formal&&player.id==null&&(!outfit||casual&&outfit.age>=18||outfit.age<12&&outfit.age>=6)&&mood&&(i===0||i===6)&&!player.custom)return pictures[reg[i===0?'reactH':'reactA'][mood-1].id];
 const canvas=document.createElement('canvas');canvas.width=400;canvas.height=520;
 const ctx=canvas.getContext('2d'),job=outfit?.formal?16:player.id!=null&&outfit?.age>=18&&!outfit.student?player.outfit:outfit?outfit.age<6?21:outfit.age<12?20:outfit.age<18?(player.sex==='女'?19:18):outfit.age>=65?29:outfit.student?23:casual?30:(outfit.job??0):casual?30:0;
 if(player.custom){
   const o=player.custom;
   const expression=({3:{eye:3,mouth:1},4:{eye:6,mouth:5},5:{eye:12,mouth:4,brow:6},7:{eye:3,mouth:0},9:{eye:7,mouth:1}})[mood];
   makePerson(ctx,{...o,...expression,job,hue:hues[o.hue],glasses:o.glasses-1},images)
 }else{
   const o=clothes[job],h=reg.heads[i];
   ctx.drawImage(images[o.id],...bodypos(o));ctx.drawImage(images[h.id],...headpos(h,i))
 }
 if(player.id!=null&&player.sex==='女'&&player.custom){
   const accent=['#fffaf3','#ef70a0','#fff4ac','#bcebf3','#f78e81','#fff'];
   ctx.save();ctx.translate(player.id%2?103:292,142);ctx.rotate(player.id%2?-.44:.44);
   ctx.fillStyle=accent[player.id%6];ctx.strokeStyle='#7a4053';ctx.lineWidth=3;
   if(player.id%3===0){
     for(let j=0;j<5;j++){ctx.rotate(2*Math.PI/5);ctx.beginPath();ctx.ellipse(0,-11,7,11,0,0,Math.PI*2);ctx.fill();ctx.stroke()}
     ctx.fillStyle='#ffd65e';ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fill();ctx.stroke()
   }else if(player.id%3===1){
     for(const x of [-1,1]){ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(24*x,-23,24*x,23,0,0);ctx.fill();ctx.stroke()}
     ctx.beginPath();ctx.arc(0,0,6,0,Math.PI*2);ctx.fill();ctx.stroke()
   }else{
     ctx.lineCap='round';for(const y of [-5,6]){ctx.beginPath();ctx.moveTo(-12,y);ctx.lineTo(12,y);ctx.lineWidth=10;ctx.stroke();ctx.lineWidth=6;ctx.strokeStyle=ctx.fillStyle;ctx.stroke();ctx.strokeStyle='#7a4053'}
   }
   ctx.restore()
 }
 if(outfit?.formal){
   const dress=player.sex==='女';
   ctx.fillStyle=dress?'#fffaf2':'#252946';ctx.strokeStyle='#513548';ctx.lineWidth=4;
   const path=new Path2D(dress?'M151 332Q200 355 249 332L241 370Q287 408 308 482Q200 516 92 482Q114 408 159 370Z':'M147 331L253 331L263 453L140 453Z');
   ctx.fill(path);ctx.stroke(path);
   ctx.fillStyle=dress?'#ff95b2':'#ffffff';ctx.fill(new Path2D(dress?'M154 371Q201 385 246 371L250 389Q200 403 150 389Z':'M171 332H229L200 414Z'));
   ctx.fillStyle=dress?'#fff9c9':'#e85f66';
   ctx.fill(new Path2D('M179 334L221 353V334L179 353Z'));
 }
 return canvas.toDataURL();
}
function hair(p){
 return p.custom?['#88482e','#9e312d','#cc862b','#42602e','#227467','#2a537a','#814883','#a83e66'][p.custom.hue]:
 ['#8b4932','#293b40','#d97118','#3c2e2e','#b0aba8','#783f4d','#384273','#ad5837','#362627','#e7a242','#743e4b','#89ba84'][p.preset]
}
return {ready,actor,parts,defaults,names,hair,host:n=>pictures[reg.emcee[n??0].id]}
})();

