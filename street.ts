import {pixelRatio} from './renderBudget'
import {fitFighter} from './arin'
import {resolveLook} from './gear'
import {ragdoll} from './ragdoll'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import dirt from './earth.webp'
import {moves} from './fight.js'

function group(parent,x=0,y=0,z=0){
 const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o
}
function mesh(parent,geo,color,x,y,z){
 const o=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.84}))
 o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o
}
function box(p,c,x,y,z,w,h,d){return mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z)}
function oval(p,c,x,y,z,w,h,d){
 const o=mesh(p,new T.SphereGeometry(1,16,12),c,x,y,z);o.scale.set(w,h,d);return o
}
function shape(p,c,profile){
 const geo=new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),20)
 return mesh(p,geo,c,0,0,0)
}
// Bake rigid parts once, retaining separate joints for animation.
function bake(p){
 const list=[]
 for(const o of [...p.children]){
  if(!o.isMesh||o.material.map)continue
  o.updateMatrix()
  const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  geo.applyMatrix4(o.matrix);geo.deleteAttribute('uv')
  const colors=new Float32Array(geo.attributes.position.count*3)
  for(let i=0;i<colors.length;i+=3)o.material.color.toArray(colors,i)
  geo.setAttribute('color',new T.BufferAttribute(colors,3))
  list.push(geo);p.remove(o);o.material.dispose();o.geometry.dispose()
 }
 if(list.length){
  const m=mesh(p,mergeGeometries(list),0xffffff,0,0,0)
  m.material.vertexColors=true
  list.forEach(g=>g.dispose())
 }
}
function smooth(value:number){
 const u=Math.min(1,Math.max(0,value))
 return u*u*(3-2*u)
}
function model(scene,p){
 const root=group(scene),body=group(root,0,.93),chest=group(body),head=group(chest,0,.73)
 const look=resolveLook(p.asset,p.i)
 const limbs=[-1,1].map(side=>{
  const arm=group(chest),fore=group(arm),thigh=group(body),shin=group(thigh)
  return {side,arm,fore,thigh,shin}
 })
 fitFighter(chest,head,limbs,look)
 let fall=null
 return (t,dt)=>{
  if(!p.hp){
   if(!fall)fall=ragdoll(root,body,chest,head,limbs)
   fall(dt);return
  }
  // Use the simulation hit frame as the peak, including on interpolated network poses.
  const m=moves[p.action],age=p.age
  const hit=m?.hit||.22,end=m?.total||.44
  const prep=m?smooth(age/(hit*.44))*(1-smooth((age-hit*.44)/(hit*.56))):0
  const extend=m?smooth((age-hit*.32)/(hit*.68))*(1-smooth((age-hit)/((end-hit)*.78))):0
  const load=m?smooth(age/(hit*.7))*(1-smooth((age-hit)/(end-hit))):0
  const power=p.action==='power',spin=p.action==='spin',leap=p.action==='leap'
  const kicking=spin||leap||p.action==='kick',boxing=power||p.action==='punch'
  const kick=kicking?extend:0,coil=kicking?load:0
  const fist=boxing?extend:0,wind=boxing?prep:0
  const duck=p.action==='dodge'?load:0
  const grip=p.holding>=0?1:p.action==='grab'?extend:0
  const struggle=p.heldBy>=0?Math.sin(t*19)*.21:0
  const recoil=smooth(p.stun/.25)
  const stride=Math.sin(p.stride)*p.walk
  const breath=Math.sin(t*3+p.i)
  const twist=power?-1:1
  const turn=spin?smooth(age/hit)*Math.PI*2:0
  const lift=leap ? .43*Math.sin(Math.PI*smooth((age-.045)/(end-.09))):0
  root.position.set(p.x,0,p.z)
  root.rotation.y=p.yaw+turn
  root.translateZ((power ? .21:.11)*fist+.11*kick-.05*wind-.05*recoil)
  const blend=1-Math.exp(-Math.min(.1,dt)*38)
  const guard=body.userData.guard=T.MathUtils.lerp(body.userData.guard||0,Number(!!p.block),blend)
  body.position.set(-.095*coil+.035*wind*twist,.897+.008*breath+.022*Math.abs(stride)-.14*duck-.055*wind-.045*guard+lift-.06*recoil,0)
  body.rotation.y=.13*stride+twist*(.24*fist-.19*wind)-.18*coil
  chest.rotation.set(.12+.25*duck+.16*fist-.39*coil-.4*recoil+.07*guard,
   -.22+.22*load+twist*(.39*fist-.4*wind)+.28*grip+struggle-.16*stride,
   .16*coil+.11*recoil-.08*twist*wind)
  head.rotation.set(-.08+.13*guard+.12*recoil,-.8*chest.rotation.y,-.55*chest.rotation.z)
  for(const {side,arm,fore,thigh,shin} of limbs){
   const striking=side===-twist
   const jab=striking?fist:0,draw=striking?wind:0
   const k=side===1?kick:0,chamber=side===1?coil:0
   const bend=.24*duck+.14*wind+.12*guard+.12*recoil
   // Elbow leads the fist. The other hand stays up at the cheek.
   arm.rotation.set(-.74-.73*grip+struggle-.89*jab+.38*draw-.43*guard+.18*stride*side+.25*recoil+.39*coil*side,
    side*(.62*jab+.18*grip),side*(.17+.44*coil+.12*draw-.16*jab))
   fore.rotation.x=-1.82+1.4*grip+1.74*jab-.19*guard+.67*coil+.2*recoil
   // Fold the shin before and after contact, keep the weight over the supporting leg.
   thigh.rotation.set(-.28+side*(.2+stride*.53)-bend-1.18*chamber-.58*k+.82*lift,
    -.16*side*coil,side*(.18-.13*chamber)+(spin ? .38*k:0))
   shin.rotation.x=.45+Math.max(0,-stride*side)*.51+2*bend+1.02*chamber-1.39*k+lift*.64
  }
 }
}
function street(scene){
 const set=group(scene)
 const soil=new T.TextureLoader().load(dirt)
 soil.colorSpace=T.SRGBColorSpace;soil.wrapS=soil.wrapT=T.RepeatWrapping;soil.repeat.set(5,10)
 const road=box(scene,0xa79380,0,-.06,0,20,.12,44)
 road.material.map=soil;road.castShadow=false
 for(const side of [-1,1]){
  const wall=side*7.6
  box(set,0x9f8975,wall,.08,0,4,.16,40)
  for(let j=-3;j<=3;j++){
   const z=j*5,h=5+(j+4)%3
   box(set,[0xe6a377,0xe5ce99,0x6baaab,0xc37a69][(j+3)%4],wall+side*1.7,h/2,z,5,h,4.98)
   box(set,0x3f5556,wall-side*.87,1.43,z,.16,2.66,3.45)
   for(let i=0;i<15;i++)box(set,0x65797a,wall-side*.98,.27+i*.161,z,.04,.024,3.42)
   for(let i=0;i<10;i++)box(set,i%2?0xb5362a:0xffdf9e,wall-side*1.52,2.93,z-2.025+i*.45,1.55,.12,.45).rotation.z=side*.24
   box(set,0xefdbbb,wall-side*.91,h,z,.64,.2,4.98)
   box(set,0x27424a,wall-side*.85,4.14,z,.2,1.57,2.8)
   box(set,0xd5c0a0,wall-side*1.32,3.45,z,1.28,.16,3.8)
   for(let i=0;i<12;i++)box(set,0x383739,wall-side*1.9,3.9,z-1.77+i*.32,.035,.9,.036)
   box(set,0x373537,wall-side*1.9,4.35,z,.05,.05,3.59)
   box(set,0x242426,wall+side,h+.65,z,1.3,1.3,1.3)
   if(j%2){
    box(set,0x56534c,side*5.85,3,z,.15,6,.15)
    for(let k=0;k<3;k++)box(set,0x241e21,side*(5.6+k*.21),5.64,0,.018,.018,38)
   }
   const label=document.createElement('canvas');label.width=512;label.height=88
   const c=label.getContext('2d')!
   c.fillStyle=j%2?'#882b1d':'#0b5054';c.fillRect(0,0,512,88)
   c.fillStyle='#ffeeb5';c.font='bold 46px sans-serif';c.textAlign='center'
   c.fillText(['SHARMA TEA','GUPTA KIRANA','DELHI CYCLES','RAJU AUTO'][j+3&3],256,60)
   const sign=mesh(set,new T.PlaneGeometry(3.8,.65),0xffffff,wall-side*1.08,2.47,z)
   sign.rotation.y=-side*Math.PI/2;sign.material.map=new T.CanvasTexture(label);sign.material.map.colorSpace=T.SRGBColorSpace
  }
 }
 for(const side of [-1,1]){
  box(set,0xc79d75,0,1.6,side*14,16,3.2,2)
  for(let j=-3;j<=3;j++){
   box(set,0x854f32,j*2,.95,side*11,.28,2,.28)
   for(let k=0;k<4;k++)oval(set,k%2?0x638139:0x405d39,j*2+.52*Math.cos(k*2),2.6+.4*k,side*11,1.4,1.3,1.6)
  }
  for(let i=0;i<18;i++){
   const f=mesh(set,new T.ConeGeometry(.19,.4,3),[0xf49324,0xffe2b7,0x00a889][i%3],i*.63-5.4,4+Math.abs(i-9)*.057,side*6)
   f.rotation.z=Math.PI
  }
 }
 bake(set)
}
export function view(canvas,g,seat=0){
 const mobile=matchMedia("(pointer:coarse)").matches
 const gl=new T.WebGLRenderer({canvas,antialias:!mobile})
 gl.setPixelRatio(pixelRatio(mobile?1.25:1.5));gl.shadowMap.enabled=true
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(46,2,.05,75)
 scene.background=new T.Color(0xffdeb4);scene.fog=new T.FogExp2(0xffdaa9,.06)
 scene.add(new T.HemisphereLight(0xfff7ed,0xaa8c86,1.62))
 const sun=new T.DirectionalLight(0xffe4b8,2.65)
 sun.position.set(-5,12,-6);sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?512:1024)
 Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,far:40})
 sun.shadow.normalBias=.018;scene.add(sun)
 street(scene)
 const actors=g.people.map(p=>model(scene,p))
 let angle=(g.people[seat].team?0:Math.PI)-.72,finish=0
 function draw(t,dt,orbit){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  if(canvas.width!==Math.floor(w*gl.getPixelRatio())||canvas.height!==Math.floor(h*gl.getPixelRatio()))gl.setSize(w,h,false)
  cam.aspect=w/h;cam.updateProjectionMatrix()
  actors.forEach(f=>f(t,dt))
  const self=g.people[seat],p=self.hp?self:g.people.find(o=>o.team===self.team&&o.hp)||self,q=g.people[p.target]
  const desired=Math.atan2(q.x-p.x,q.z-p.z)-.72+orbit
  angle+=Math.atan2(Math.sin(desired-angle),Math.cos(desired-angle))*(1-Math.exp(-dt*6))
  const x=p.x*.64+q.x*.36,z=p.z*.64+q.z*.36
  finish=T.MathUtils.damp(finish,g.winner===null?0:1,4,dt)
  const r=3.22+finish*1.85+Math.min(1.9,(actors.length-2)*.29)+Math.min(2.6,Math.hypot(q.x-p.x,q.z-p.z)*.25)
  cam.position.set(T.MathUtils.clamp(x-r*Math.sin(angle),-5.23,5.23),1.73+finish*.95+Math.min(1.35,(actors.length-2)*.21)+g.impact*.4,T.MathUtils.clamp(z-r*Math.cos(angle),-9,9))
  if(Math.hypot(cam.position.x-x,cam.position.z-z)<2.5)cam.position.y+=2.6
  cam.lookAt(x,.9,z);gl.render(scene,cam)
  return angle
 }
 return {draw,dispose(){
  scene.traverse((o:any)=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()})
  sun.shadow.dispose();gl.dispose()
 }}
}
