import * as T from 'three'
import {rides} from './rides.js'
const red=0xb04431,gold=0xe4ac4b,teal=0x367b72,ink=0x213842,cream=0xffe6ac
const tau=Math.PI*2
export function buildFair({town,put,wall,signs,wheel,carousel,gondolas}){
 const anchors={}
 function group(parent,x,y,z){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
 }
 function seat(parent,key,index,x,y,z,yaw=Math.PI){
  const g=group(parent,x,y,z)
  g.rotation.y=yaw
  ;(anchors[key]??=[])[index]=g
 }
 const box=(g,...args)=>put(g,'box',...args)
 const oval=(g,...args)=>put(g,'round',...args)
 for(const {name,x,z} of Object.values(rides))signs.push([name,x,name==='Giant Wheel'?4.2:3.5,z+2.2,3.9])
 gondolas.forEach((cab,i)=>seat(cab,'wheel',i,0,-.23,0))
 for(let i=0;i<10;i++){
  const a=tau*i/10
  seat(carousel,'carousel',i,Math.sin(a)*3,1.85,Math.cos(a)*3,-Math.PI/2+a)
 }
 // Suspended pirate ship. The seats and the hull pivot as one rigid assembly.
 const ship=group(town,-7,6,-33)
 wall(-7,-33,10,2.5,6.5)
 for(const s of [-1,1]){
  for(const side of [-1,1])box(town,teal,-7+side*2,3,-33+s*1.32,.21,7,.21,side*.57)
  box(ship,gold,2*s,-2.36,0,.12,6.2,.12,s*.69)
  box(ship,red,s*3.7,-4.33,0,2,.65,1.8,s*.52)
  oval(ship,gold,4.55*s,-3.75,0,.47,.47,.47)
 }
 box(town,gold,-7,6,-33,.45,.45,3.35)
 box(ship,red,0,-4.81,0,6.5,.6,1.8)
 for(const side of [-1,1]){
  box(ship,gold,0,-4.87,side*.91,6.56,.085,.05)
  box(ship,ink,0,-3.94,side*.82,6.7,.08,.09)
  for(let i=-3;i<=3;i++)box(ship,ink,i,-4.23,side*.82,.06,.58,.06)
 }
 for(let i=0;i<6;i++){
  const x=i-2.5
  box(ship,cream,x,-4.38,0,.85,.28,.8)
  seat(ship,'columbus',i,x,-4.24,0)
 }
 // A dragon boat rocks on the pond, independently of the overhead swing.
 const dragon=group(town,7,1,-32)
 wall(7,-32,10,3.2,3)
 oval(town,0x32a8b3,7,.06,-32,10.5,.28,3.6)
 oval(dragon,teal,0,0,0,9.3,1.24,2)
 box(dragon,gold,0,.26,.82,7.8,.18,.16)
 for(let i=0;i<6;i++){
  const x=i-2.5
  box(dragon,red,x,.55,0,.93,.21,1.37)
  seat(dragon,'dragon',i,x,.66,0)
 }
 oval(dragon,teal,3.76,.84,0,1.2,2.6,1.3)
 oval(dragon,teal,4.1,1.99,0,1.8,1.17,1.37)
 oval(dragon,red,4.73,1.82,0,1.05,.32,1.03)
 for(const s of [-1,1]){
  oval(dragon,cream,4.27,2.19,s*.6,.38,.38,.21)
  oval(dragon,ink,4.32,2.19,s*.68,.18,.2,.14)
  put(dragon,'cone',gold,3.68,2.65,s*.39,.46,1.06,.46,.37)
 }
 for(let i=0;i<5;i++)put(dragon,'cone',gold,-4-i*.16,.46+i*.24,0,.59,.94,.59,.7)
 // Constant-speed train using arc length along the oval.
 const curve=new T.EllipseCurve(3,-47,8,2.55,0,tau)
 wall(3,-47,18,6.7,3)
 for(let i=0;i<100;i++){
  const p=curve.getPointAt(i/100),v=curve.getTangentAt(i/100),yaw=Math.atan2(v.x,v.y)
  box(town,0x876447,p.x,.09,p.y,1.48,.09,.16,0,yaw)
  for(const s of [-1,1])box(town,ink,p.x+s*.49*v.y,.19,p.y-s*.49*v.x,.09,.12,.66,0,yaw)
 }
 const cars=[]
 for(let i=0;i<5;i++){
  const car=group(town,0,.21,0);cars.push(car)
  const paint=[red,gold,teal,0x2759ac,red][i]
  box(car,paint,0,.55,0,1.18,.52,1.78)
  for(const s of [-1,1])for(const z of [-.53,.53])
   put(car,'disc',ink,s*.56,.27,z,.55,.17,.55,Math.PI/2)
  if(!i){
   box(car,teal,0,1.12,-.38,1,1.3,.9)
   box(car,gold,0,1.82,-.38,1.39,.18,1.25)
   put(car,'disc',ink,0,1.15,.51,.42,.86,.42)
   oval(car,cream,0,.67,.89,.41,.41,.25)
  }else{
   for(const side of [-1,1]){
    box(car,gold,side*.595,.55,0,.035,.08,1.76)
    box(car,ink,side*.56,1.12,0,.055,.06,1.52)
    for(const end of [-1,1])box(car,ink,side*.56,.97,end*.73,.055,.34,.055)
   }
   box(car,paint,0,1,-.54,1.18,.61,.2)
   seat(car,'train',i-1,0,.81,0)
  }
 }
 return {anchors,animate(t){
  wheel.rotation.z=(t*.13)%tau
  for(const cab of gondolas)cab.rotation.z=-wheel.rotation.z
  carousel.rotation.y=(t*.44)%tau
  ship.rotation.z=Math.sin(t*1.21)*.82
  dragon.rotation.z=Math.sin(t*1.65)*.15
  dragon.position.y=1.18+.15*Math.cos(t*1.65)
  cars.forEach((car,i)=>{
   const u=((t/18-i*.066)%1+1)%1,p=curve.getPointAt(u),v=curve.getTangentAt(u)
   car.position.set(p.x,.21,p.y);car.rotation.y=Math.atan2(v.x,v.y)
  })
 }}
}
