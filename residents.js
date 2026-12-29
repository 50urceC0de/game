import {character} from './arin.js'
import {modelIds,fighters,resolveLook} from './gear.js'
import {advanceFood,foodPacket} from './streetFood.js'
import * as T from 'three'
import {floorAt} from './mohalla.js'
export const looks=Object.fromEntries(modelIds.map(id=>[id,[fighters[id]]]))
export function avatar(look){return character(resolveLook(look))}
// Low-poly background visitors and vendors, separate from player models.
export function extra(look){
 const shirt=['#ec5129','#176cba','#008572','#90368c'][look],skin='#bc7950',hair='#352428'
 const player=new T.Group(),limbs=[]
 function part(color,x,y,z,w,h,d,round=false){
  const mesh=new T.Mesh(round?new T.SphereGeometry(.5,10,7):new T.BoxGeometry(),new T.MeshStandardMaterial({color}))
  mesh.scale.set(w,h,d);mesh.position.set(x,y,z);mesh.castShadow=true;player.add(mesh)
  return mesh
 }
 part(shirt,0,1.06,0,.58,.72,.36)
 part(skin,0,1.66,0,.51,.56,.5,true)
 part(hair,0,1.82,.025,.55,.34,.54,true)
 if(look%2)part(hair,0,1.61,.25,.32,.55,.26,true)
 if(look===2)part(shirt,0,1.84,-.17,.57,.085,.49)
 part(0xffd45d,0,1.22,.19,.58,.09,.02)
 for(const s of [-1,1]){
  part(0x312225,s*.1,1.65,-.224,.045,.065,.05,true)
  limbs.push(part(0x234967,s*.16,.39,0,.245,.77,.31),part(skin,s*.38,1,0,.16,.66,.26))
 }
 return {player,pose(step,speed){
  limbs.forEach((m,i)=>{
   const v=(i===0||i===3?1:-1)*Math.sin(step)*speed*.085
   m.rotation.x=v;m.position.z=-Math.sin(v)*.32;m.position.y=(i%2?1:.39)+.32*(1-Math.cos(v))
  })
 }}
}
function label(name){
 const c=document.createElement('canvas');c.width=384;c.height=88
 const g=c.getContext('2d')
 g.fillStyle='#123138e8';g.beginPath();g.roundRect(0,0,384,88,36);g.fill()
 g.fillStyle='#55f4a1';g.beginPath();g.arc(26,44,9,0,Math.PI*2);g.fill()
 g.fillStyle='#fff1d5';g.font='bold 48px system-ui';g.textAlign='center';g.fillText(name,202,60,309)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const tag=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
 tag.scale.set(2.24,.51,1);return tag
}
// Collect only avatars drawn this frame. Keep sprites outside animated skeletons.
export function nameplates(scene){
 const tags=new Map()
 function mark(key,name,model,height=2.38){
  if(!name||!model.visible)return
  let tag=tags.get(key)
  if(tag&&tag.name!==name){drop(tag);tag=null}
  if(!tag){
   tag=label(name);tag.name=name;tags.set(key,tag);scene.add(tag)
  }
  model.getWorldPosition(tag.position)
  tag.position.y+=height
  tag.userData.active=true
 }
 function drop(tag){
  scene.remove(tag);tag.material.map.dispose();tag.material.dispose()
 }
 function draw(camera){
  for(const [key,tag] of tags){
   if(!tag.userData.active){drop(tag);tags.delete(key);continue}
   tag.userData.active=false
   const d=camera.position.distanceTo(tag.position)
   tag.visible=d<35&&d>.7
   tag.material.opacity=Math.min(1,Math.max(0,(35-d)/5))
   const width=Math.max(1.28,Math.min(6,d*.29))
   tag.scale.set(width,width*.226,1)
  }
 }
 return {mark,draw}
}
export function residents(scene,market,mark=()=>{}){
 const templates=Object.fromEntries(modelIds.map(id=>[id,avatar(id)]))
 const rigs=new Map(modelIds.map(id=>[id,templates[id].player.children.map(part=>{
  const batch=new T.InstancedMesh(part.geometry,part.material,100)
  batch.count=0;batch.frustumCulled=false;scene.add(batch);return batch
 })]))
 const batches=Array.from(rigs.values()).flat()
 const active=new Map()
 function drop(p){market.clear(p.goal.id)}
 return {sync(peers){
  const ids=new Set(peers.map(p=>p.id))
  for(const [id,row] of active)if(!ids.has(id)){drop(row);active.delete(id)}
  for(const p of peers){
   if(!active.has(p.id)){
    active.set(p.id,{x:p.x,z:p.z,j:p.j,step:0})
   }
   const row=active.get(p.id)
   row.goal=p
   row.meal=p.food?{...p.food,start:performance.now()-p.food.age}:null
  }
 },draw(dt,pos){
  for(const g of batches)g.count=0
  const now=performance.now()
  for(const row of active.values()){
   const p=row.goal,dist=Math.hypot(p.x-row.x,p.z-row.z)
   const f=dist>6?1:1-Math.exp(-dt*10)
   row.x+=(p.x-row.x)*f;row.z+=(p.z-row.z)*f;row.j+=(p.j-row.j)*f
   const d=Math.hypot(pos.x-row.x,pos.z-row.z)
   if(d>34){market.clear(p.id);continue}
   const {player,pose}=templates[resolveLook(p.look)]
   const y=floorAt(row.x,row.z)+row.j
   player.position.set(row.x,y,row.z);player.rotation.y=p.a
   mark(row,p.name,player)
   row.step+=dt*11;pose(row.step,Math.min(7,dist*9))
   row.meal=advanceFood(row.meal,now)
   market.draw(p.id,player,foodPacket(row.meal,now))
   player.updateMatrixWorld()
   for(const [i,m] of player.children.entries()){
    if(row.meal&&m===player.children.at(-1))continue
    const batch=rigs.get(resolveLook(p.look))[i]
    batch.setMatrixAt(batch.count++,m.matrixWorld)
   }
  }
  for(const g of batches){g.instanceMatrix.needsUpdate=true;if(g.instanceColor)g.instanceColor.needsUpdate=true}
 },dispose(){
  active.forEach(drop)
  Object.values(templates).forEach(t=>t.player.children.forEach(m=>{m.geometry.dispose();m.material.dispose()}))
 }}
}
