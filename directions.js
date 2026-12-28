import * as T from 'three'
import {places,floorAt} from './mohalla.js'
import {navigatorFor,distance} from './navigation.js'

export function directions(scene,walls){
 const find=navigatorFor(walls)
 const trail=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0x00ffcf}),600)
 trail.frustumCulled=false;trail.count=0
 const beacon=new T.Mesh(new T.ConeGeometry(.54,1.2,8),new T.MeshBasicMaterial({color:0xffba0d}))
 beacon.rotation.z=Math.PI;beacon.visible=false
 scene.add(trail,beacon)
 const dummy=new T.Object3D()
 let id=-1,last=null,info=null,until=0
 function select(i){
  id=i;last=null;info=null;trail.count=0;beacon.visible=false
 }
 function update(x,z,now){
  if(id<0)return null
  if(info?.arrived){if(now>until)select(-1);return info}
  const [name,,,,gx,gz]=places[id]
  const y=floorAt(gx,gz)
  beacon.visible=true;beacon.position.set(gx,y+2.9+.22*Math.sin(now*.004),gz)
  if(last&&distance(last,[x,z])<.22)return info
  last=[x,z]
  const path=find(last,id)
  trail.count=0
  if(!path.length)return info={name,path}
  let metres=0
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[u,v]=path[i]
   const len=distance(path[i-1],path[i]),angle=Math.atan2(u-a,v-b)
   const steps=Math.ceil(len/.55)
   for(let j=0;j<steps&&trail.count<600;j++){
    const t=(j+.5)/steps,px=a+(u-a)*t,pz=b+(v-b)*t
    const slope=(floorAt(px, pz+.15)-floorAt(px,pz-.15))/.3
    dummy.position.set(px,floorAt(px,pz)+.12,pz)
    dummy.rotation.set(-Math.atan(slope),angle,0)
    dummy.scale.set(.32,.052,len/steps*.91)
    dummy.updateMatrix();trail.setMatrixAt(trail.count++,dummy.matrix)
   }
   metres+=len
  }
  trail.instanceMatrix.needsUpdate=true
  if(metres<1.5&&Math.abs(floorAt(x,z)-y)<.6){
   trail.count=0;beacon.visible=false;until=now+3000
   return info={name,arrived:true,path:[]}
  }
  const [tx,tz]=path[1]
  return info={name,path,metres:Math.ceil(metres),bearing:Math.atan2(tx-x,z-tz)}
 }
 return {select,update}
}
