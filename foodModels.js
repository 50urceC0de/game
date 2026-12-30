import * as T from 'three'
import {stalls,foods,duration,handoff} from './streetFood.js'
import {extra} from './residents.js'
const cream=0xffefbb,orange=0xf1650d,green=0x489934,red=0xe03823,brown=0x854322
const clamp=t=>Math.min(1,Math.max(0,t))
const ease=t=>{const u=clamp(t);return u*u*(3-2*u)}
const vec=(...p)=>new T.Vector3(...p)
function part(group,geo,color,x,y,z){
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color}))
 m.position.set(x,y,z);group.add(m);return m
}
function oval(g,c,x,y,z,w,h,d){
 const m=part(g,new T.SphereGeometry(.5,9,7),c,x,y,z)
 m.scale.set(w,h,d);return m
}
function cup(g,c,x,y,z,r,b,h,n=12){
 return part(g,new T.CylinderGeometry(r,b,h,n),c,x,y,z)
}
function link(m,a,b){
 const v=b.clone().sub(a)
 m.position.lerpVectors(a,b,.5);m.scale.y=v.length()
 m.quaternion.setFromUnitVectors(vec(0,1,0),v.normalize())
}
export function dish(item){
 const g=new T.Group()
 if(item==='jalebi'){
  for(let i=0;i<5;i++){
   const a=i*1.257
   part(g,new T.TorusGeometry(.083,.024,6,14),i%2?0xffa30a:orange,.065*Math.sin(a),.065*Math.cos(a),i*.009)
  }
 }else if(item==='samosa'){
  cup(g,0xf1aa3c,0,.025,0,.015,.19,.31,3)
  for(let i=0;i<6;i++)oval(g,0xbd641e,.03*i-.075,-.12,.083,.045,.035,.036)
 }else if(item==='chai'||item==='juice'){
  const tea=item==='chai'
  cup(g,tea?0xbe6038:0xd4ed82,0,0,0,.126,.081,.31)
  cup(g,tea?0x89421a:0xb7d744,0,.16,0,.118,.118,.012)
  cup(g,cream,0,.105,0,.121,.117,.04)
  if(!tea){
   cup(g,red,.065,.209,0,.012,.012,.2).rotation.z=-.32
   cup(g,green,-.112,.16,0,.065,.065,.03).rotation.x=1.57
  }
 }else if(item==='candy'||item==='kulfi'){
  cup(g,cream,0,-.12,0,.022,.022,.35)
  if(item==='candy'){
   for(let i=0;i<7;i++)oval(g,i%2?0xff92cf:0xffb2de,.08*Math.sin(i),.12+i*.03,.07*Math.cos(i),.29,.33,.29)
  }else{
   cup(g,0xffda80,0,.09,0,.063,.102,.31)
   for(let i=0;i<10;i++)oval(g,green,.075*Math.sin(i),.015+.021*i,.075*Math.cos(i),.03,.035,.022)
  }
 }else if(item==='golgappe'){
  oval(g,0xf3a73a,0,0,0,.32,.29,.32)
  cup(g,brown,0,.128,0,.081,.075,.026)
  oval(g,green,.01,.143,0,.117,.02,.1)
 }else{
  cup(g,0xf2d698,0,-.055,0,.21,.12,.125)
  cup(g,item==='pav'?orange:0xdf9126,0,.006,0,.195,.195,.023)
  if(item==='pav')oval(g,0xfab452,-.05,.079,0,.23,.153,.22)
  if(item==='chowmein')for(let i=0;i<6;i++)
   part(g,new T.TorusGeometry(.13,.013,5,12),0xffc453,.03*Math.sin(i),.04+.009*i,0).rotation.x=1.5+i*.04
  for(let i=0;i<14;i++)oval(g,[cream,green,red,0xf8bc36][i%4],Math.sin(i*2.4)*.14,.035+.022*(i%3),Math.cos(i*2.4)*.14,.05,.037,.054)
 }
 return g
}
function remove(g){
 g.removeFromParent()
 g.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})
}
export function buildFoodMarket(scene){
 const vendors=stalls.map((s,i)=>{
  const {player:v}=extra(i)
  v.position.set(s.x,.035,-28.51);v.rotation.y=Math.PI
  const shirt=v.children[0]
  shirt.material.color.setHex([0xce4630,0x178670,0x2665ba,0x973480][i])
  const arm=v.children.at(-1);arm.visible=false
  const hand=oval(v,arm.material.color,0,0,0,.17,.18,.18)
  const sleeve=cup(v,arm.material.color,0,0,0,.079,.079,1)
  cup(v,cream,0,2,0,.28,.29,.19)
  cup(v,shirt.material.color,0,1.95,0,.292,.292,.057)
  scene.add(v)
  s.menu.forEach((key,j)=>{
   const g=dish(key)
   g.position.set(s.x+(j-1)*.85,1.36,-27.38)
   g.scale.setScalar(1.26);scene.add(g)
  })
  return {v,sleeve,hand}
 })
 const guests=new Map()
 function clear(id){
  const obj=guests.get(id)
  if(obj){remove(obj.group);guests.delete(id)}
 }
 function draw(id,body,m){
  if(!m){clear(id);return}
  let o=guests.get(id)
  const skin=body.userData.articulated?new T.Color(0xefa875):body.children.at(-1).material.color
  if(!o||o.item!==m.item){
   clear(id)
   const group=new T.Group(),food=dish(m.item)
   group.add(food);scene.add(group)
   o={group,food,item:m.item,upper:cup(group,skin,0,0,0,.079,.073,1),lower:cup(group,skin,0,0,0,.073,.065,1),
    palm:oval(group,skin,0,0,0,.168,.16,.165),mouth:oval(group,0x70281c,0,1.55,-.212,.112,.039,.035)}
   guests.set(id,o)
  }
  const {group,food,upper,lower,palm,mouth}=o
  group.position.copy(body.position);group.quaternion.copy(body.quaternion)
  const receiving=m.phase==='receive',eating=m.phase==='eat'
  const t=clamp(m.age/handoff),progress=eating?clamp(m.age/duration):0
  const cycle=progress*3%1,lift=eating?ease(cycle/.39)*(1-ease((cycle-.59)/.38)):0
  const reach=receiving?Math.sin(Math.PI*t):0
  const shoulder=body.userData.articulated?vec(.19,1.25,0):vec(.35,1.32,0)
  const hand=vec(.36,1.1,-.51).lerp(vec(.1,1.48,-.357),lift)
  hand.lerp(vec(.23,1.44,-.64),reach)
  const elbow=vec(.46,.98,-.18).lerp(vec(.4,1.13,-.39),lift).lerp(vec(.39,1.24,-.33),reach)
  palm.position.copy(hand)
  link(upper,shoulder,elbow);link(lower,elbow,hand)
  mouth.scale.y=.035+.08*lift+.024*(eating&&cycle>.6?Math.abs(Math.sin(cycle*32)):0)
  food.position.copy(hand);food.position.y+=.11
  const tall=m.item==='kulfi'||m.item==='candy'
  food.position.y-=lift*(tall?.21:foods[m.item][3]?.12:.06)
  food.position.z-=lift*(tall?.025:.075)
  if(receiving){
   const {v,hand:vendorHand,sleeve}=vendors[m.stall]
   const give=ease(t/.46)*(1-ease((t-.56)/.44))
   vendorHand.position.set(.34,1.32+.22*give,-.45-.86*give)
   link(sleeve,vec(.37,1.32,0),vendorHand.position)
   const src=group.worldToLocal(v.localToWorld(vendorHand.position.clone()))
   src.y+=.11
   const u=ease((t-.37)/.32)
   food.position.lerp(src,1-u);food.position.y+=Math.sin(u*Math.PI)*.18
  }
  food.rotation.x=foods[m.item][3]?lift*.91:lift*.3
  food.scale.setScalar(foods[m.item][3]?.9:.92-.16*Math.floor(progress*3+.4))
 }
 return {draw,clear,begin(now){
  vendors.forEach(({v,hand,sleeve},i)=>{
   hand.position.set(.34,1.12+.09*Math.sin(now*.003+i),-.45)
   link(sleeve,vec(.37,1.32,0),hand.position)
   v.children[1].rotation.y=Math.sin(now*.001+i)*.21
  })
 }}
}
