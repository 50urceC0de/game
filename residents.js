import {character} from './arin.js'
import {arinId,varsityId,vihaanId} from './gear.js'
import {advanceFood,foodPacket} from './streetFood.js'
import * as T from 'three'
import {floorAt} from './mohalla.js'
export const looks=[
 ['Veer','#ec5129','#bc6e43','#352428'],
 ['Meera','#176cba','#aa633e','#221c24'],
 ['Arjun','#008572','#85492e','#211d1a'],
 ['Tara','#90368c','#cf8550','#47241e'],
 ['Arin','#faf8f5','#efa875','#211b20'],
 ['Varsity','#262429','#efa875','#211b20'],
 ['Vihaan','#781fe0','#e09772','#211b20']
]
export function avatar(look){
 if(look===arinId||look===varsityId||look===vihaanId)return character(look)
 const [,shirt,skin,hair]=looks[look]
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
 g.fillStyle='#fff1d5';g.font='bold 45px system-ui';g.textAlign='center';g.fillText(name,192,60,348)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const tag=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
 tag.scale.set(2.24,.51,1);return tag
}
// Two draw calls for all nearby bodies, with separate sprites for readable names.
export function residents(scene,market){
 const templates=looks.map((_,i)=>avatar(i))
 const groups=[new T.BoxGeometry(),new T.SphereGeometry(.5,10,7)].map(g=>{
  const m=new T.InstancedMesh(g,new T.MeshStandardMaterial(),1200)
  m.count=0;m.frustumCulled=false;scene.add(m);return m
 })
 const rigs=new Map([arinId,varsityId,vihaanId].map(id=>[id,templates[id].player.children.map(part=>{
  const batch=new T.InstancedMesh(part.geometry,part.material,100)
  batch.count=0;batch.frustumCulled=false;scene.add(batch);return batch
 })]))
 const batches=groups.concat(...rigs.values())
 const active=new Map()
 function drop(p){market.clear(p.goal.id);scene.remove(p.tag);p.tag.material.map.dispose();p.tag.material.dispose()}
 return {sync(peers){
  const ids=new Set(peers.map(p=>p.id))
  for(const [id,row] of active)if(!ids.has(id)){drop(row);active.delete(id)}
  for(const p of peers){
   if(!active.has(p.id)){
    const tag=label(p.name);scene.add(tag)
    active.set(p.id,{tag,x:p.x,z:p.z,j:p.j,step:0})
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
   row.tag.visible=d<19
   if(d>34){market.clear(p.id);continue}
   const {player,pose}=templates[p.look]
   const y=floorAt(row.x,row.z)+row.j
   player.position.set(row.x,y,row.z);player.rotation.y=p.a
   row.tag.position.set(row.x,y+2.36,row.z)
   const size=Math.max(2.2,d*.24);row.tag.scale.set(size,size*.226,1)
   row.step+=dt*11;pose(row.step,Math.min(7,dist*9))
   row.meal=advanceFood(row.meal,now)
   market.draw(p.id,player,foodPacket(row.meal,now))
   player.updateMatrixWorld()
   for(const [i,m] of player.children.entries()){
    if(row.meal&&m===player.children.at(-1))continue
    if(rigs.has(p.look)){
     const batch=rigs.get(p.look)[i]
     batch.setMatrixAt(batch.count++,m.matrixWorld)
     continue
    }
    const batch=groups[Number(m.geometry.type==='SphereGeometry')]
    batch.setMatrixAt(batch.count,m.matrixWorld)
    batch.setColorAt(batch.count++,m.material.color)
   }
  }
  for(const g of batches){g.instanceMatrix.needsUpdate=true;if(g.instanceColor)g.instanceColor.needsUpdate=true}
 },dispose(){
  active.forEach(drop)
  templates.forEach(t=>t.player.children.forEach(m=>{m.geometry.dispose();m.material.dispose()}))
 }}
}
