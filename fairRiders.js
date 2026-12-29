import * as T from 'three'
import {avatar} from './residents.js'

export function seatedAvatar(look){
 const {player}=avatar(look)
 player.scale.setScalar(.86)
 player.position.y=-.60
 if(player.userData.articulated){
  for(const m of player.children.slice(2))m.rotation.x=m.position.y<1?1.44:.89
  return player
 }
 for(const m of player.children){
  if(m.position.y===.39){
   m.position.y=.76;m.position.z=-.30;m.rotation.x=1.44
  }
  if(m.position.y===1){m.rotation.x=.89;m.position.z=-.19}
 }
 return player
}
export function fairRiders(anchors){
 let offset=0,synced=false,current=null
 const guests=new Map(),point=new T.Vector3()
 function remove(m){
  m.removeFromParent()
  m.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
 }
 return {
  sync(data){
   if(data.retry||data.fairError)return
   const seats=data.fair?.seats||[]
   if(data.fair){
    const measured=data.fair.now+data.fair.lag-performance.now()
    offset=synced&&Math.abs(measured-offset)<1200?offset*.88+measured*.12:measured
    synced=true
   }
   current=null
   for(const [id,m] of guests)if(!seats.some(p=>p.id===id)){
    remove(m);guests.delete(id)
   }
   for(const p of seats){
    const anchor=anchors[p.ride][p.seat]
    if(!guests.has(p.id))guests.set(p.id,seatedAvatar(p.look))
    const rider=guests.get(p.id)
    rider.userData.nickname=p.name
    if(rider.parent!==anchor)anchor.add(rider)
    if(p.id===data.id)current=anchor
   }
  },
  names(mark){for(const rider of guests.values())mark(rider,rider.userData.nickname,rider,2.04)},
  clock:now=>(synced?offset+now:Date.now())/1000,
  get seated(){return !!current},
  view(camera,dir){
   current.getWorldPosition(point);point.y+=.68
   camera.position.copy(point).addScaledVector(dir,2.75)
   camera.lookAt(point)
  }
 }
}
