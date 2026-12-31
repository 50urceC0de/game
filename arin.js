import * as T from 'three'
import arinParts from './arinData.js'
import varsityParts from './varsityData.js'
import {cartoon} from './cartoon.js'
import {arinId,varsityId,vihaanId,resolveLook} from './gear.js'
const meshes={[arinId]:arinParts,[varsityId]:varsityParts}
const fabrics=new Map()
function fabric(id){
 if(!fabrics.has(id)&&globalThis.document?.createElementNS){
  const name='toon'+id
  const print=new T.TextureLoader().load('/assets/'+name+'.webp')
  print.colorSpace=T.SRGBColorSpace
  print.anisotropy=4
  fabrics.set(id,print)
 }
 return fabrics.get(id)||null
}

// World faces -Z. Street fighters face +Z and have separate elbow/knee pivots.
// Preserve independent geometry for joint translations and per-player disposal.
const templates=new Map()
function buildPiece(id,name,x,y,world=true,half=0){
 const key=[id,name,x,y,world,half].join(':')
 let template=templates.get(key)
 if(!template){
  template=pieceGeometry(id,name,x,y,world,half)
  if(templates.size>=72)templates.delete(templates.keys().next().value)
  templates.set(key,template)
 }
 const g=template.clone()
 g.userData={...template.userData}
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({roughness:1,vertexColors:true,map:g.attributes.uv?fabric(id):null}))
 mesh.castShadow=true
 return mesh
}
function pieceGeometry(id,name,x,y,world,half){
 const parts=meshes[id]??=cartoon(id)
 const uv=[],fallback=[],xyz=[],colors=[],index=[],tone=new T.Color()
 for(const [hex,vertices,faces,coords,baked] of parts[name]){
  const offset=xyz.length/3
  tone.setHex(hex)
  for(let j=0;j<vertices.length;j+=3){
   let px=vertices[j],py=vertices[j+1]
   if(id===varsityId&&name==='head'){
    const angle=-11*Math.PI/180,dx=px+28,dy=py-1580
    px=dx*Math.cos(angle)-dy*Math.sin(angle)
    py=1580+dx*Math.sin(angle)+dy*Math.cos(angle)
   }
   if(name==='head'&&id===arinId){
    // Sharper brows, narrow frames and an angular chin.
    if(hex===0x211b20&&py<1645&&vertices[j+2]>90)py+=(Math.abs(px)-15)*.34
    if(py>1524&&py<1591&&vertices[j+2]>105)py=1561+(py-1561)*.84
    if(py<1490)px*=1-.14*(1490-py)/90
    if(hex===0x422a21)py+=px*.10
   }
   if(name==='head'&&id===varsityId){
    if(hex===0x211b20||hex===0x33272a){
     py-=Math.max(0,1610-py)*.27
     px+=Math.sign(px)*Math.max(0,1580-py)*.09
    }
    if(hex===0xefa875&&py>1710)py-=.17*(py-1710)
    if(hex===0x382522)py-=Math.max(0,1510-py)*.27
    if(hex===0x422a21)px*=1.15
    if(py<1510)px*=1-.06*Math.min(1,(1510-py)/82)
   }
   xyz.push(px/1000-x,py/1000-y,vertices[j+2]/1000)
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
 return g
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
  if(id>=vihaanId){
   // Rotate each lower segment about its own seam, keeping neutral positions fixed.
   for(const [joint,offset,r] of [[fore,.058,.061],[shin,.021,.074]]){
    joint.position.x=side*offset
    joint.children[0].geometry.translate(-joint.position.x,0,0)
    const upper=joint===fore?arm:thigh
    const colors = upper.children.find(m => m.isMesh).geometry.attributes.color
    const color=new T.Color().fromBufferAttribute(colors,0)
    joint.add(new T.Mesh(new T.SphereGeometry(r,10,8),new T.MeshStandardMaterial({color})))
   }
   continue
  }
  for(const [parent,r,color] of [[fore,.051,id===varsityId?0xffefd9:0xefa875],[shin,.076,id===varsityId?0x242327:0x355782]]){
   parent.add(new T.Mesh(new T.SphereGeometry(r,10,8),new T.MeshStandardMaterial({color})))
  }
 }
}
