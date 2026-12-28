import * as T from 'three'
import arinParts from './arinData.js'
import varsityParts from './varsityData.js'
import vihaanParts from './vihaanData.js'
import {arinId,varsityId,vihaanId,resolveLook} from './gear.js'
import look7 from './look7.js'
import look8 from './look8.js'
import look9 from './look9.js'
import look10 from './look10.js'
import look11 from './look11.js'
import look12 from './look12.js'
import look13 from './look13.js'
const meshes={[arinId]:arinParts,[varsityId]:varsityParts,[vihaanId]:vihaanParts,7:look7,8:look8,9:look9,10:look10,11:look11,12:look12,13:look13}
const fabrics=new Map()
function fabric(id){
 if(!fabrics.has(id)&&typeof document!=='undefined'){
  const name=id===vihaanId?'vihaan':'look'+id
  const print=new T.TextureLoader().load('/assets/'+name+'.webp')
  print.colorSpace=T.SRGBColorSpace
  fabrics.set(id,print)
 }
 return fabrics.get(id)||null
}

// World faces -Z. Street fighters face +Z and have separate elbow/knee pivots.
function buildPiece(id,name,x,y,world=true,half=0){
 const parts=meshes[id]
 const uv=[],fallback=[],xyz=[],colors=[],index=[],tone=new T.Color()
 for(const [hex,vertices,faces,coords,baked] of parts[name]){
  const offset=xyz.length/3
  tone.setHex(hex)
  for(let j=0;j<vertices.length;j+=3){
   xyz.push(vertices[j]/1000-x,vertices[j+1]/1000-y,vertices[j+2]/1000)
   colors.push(tone.r,tone.g,tone.b)
   if(id>=vihaanId){
    const i=j/3
    if(coords)uv.push(coords[i*2]/1024,coords[i*2+1]/1024)
    else uv.push(.01,.99)
    fallback.push(baked?baked[i]:hex)
   }
  }
  for(let j=0;j<faces.length;j+=3){
   const a=faces[j],b=faces[j+1],c=faces[j+2]
   const mid=vertices[a*3+1]+vertices[b*3+1]+vertices[c*3+1]
   if(half&&half!==(mid>=(name.startsWith('arm')?3030:1290)?1:-1))continue
   index.push(offset+a,offset+b,offset+c)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(index);g.computeVertexNormals()
 if(world)g.rotateY(Math.PI)
 if(uv.length){
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.userData.fallback=fallback
 }
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,map:uv.length?fabric(id):null}))
 mesh.castShadow=true
 return mesh
}
// Keep sport-specific hand targets and pedal motion independent of the outfit.
export function sportBody(player,seat,withLegs=false){
 const id=resolveLook(player.look,seat)
 const torso=buildPiece(id,'body',0,.82)
 const head=buildPiece(id,'head',0,1.55)
 const legs=withLegs?[-1,1].map(side=>{
  const leg=buildPiece(id,'leg'+(-side),-side*.1,.82)
  leg.position.set(side*.1,.82,0)
  return leg
 }):[]
 return {torso,head,legs}
}
export function character(id){
 const piece=buildPiece.bind(null,id)
 const player=new T.Group(),arms=[],legs=[]
 player.userData.articulated=true
 player.add(piece('body',0,0),piece('head',0,0))
 for(const side of [-1,1]){
  const leg=piece('leg'+(-side),-side*.1,.82),arm=piece('arm'+(-side),-side*.19,1.25)
  leg.position.set(side*.1,.82,0);arm.position.set(side*.19,1.25,0)
  player.add(leg,arm);legs.push(leg);arms.push(arm)
 }
 return {player,pose(step,speed){
  const swing=Math.sin(step)*speed*.085
  legs[0].rotation.x=arms[1].rotation.x=swing
  legs[1].rotation.x=arms[0].rotation.x=-swing
 }}
}
export function fitFighter(chest,head,limbs,id=arinId){
 const piece=buildPiece.bind(null,id)
 function replace(parent,mesh){
  for(const m of [...parent.children])if(m.isMesh){
   parent.remove(m);m.geometry.dispose();m.material.dispose()
  }
  parent.add(mesh)
 }
 replace(chest,piece('body',0,.855,false))
 replace(head,piece('head',0,1.585,false))
 for(const {side,arm,fore,thigh,shin} of limbs){
  arm.position.set(side*.19,.395,0);fore.position.y=-.24
  thigh.position.y=-.035;shin.position.y=-.39
  replace(arm,piece('arm'+side,side*.19,1.25,false,1))
  replace(fore,piece('arm'+side,side*.19,1.01,false,-1))
  replace(thigh,piece('leg'+side,side*.101,.82,false,1))
  replace(shin,piece('leg'+side,side*.101,.43,false,-1))
  // Align elbows and knees to the uploaded poses, including the camera arm.
  if(id>=7){
   const [elbow,knee]={
    7:[[-.425,.323],[-.18,.15]],8:[[-.335,.16],[-.20,.04]],
    9:[[-.23,.26],[-.10,.13]],10:[[-.33,.27],[-.08,.17]],
    11:[[-.23,.26],[-.12,.13]],12:[[-.32,.32],[-.14,.14]],13:[[-.23,.26],[-.10,.14]]
   }[id]
   const i=side<0?0:1
   fore.position.x=elbow[i]-side*.19
   shin.position.x=knee[i]-side*.101
   for(const joint of [fore,shin]){
    joint.children[0].geometry.translate(-joint.position.x,0,0)
    const cap=new T.Mesh(new T.SphereGeometry(joint===fore?.064:.078,10,8),
     new T.MeshStandardMaterial({color:id===13?(joint===fore?0xe29a72:0x30405a):joint===fore&&id===8?(i?0xffc327:0x0756b9):id===8||id===9?0x34547c:id===7&&joint===shin?0x817057:0x25232a}))
    joint.add(cap)
   }
   continue
  }
  for(const [parent,r,color] of [[fore,.051,id===vihaanId?0x25232a:id===varsityId?0xffefd9:0xefa875],[shin,.076,id===vihaanId?0x25232a:id===varsityId?0x242327:0x355782]]){
   parent.add(new T.Mesh(new T.SphereGeometry(r,10,8),new T.MeshStandardMaterial({color})))
  }
 }
}
