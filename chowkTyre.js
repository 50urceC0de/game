import * as T from 'three'
import {floorAt} from './proximity.js'

export function chowkTyre(scene,player,clear){
 const wheel=new T.Group(),rubber=new T.Group(),radius=.395
 wheel.add(rubber)
 scene.add(wheel)
 function band(r,t,color,arc=Math.PI*2){
  const mesh=new T.Mesh(new T.TorusGeometry(r,t,10,48,arc),new T.MeshStandardMaterial({color,roughness:.9}))
  rubber.add(mesh)
  return mesh
 }
 band(.36,.035,0x212023)
 for(const side of [-1,1]){
  band(.349,.004,0xab824e).position.z=side*.033
  band(.364,.006,0xf7b638,.35).position.z=side*.033
 }
 rubber.rotation.y=Math.PI/2
 const arm=player.children.at(-1)
 let held=false,spin=0,travel=0
 function rest(x,z){
  held=false
  wheel.rotation.set(0,.55,0)
  wheel.position.set(x,floorAt(x,z)+radius,z)
 }
 rest(1.2,6.1)
 function near(){
  const {x,y,z}=player.position
  return Math.hypot(x-wheel.position.x,z-wheel.position.z)<2&&y-floorAt(x,z)<.1
 }
 function drop(){
  if(!held)return
  const {x,z}=wheel.position
  if(clear(x,z))rest(x,z)
  else rest(player.position.x,player.position.z)
 }
 function toggle(){
  if(held)drop()
  else if(near())held=true
 }
 function turn(target,dt){
  if(!held)return target
  const angle=player.rotation.y-Math.PI,d=target-angle
  return angle+T.MathUtils.clamp(Math.atan2(Math.sin(d),Math.cos(d)),-7*dt,7*dt)
 }
 function draw(distance){
  if(!held)return
  const a=player.rotation.y,s=Math.sin(a),c=Math.cos(a)
  const x=player.position.x+.29*c-.43*s,z=player.position.z-.29*s-.43*c
  if(!clear(x,z)){drop();return}
  travel+=distance
  spin+=distance/radius
  rubber.rotation.x=-spin
  wheel.rotation.y=a
  wheel.position.set(x,floorAt(x,z)+radius,z)
  arm.rotation.x=.6+.14*Math.sin(travel*4)
 }
 return {toggle,drop,turn,draw,get held(){return held},status:()=>held?'Drop':near()?'Pick':null,position:wheel.position}
}
