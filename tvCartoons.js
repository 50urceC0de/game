// Original 4:3 shorts for the CRT. All motion is time-based, including on slow devices.
const {sin,cos,PI}=Math
const ink='#221d3e',paper='#fff2cb',gold='#ffbf36',red='#ec5048',mint='#34d6bf'
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
export function cartoon(g,id,seconds){
 const t=(seconds+(id<=6?3:0))%12,u=t/12
 const box=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const oval=(c,x,y,w,h=w)=>{g.beginPath();g.ellipse(x,y,w,h,0,0,2*PI);g.fillStyle=c;g.fill()}
 function path(c,w,...p){
  g.beginPath();g.moveTo(p[0],p[1])
  for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1])
  if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke()}
  else{g.fillStyle=c;g.closePath();g.fill()}
 }
 function local(x,y,a,draw){g.save();g.translate(x,y);g.rotate(a);draw();g.restore()}
 function sky(top,bottom){
  const grad=g.createLinearGradient(0,0,0,280)
  grad.addColorStop(0,top);grad.addColorStop(1,bottom);box(grad,0,0,400,300)
 }
 function spark(x,y,r){
  path(paper,0,x,y-r,x+r*.24,y-r*.2,x+r,y,x+r*.24,y+r*.2,x,y+r,x-r*.24,y+r*.2,x-r,y,x-r*.24,y-r*.2)
 }
 function face(x,y){
  oval(ink,x,y-4,19,20);oval('#d68248',x,y,16,17)
  oval(ink,x-5,y-14,13,6)
  for(const d of [-1,1])oval(ink,x+6*d,y,2,3)
  path(ink,2,x-4,y+7,x,y+9,x+5,y+6)
 }
 function clouds(speed){
  for(let j=0;j<5;j++){
   const x=460-(j*139+speed)%540,y=34+j%3*35
   oval(paper,x,y,41,9);oval(paper,x-9,y-7,16,13);oval(paper,x+12,y-5,11,10)
  }
 }
 g.save();g.lineCap='round';g.lineJoin='round'
 if(id===4){
  // Steam train carrying a child past mustard fields.
  sky('#54aacc','#fff196');oval('#ffdc54',290,77,41);clouds(t*13)
  for(let i=0;i<6;i++)oval('#528a67',520-(i*122+t*20)%680,187,112,56+i%3*22)
  box('#e2b83b',0,189,400,111)
  for(let i=0;i<28;i++)oval(paper,430-(i*37+t*65)%480,198+i%7*12,4,2)
  box(ink,0,232,400,8)
  for(let i=0;i<16;i++)box('#744432',420-(i*32+t*88)%480,240,20,6)
  const x=-120+u*820
  local(x,0,0,()=>{
   for(let j=0;j<7;j++){
    const f=(t*1.7+j)%7
    oval('#fff6dfce',65-f*19,130-14*f+6*sin(f),7+3*f)
   }
   for(let j=1;j<=2;j++){
    const a=-60-145*j
    box('#136668',a,123,140,87);box(ink,a-3,115,146,11)
    for(let k=0;k<3;k++)box(paper,a+9+k*44,138,34,42)
    if(j===1){face(a+70,161);path('#c07148',6,a+84,179,a+98+7*sin(t*10),152)}
   }
   box(red,-60,112,62,94);box(ink,-67,104,75,11);box(paper,-48,126,37,37)
   box(ink,0,159,91,47);box(ink,54,133,20,36);box(red,47,126,34,11)
   box(gold,-343,200,440,10);oval(gold,90,174,9)
   for(const a of [-319,-231,-181,-86,-35,15,64]){
    oval(ink,a,216,18);oval(red,a,216,13)
    local(a,216,t*5,()=>{path(paper,3,-12,0,12,0);path(paper,3,0,-12,0,12)})
   }
  })
 }else if(id===5){
  // A glider pilot catches a falling star above the city.
  sky('#33216a','#fc715e');oval('#ffb34d',88,120,61)
  for(let i=0;i<16;i++){
   const x=430-(i*34+t*28)%480,y=160+34*sin(i*7)
   box('#542852',x,y,35,160)
   for(let j=0;j<4;j++)box(gold,x+9,y+10+j*20,11,6)
  }
  const x=-75+u*560,y=92+59*sin(PI*u)+11*sin(t*2)
  const catchUp=ease((t-3)/2.5)
  spark(270*(1-catchUp)+(x+40)*catchUp,(24+t*20)*(1-catchUp)+(y-3)*catchUp,19+3*sin(t*6))
  local(x,y,.16*cos(t*2),()=>{
   path(mint,0,-8,6,-70,-43,-40,3,-66,20,-13,19)
   path(paper,3,-55,-26,-20,6,-51,15)
   path(ink,13,-41,17,-19,14,3,6)
   path(gold,15,-20,10,8,6);path('#d68248',8,5,9,39,0)
   face(10,-13);oval(mint,9,-28,19,9);box(ink,-6,-18,34,7);box(paper,14,-17,8,3)
  })
  for(let i=0;i<11;i++)spark(x-45-(i*31+t*88)%115,y+9+13*sin(i),2+i%5)
  clouds(t*45+120)
 }else if(id===6){
  // A lantern courier lights the palace windows on a moonlit flight.
  sky('#191544','#77488d')
  for(let i=0;i<58;i++)spark(i*73%400,i*41%169,2+sin(i+t*3))
  oval(paper,307,63,38);oval('#352359',322,51,34)
  const x=-61+522*u,y=112+25*sin(t*1.25)
  for(const j of [0,1,2,3,4]){
   const a=28+j*86,h=165+34*cos(j*PI)
   box('#372049',a-34,h,68,200);oval('#1f827e',a,h,34,33)
   path(gold,3,a,h-32,a,h-48);oval(gold,a,h-48,4)
   for(const s of [-1,1]){
    const c=x>a-15?gold:ink
    oval(c,a+s*14,h+53,7,10);box(c,a+s*14-7,h+53,14,23)
   }
  }
  local(x,y,.1*sin(t*2),()=>{
   path(red,0,-63,-4,-37,5,40,3,65,-8,44,14,-40,16)
   path(gold,4,-58,0,-35,10,38,8,59,-3)
   oval(mint,0,-12,19,19);face(0,-38);oval('#e95158',-2,-54,22,9);oval(gold,7,-55,5)
   path('#c77e4c',6,11,-20,33,-31);path(paper,2,33,-31,33,-16);oval(gold,33,-14,9,12);spark(33,-14,10)
  })
 }else if(id===7){
  // A little mechanical gardener grows a sunflower.
  sky('#59b4a4','#ffeda0');clouds(t*11);box('#437353',0,232,400,68)
  const rise=ease((t-4)/4),h=144*rise
  path('#1d6945',8,273,241,273,236-h)
  for(const s of [-1,1])oval('#28975b',273+s*19*rise,228-h*.35,23*rise,10*rise)
  local(273,236-h,t*.45,()=>{
   for(let j=0;j<10;j++){g.rotate(PI/5);oval(gold,0,-31*rise,12*rise,23*rise)}
   oval('#843820',0,0,24*rise)
  })
  const x=50+87*ease(t/2)-87*ease((t-9)/3)
  local(x,180+3*sin(t*5),0,()=>{
   for(const s of [-1,1]){box(ink,s*20-6,26,12,30);oval(red,s*20,56,17,8)}
   box(gold,-30,-25,60,60);box(ink,-38,-74,76,53);box(mint,-32,-67,64,38)
   path(ink,4,0,-73,0,-91);oval(red,0,-93,8)
   for(const s of [-1,1])oval(ink,14*s,-49,5,7+3*sin(t*2))
   path(ink,9,24,0,47,-14,61,0)
   local(74,0,.67*ease(t-2)*(1-ease(t-6)),()=>{
    box('#365da1',-21,-19,44,37);path('#365da1',10,16,0,45,-25)
   })
   if(t>2.8&&t<7)for(let j=0;j<8;j++)oval('#a6edff',122+j*2,(t*86+j*9)%61,3,5)
  })
 }else{
  // Chalk fish leaves the blackboard and dives into a bowl.
  box('#9b522c',0,0,400,300);box('#144946',10,10,380,280)
  for(let i=0;i<8;i++)path('#ffffff16',2,28,48+i*30,370,48+i*30)
  oval('#95e8ee',293,211,64,57);oval('#188ea3',293,216,58,46);oval(paper,293,174,58,9)
  const jump=ease((t-3)/4),x=87+206*jump+17*sin(t*2),y=134+83*jump-109*sin(jump*PI)+7*sin(t*3)
  if(t<3){path(paper,5,x+30,y+9,x+70,y+65);oval('#d88243',x+61,y+54,14,19)}
  local(x,y,-.45*cos(jump*PI),()=>{
   const c=t<3?paper:'#ff9841'
   path(c,0,-22,0,-51,-21,-51,21);oval(c,0,0,34,21);oval(ink,16,-5,5);oval(paper,17,-7,2)
   path('#bc4b31',3,16,7,21,9,26,6)
  })
  for(let i=0;i<8;i++)spark(x-35-i*8,y+17*sin(i+t*3),2+i%4)
  for(let i=0;i<5;i++)oval('#b3f9ff',342+6*sin(i+t),235-(t*50+i*17)%80,3+i%3)
 }
 g.restore()
}
