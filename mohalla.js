import {inWorld} from './worldBounds.js'
import {haveli} from './haveli.js'
import {patang} from './patang.js'
import {benchDetails,fountain} from './chowkFinish.js'
import {fairMaterial,thela} from './fairFinish.js'
import {furnish} from './tvHouse.js'
import {furnishPawnShop} from './pawnHouse.js'
import {floorAt} from './proximity.js'
export {floorAt}
import {townBirds} from './townBirds.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {mountains} from "./horizon.js"
import {stage} from './magic.js'
import {stalls} from './streetFood.js'
import {buildFair} from './fairModel.js'
import * as T from 'three'

// World units are metres. North is negative Z. Last two values are arrival points.
export const places=[
 ['Mohalla Chowk','Town square',0,0,0,9],
 ['Mela','Fairground',0,-34,0,-25],
 ['Kanche','Mitti Maidan',-34,-34,-34,-28],
 ['Patang','Rooftop',34,-34,34,-29],
 ['Gilli Danda','School ground',-34,0,-34,3],
 ['Street Fight','Purani Gali',34,0,34,1],
 ['Cycle Race','Colony circuit',0,34,0,44],
 ['Boat Race','Monsoon canal',34,34,28,43],
 ['Bagh','Neighbourhood park',-34,34,-34,44],
 ['Jaadu Show','Mela east road',...stage,17,-30],
 ['TV wala ghar','Purani Gali',25,8,25,13],
 ['Pawn Shop','Purani Gali antiques',25,-8,30,-8],
 ['Bhoot Bangla','Patang wali gali',66,-38,58,-38]
]
// Only retain the two fixed maps. Start loading before the town geometry is built.
const townMaps=new Map()
function townTexture(name){
 if(!globalThis.document?.createElementNS)return null
 if(!townMaps.has(name)){
  const map=new T.TextureLoader().load('/assets/mohalla-'+name+'.webp',undefined,undefined,()=>townMaps.delete(name))
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  townMaps.set(name,map)
 }
 return townMaps.get(name)
}
export function buildTown(textured=true){
 const dust=textured?townTexture('dust'):null
 const brickMap=textured?townTexture('brick'):null
 const town=new T.Group(),walls=[],batches=new Map()
 let seed=486
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const shapes={box:new T.BoxGeometry(),round:new T.SphereGeometry(.5,10,7),disc:new T.CylinderGeometry(.5,.5,1,16),cone:new T.ConeGeometry(.5,1,16),ring:new T.TorusGeometry(1,.035,6,48)}
 const material=new T.MeshStandardMaterial({roughness:.87})
 const tmp=new T.Object3D()
 let inFair=false
 function put(parent,type,color,x,y,z,w,h,d,rz=0,ry=0,rx=0){
  if(!batches.has(parent))batches.set(parent,{})
  const batch=batches.get(parent)
  if(inFair && type!=='timber')type='fair:'+type
  tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix()
  ;(batch[type]??=[]).push([tmp.matrix.clone(),new T.Color(color)])
 }
 const box=(...a)=>put(town,'box',...a),ball=(...a)=>put(town,'round',...a),disc=(...a)=>put(town,'disc',...a)
 const wall=(x,z,w,d,h)=>walls.push({x,z,w,d,h})
 const cream=0xffebbc,red=0xdf4930,blue=0x206887,ink=0x27383e,gold=0xffb828,wood=0x85462c,green=0x188976
 const flags=[red,gold,green,cream,blue,0xe96891]
 const plaster=[0xe09059,0xf8bf59,0x76b6ad,0xd77964,0xffd89b,0x7aa2bc]
 // Keep foliage variation independent of the town layout seed.
 let foliageSeed=927
 const random=()=>((foliageSeed=foliageSeed*16807%2147483647)/2147483647)
 shapes.bough=new T.CylinderGeometry(.31,.55,1,8)
 shapes.crown=new T.IcosahedronGeometry(.5,2)
 const points=shapes.crown.attributes.position
 const shades=new T.BufferAttribute(new Float32Array(points.count*3),3)
 for(let i=0;i<points.count;i++){
  const x=points.getX(i),y=points.getY(i),z=points.getZ(i)
  const r=1+.13*Math.sin(25*x+17*y)*Math.cos(23*z-13*y)+.09*Math.sin(12*z+9*x)
  points.setXYZ(i,x*r,y*r,z*r)
  const v=.68+y*.65+(r-1)*.7
  shades.setXYZ(i,v,v+.05,v*.89)
 }
 shapes.crown.setAttribute('color',shades)
 shapes.crown.computeVertexNormals()
 shapes.sprig=new T.IcosahedronGeometry(.5,0)
 const foliage=new T.MeshStandardMaterial({vertexColors:true,roughness:1})
 function tree(x,z){
  const h=3+rand()*1.7+(x===24&&z===-13?2.6:0),phase=random()*6.28,spread=.85+random()*.32
  const bark=random()<.5?0x70503a:0x604437
  wall(x,z,.55,.55,h)
  put(town,'bough',bark,x,h/2,z,.59,h,.59)
  for(let i=0;i<5;i++){
   const a=phase+i*2.4,u=Math.cos(a),v=Math.sin(a)
   const reach=(1.1+random()*.65)*spread,rise=.95+random()*.85
   const base=h-1.25+i*.19
   put(town,'bough',bark,x+u*reach/2,base+rise/2,z+v*reach/2,.24,Math.hypot(reach,rise),.24,-Math.atan2(reach,rise),-a)
   put(town,'bough',bark,x+.29*u,.14,z+.29*v,.23,.71,.24,-2.04,-a)
   const size=(2.5+random())*spread
   for(let j=0;j<9;j++){
    const angle=a+j*2.4,dy=(j-4)*.21,radius=size*.47*Math.sqrt(1-dy*dy)
    put(town,'sprig',[0x345836,0x567b39,0x859f43][Math.floor(j/3)],
     x+u*reach+Math.cos(angle)*radius,base+rise+.52+dy*1.2,z+v*reach+Math.sin(angle)*radius,
     .82,.52,.74,dy*.6,angle)
   }
   put(town,'crown',[0x548044,0x799b44,0x426f43,0x679444,0x8ba548][i],x+u*reach,base+rise+.52,z+v*reach,size,2.1+random(),size*.91,random()*.45,a)
  }
  put(town,'crown',0x91ad50,x,h+2.02,z,3.7*spread,2.7,3.3*spread,0,phase)
 }
 // A shared chipped limewash layer lets the existing masonry show through.
 const washes=[]
 function limewash(x,z,w,d,h,color){
  const g=new T.BoxGeometry(w+.018,h,d+.018,1,12,1)
  const p=g.attributes.position,c=new T.Color(color)
  const tones=new T.BufferAttribute(new Float32Array(p.count*3),3)
  for(let i=0;i<p.count;i++){
   const y=p.getY(i)+h/2,shade=.57+.43*Math.min(1,y/1.65)
   tones.setXYZ(i,c.r*shade,c.g*shade,c.b*shade)
  }
  g.setAttribute('color',tones)
  washes.push(g.translate(x,h/2,z))
 }
 function paintLanes(){
  const n=256,data=new Uint8Array(n*n*4)
  const field=Float32Array.from({length:n*n},()=>random())
  const mix=(a,b,t)=>a+(b-a)*t
  function noise(x,y){
   const a=Math.floor(x),b=Math.floor(y),k=a+b*n
   return mix(mix(field[k],field[k+1],x-a),mix(field[k+n],field[k+n+1],x-a),y-b)
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=(x+y*n)*4
   const wear=.43*noise(x/29,y/24)+.26*noise(x/10,y/9)+.18*noise(x/4,y/4)+.13*random()-.34*Math.max(0,1-y/57)
   const tint=176+58*wear+32*random()+19*noise(x/2,y/48)
   data[i]=data[i+1]=data[i+2]=Math.min(255,tint)
   data[i+3]=wear<.34?0:255
  }
  const map=new T.DataTexture(data,n,n)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.colorSpace=T.SRGBColorSpace
  map.needsUpdate=true
  const mesh=new T.Mesh(mergeGeometries(washes),new T.MeshStandardMaterial({map,vertexColors:true,alphaTest:.5,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
  mesh.name='Mohalla limewash'
  mesh.receiveShadow=true
  town.add(mesh)
  washes.forEach(g=>g.dispose())
 }
 // Use metre-based UVs so a school wall and a narrow parapet have the same brick size.
 const masonry=[]
 function bricks(x,y,z,w,h,d,tint){
  if(!textured)return box(tint.clone().multiply(new T.Color(0xb77558)),x,y,z,w,h,d)
  const g=new T.BoxGeometry(w,h,d),{position,normal,uv}=g.attributes
  const color=new T.BufferAttribute(new Float32Array(position.count*3),3)
  const offset=masonry.length*.381966
  for(let i=0;i<position.count;i++){
   const side=normal.getX(i)!==0,top=normal.getY(i)!==0
   uv.setXY(i,offset+uv.getX(i)*(side?d:w)/8.8,offset+uv.getY(i)*(top?d:h)/9.6)
   const light=top ? .83 : position.getY(i)<0 ? .62 : 1
   color.setXYZ(i,tint.r*light,tint.g*light,tint.b*light)
  }
  g.setAttribute('color',color)
  masonry.push(g.translate(x,y,z))
 }
 const lime=0xbca789
 // Stable per address, independent of layout and tree random numbers.
 function houseFinish(x,z){
  if(z===0 && x===25)return 1
  if(z===0 && x===43)return 2
  const hash=T.MathUtils.euclideanModulo(Math.sin(x*12.9898+z*78.233)*43758.5453,1)
  return Math.floor(hash*3)
 }
 function house(x,z,w,d,h,c,finish=houseFinish(x,z)){
  const paint=[0x386562,0x535f47,0x764833,0x435964][Math.abs(x+z)%4|0]
  bricks(x,h/2,z,w,h,d,new T.Color(c).lerp(new T.Color(0xffffff),.71))
  if(textured && finish)limewash(x,z,w,d,h,finish===1?0xe1a598:0xa7bd98)
  wall(x,z,w,d,h)
  box(0x706050,x,.15,z,w+.08,.3,d+.08)
  box(0x655446,x,h-.19,z,w+.12,.14,d+.12)
  box(lime,x,h,z,w+.35,.29,d+.35)
  box(ink,x+1,h+.85,z,1.1,1.5,1.1)
  for(const s of [-1,1]){
   const f=z+s*(d/2+.04)
   box(0x473329,x,1.22,f,1.48,2.44,.13)
   for(const leaf of [-1,1])box(paint,x+leaf*.335,1.18,f+s*.08,.64,2.26,.08)
   box(0x292425,x,1.2,f+s*.14,.45,.065,.05)
   box(lime,x,2.52,f,1.82,.16,.48)
   for(let j=0;j<h-1;j+=3.3)for(const side of [-1,1]){
    const a=x+side*w*.31
    box(paint,a,j+1.82,f,1.34,1.57,.14)
    box(0x332e29,a,j+1.82,f+s*.075,1.15,1.34,.03)
    for(const v of [-.39,0,.39])box(0x847668,a,j+1.82+v,f+s*.11,1.22,.043,.045)
    box(lime,a,j+2.66,f,1.7,.15,.62)
    box(ink,a,j+1.82,f,.1,1.57,.2)
   }
   for(let j=1;j<h-1;j+=3.3)for(const side of [-1,1])
    box(ink,x+s*(w/2+.03),j+.64,z+side*d*.25,.12,1.46,1.3)
  }
 }
 // Keep the old collision heights. Bake the surface colours and metre-scale UVs into one batch.
 const surfaces=[]
 function soil(c,x,y,z,w,h,d,round=false){
  if(!textured)return (round?disc:box)(c,x,y,z,w,h,d)
  const g=(round?shapes.disc:shapes.box).clone().scale(w,h,d).translate(x,y,z)
  const {position:p,uv}=g.attributes,colors=new T.BufferAttribute(new Float32Array(p.count*3),3)
  const tint=new T.Color(c)
  for(let i=0;i<p.count;i++){
   uv.setXY(i,p.getX(i)/12,p.getZ(i)/12)
   colors.setXYZ(i,tint.r,tint.g,tint.b)
  }
  g.setAttribute('color',colors)
  surfaces.push(g)
 }
 soil(0xb4b879,0,-.45,0,240,.8,240)
 soil(0xe7c39c,0,-.18,0,104,.36,104)
 for(const [, ,x,z] of places.slice(0,9))soil(0xffdfac,x,.008,z,28,.016,28)
 for(const i of [-17,17]){
  soil(0x988e83,i,.013,0,6,.02,103);soil(0x988e83,0,.014,i,103,.02,6)
  for(const k of [-1,1]){
   soil(0xc2a787,i+k*2.74,.024,0,.52,.002,103)
   soil(0xc2a787,0,.026,i+k*2.74,103,.002,.52)
  }
  for(let j=-48;j<50;j+=4){
   if(Math.abs(Math.abs(j)-17)<4)continue
   const len=1.1+.48*Math.sin(j*7+i)
   soil(0xdecda8,i,.03,j,.095,.01,len);soil(0xdecda8,j,.03,i,len,.01,.095)
  }
 }
 for(let i=-48;i<=48;i+=8)for(const s of [-1,1]){
  house(i,s*55,7.8,8,4+Math.floor(rand()*3)*3,plaster[Math.floor(rand()*6)])
  house(s===1&&(i===-40||i===-32)?75:s*55,i,8,7.8,4+Math.floor(rand()*3)*3,plaster[Math.floor(rand()*6)])
  if(i%16===0){if((s<0&&i!==0)||i>0)tree(i,s*49);tree(s*49,i)}
  rand() // preserve the town layout seed
 }
 town.add(mountains())
 for(const x of [-13,13])for(const z of [-46,-23,-11,11,23,46])tree(x,z)
 for(const z of [-13,13])for(const x of [-45,-24,24,45])tree(x===24&&z===13?22:x,z)
 // Courtyard, fountain and radial paving
 soil(0xcf8667,0,.035,0,20,.035,20,true);soil(0xffeac4,0,.06,0,18,.025,18,true)
 const flow=fountain(town,textured)
 wall(0,0,6,6,2.9)
 function bench(x,z){
  benchDetails(put,town,x,z)
  wall(x,z,3,.9,1.4)
 }
 for(const x of [-7,7])for(const z of [-6,6])bench(x,z)
 function bunting(z,x=0,w=20){
  for(const s of [-1,1])disc(wood,x+s*w/2,2.7,z,.15,5.4,.15)
  for(let i=0;i<24;i++){
   const u=(i+.5)/24,y=5.3-Math.sin(u*Math.PI),a=x+w*(u-.5)
   box(wood,a,y,z,w/24+.05,.046,.045,-Math.cos(u*Math.PI)*Math.PI/w)
   put(town,'cone',flags[i%6],a,y-.32,z,.56,.65,.08,Math.PI)
  }
 }
 bunting(-9);bunting(11);bunting(-22);bunting(-30);bunting(6,34,11)
 // School and earthen marble court
 house(-34,-10,22,5,4.1,0xe69b47,0)
 for(let i=-43;i<=-25;i+=3)disc(cream,i,1.72,-6,.36,3.44,.36)
 box(red,-34,3.6,-6.5,22,.33,3.6)
 soil(0xe3aa73,-34,.035,1,17,.035,11)
 box(cream,-34,.06,4,5,.025,.12)
 soil(0xe3aa73,-34,.04,-34,22,.04,22,true)
 for(const r of [5,9])put(town,'ring',cream,-34,.09,-34,r,r,.9,0,0,Math.PI/2)
 for(const x of [-44,-24]){tree(x,-43);bench(x,-39)}
 // Rooftop with a continuous sloped approach from the south
 bricks(34,2,-35,20,4,18,new T.Color(0xf5e4cb))
 box(cream,34,3.97,-35,20.2,.1,18.2)
 box(0xd89457,34,1.9,-22,4,.2,Math.sqrt(80),0,0,Math.atan(.5))
 for(const s of [-1,1]){
  box(red,34+s*9.8,4.34,-35,.4,.68,18)
  box(red,34+s*5.95,4.34,-26,7.9,.68,.4)
  box(blue,34+s*6,1.6,-25.95,2,2,.16)
 }
 box(red,34,4.34,-44,20,.68,.4)
 for(let i=0;i<2;i++){
  const x=23+rand()*22,y=9+rand()*11,z=-36-rand()*10
  const kite=patang(town,flags[i%6])
  kite.position.set(x,y,z)
  kite.rotation.z=i?.32:-.42
 }
 // Old lane with shop shutters, awnings and fight markings
 for(const s of [-1,1])for(let i=-1;i<=1;i++){
  const x=34+s*9,z=i*8
  if(x===25&&z===8){
   furnish({box,ball,disc,wall,bricks:(...args)=>bricks(...args,new T.Color(0xffdfb9))})
   continue
  }
  if(x===25&&z===-8){
   furnishPawnShop({box,ball,disc,wall,
    wood:(...args)=>put(town,'timber',...args),
    painted:(...args)=>put(town,'fair:box',...args),
    bricks:(...args)=>bricks(...args,new T.Color(0xdcc2a0))})
   continue
  }
  house(x,z,7,7.9,5+(i+1)*1.6,plaster[i+2+s])
  if(z===0){
   for(const side of [-1,1]){
    for(let j=-2;j<=2;j++)box(0x776858,x-s*3.61,4.94,z+side*1.975+j*.22,.06,1.46,.035)
    box(lime,x-s*3.65,4.18,z+side*1.975,.38,.13,1.52)
   }
   for(let j=1;j<17;j++)box(0x384948,x-s*3.67,j*.17,z,.04,.028,4.67)
  }
  box(0x516967,x-s*3.56,1.5,z,.2,3,4.7)
  for(let k=0;k<9;k++)box(k%2?0x9f4937:lime,x-s*4.15,3.24,z+(k-4)*.57,1.6,.15,.58,s*.18)
 }
 put(town,'ring',cream,34,.07,0,4,4,.8,0,0,Math.PI/2)
 // Cycle circuit and starting grid
 disc(ink,0,.04,34,25,.04,24);disc(0x84a948,0,.08,34,16,.045,15)
 for(let i=0;i<48;i++){
  const a=i*Math.PI/24
  box(i%2?red:cream,Math.sin(a)*12.5,.15,34+Math.cos(a)*12,1.62,.24,.32,0,a)
 }
 for(let i=0;i<8;i++)for(let j=0;j<2;j++)box((i+j)%2?cream:ink,j*.52,.09,41.9+i*.52,.52,.03,.52)
 // Canal, bridge, paper boats
 box(0x359eb0,34,.04,34,8,.05,28)
 for(const s of [-1,1])box(0xa77559,34+4.2*s,.19,34,.4,.35,28)
 for(let i=0;i<60;i++)box(0x94dccd,31+rand()*6,.077,21+rand()*26,rand()+.3,.02,.075)
 for(let i=0;i<18;i++)box(wood,29.32+i*.55,.17,34,.51,.3,3.2)
 for(const s of [-1,1]){
  box(wood,34,1.14,34+s*1.56,10,.15,.16)
  for(let i=-4;i<=4;i+=2)box(wood,34+i,.65,34+s*1.56,.14,1,.14)
 }
 inFair=true
 // Mela gate and striped food carts
 for(const x of [-4,4]){box(red,x,2.7,-23,.75,5.4,.75);wall(x,-23,.75,.75,5.4)}
 box(red,0,5.2,-23,9,1.3,.8)
 for(let i=-8;i<=8;i++)ball(gold,i*.49,5.84,-22.55,.24,.24,.24)
 const signs=[]
 wall(...stage,3.2,2.2,1.9)
 for(let i=0;i<4;i++){
  const x=stalls[i].x,z=-28
  wall(x,z,3.8,2,3.2)
  thela(put,town,x,i)
  signs.push([stalls[i].name,x,3.42,z+1,3.65])
 }
 const wheel=new T.Group(),carousel=new T.Group(),gondolas=[]
 town.add(wheel,carousel);wheel.position.set(-6,8.8,-41);carousel.position.set(7,0,-39)
 wall(-6,-41,10,4,16);wall(7,-39,9,9,6)
 for(const s of [-1,1])box(blue,-6+s*2,4.4,-41, .44,9.8,.65,s*.43)
 const vintage=[0xac4334,0xd49a35,0x36776f,0x546e93,0xc56138,0x739151]
 for(const r of [5.8,6.6])put(wheel,'ring',cream,0,0,0,r,r,4)
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,x=Math.cos(a)*6.6,y=Math.sin(a)*6.6
  put(wheel,'box',gold,x/2,y/2,0,6.6,.11,.12,a)
  for(const side of [-1,1]){
   const t=a+side*Math.PI/12
   put(wheel,'box',vintage[i%6],Math.cos(t)*4.78,Math.sin(t)*4.78,0,4,.07,.09,t+side*.46)
  }
  const cab=new T.Group();wheel.add(cab);gondolas.push(cab);cab.position.set(x,y,.56)
  const color=vintage[i%6]
  put(cab,'box',color,0,-.67,0,1.65,.88,1.26)
  for(const s of [-1,1]){
   put(cab,'box',gold,0,-.75,s*.64,1.65,.065,.035)
   put(cab,'box',ink,0,.16,s*.59,1.51,.054,.055)
   for(const side of [-1,1])put(cab,'box',color,side*.74,.46,s*.59,.055,1.39,.055)
   put(cab,'box',color,0,1.07,s*.65,1.74,.11,.065)
  }
  put(cab,'box',cream,0,1.18,0,1.75,.15,1.36)
  for(const s of [-1,1])put(cab,'box',ink,s*.71,.4,0,.08,1.6,.1)
 }
 disc(gold,-6,8.8,-40.6,2,.5,2,0,0,Math.PI/2)
 disc(red,7,.32,-39,9,.6,9);disc(gold,7,3,-39,.68,6,.68)
 put(town,'cone',0xb94331,7,5.2,-39,10,2.6,10)
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8
  box(cream,7+2.5*Math.cos(a),5.22,-39-2.5*Math.sin(a),5.64,.075,.15,-.48,a)
  box(vintage[i%6],7+4.88*Math.cos(a+Math.PI/16),3.81,-39-4.88*Math.sin(a+Math.PI/16),.09,.27,1.95,0,a+Math.PI/16)
 }
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5,x=Math.sin(a)*3,z=Math.cos(a)*3
  put(carousel,'disc',gold,x*.81,2.3,z*.81,.13,3.6,.13)
  put(carousel,'round',vintage[i%6],x,1.48,z,1.78,.78,.72,0,a)
  const horse=(c,u,y,v,w,h,d,tilt=0)=>put(carousel,'round',c,x+u*Math.cos(a)+v*Math.sin(a),y,z-u*Math.sin(a)+v*Math.cos(a),w,h,d,tilt,a)
  horse(cream,.65,1.89,0,.5,1.03,.5,-.37)
  horse(cream,.99,2.19,0,.85,.46,.48,-.3)
  horse(wood,1.31,2.08,0,.26,.32,.43)
  horse(wood,-.05,1.79,0,.73,.17,.76)
  horse(wood,-.9,1.27,0,.23,.92,.24,-.49)
  for(const side of [-1,1]){
   horse(ink,.99,2.28,side*.218,.081,.083,.045)
   horse(cream,.78,2.46,side*.135,.13,.31,.14,.29)
   for(const end of [-1,1]){
    horse(cream,end*.58,1.05,side*.21,.2,.77,.21,end*.29)
    horse(wood,end*.68,.74,side*.21,.23,.19,.23)
   }
  }
  ball(cream,7+x*1.6,3.92,-39+z*1.6,.5,.5,.5)
 }
 inFair=false
 // The new lane continues east from the side of the Patang terrace.
 soil(0x907761,61,-.12,-38,22,.24,20)
 soil(0xb7a18a,51,.019,-38,18,.028,4)
 for(const z of [-47.6,-28.4]){
  bricks(61,1.48,z,20.8,2.96,.48,new T.Color(0xb4ac96))
  box(0x624638,61,3,z,20.85,.14,.62)
  wall(61,z,20.8,.48,3)
 }
 bricks(70.65,2,-38,.46,4,19.3,new T.Color(0x968274))
 wall(70.65,-38,.46,19.3,4)
 tree(60.5,-44.43)
 tree(60.5,-30)
 const hauntFrame=haveli({town,put,wall,bricks})
 soil(0xa9bc6f,-34,.033,34,27,.04,27)
 for(const x of [-44,-38,-30,-24])for(const z of [25,39]){tree(x,z);bench(x,z+2)}
 for(const [name,,x,z] of places.slice(0,9))signs.push([name,x,name==='Patang'?6.5:name==='Mela'?5.2:3.6,name==='Mela'?-22.5:z+7,5.6])
 if(textured){
  if(washes.length)paintLanes()
  const ground=new T.Mesh(mergeGeometries(surfaces),new T.MeshStandardMaterial({map:dust,vertexColors:true,roughness:1}))
  ground.name='Dusty lanes'
  ground.receiveShadow=true
  town.add(ground)
  surfaces.forEach(g=>g.dispose())
  const map=brickMap
  const homes=new T.Mesh(mergeGeometries(masonry),new T.MeshStandardMaterial({map,vertexColors:true,roughness:1}))
  homes.name='Old brick homes'
  homes.castShadow=homes.receiveShadow=true
  town.add(homes)
  masonry.forEach(g=>g.dispose())
 }
 inFair=true
 const fair=buildFair({town,put,wall,signs,wheel,carousel,gondolas})
 const enamel=textured?fairMaterial():material,timber=textured?fairMaterial(true):material
 for(const [parent,batch] of batches)for(const [kind,items] of Object.entries(batch)){
  const painted=kind.startsWith('fair:')
  const shape=kind==='timber'?'box':painted?kind.slice(5):kind
  const finish=painted?enamel:kind==='timber'?timber:kind==='crown'?foliage:material
  const mesh=new T.InstancedMesh(shapes[shape],finish,items.length)
  items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
  mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh)
 }
 const birds=townBirds(town)
 return {town,walls,signs,...fair,animate(t){hauntFrame(t);fair.animate(t);birds(t);flow(t)}}
}
export function canStep(walls,x,z,y){
 if(!inWorld(x,z)||Math.abs(floorAt(x,z)-y)>.46)return false
 if(Math.abs(x-34)<10.3&&z>-44.3&&z<-25.75&&floorAt(x,z)<3.5)return false
 if(Math.abs(x-34)<4.55&&z>19.9&&z<48.1&&Math.abs(z-34)>=1.4)return false
 return !walls.some(b=>Math.abs(x-b.x)<b.w/2+.32&&Math.abs(z-b.z)<b.d/2+.32)
}
