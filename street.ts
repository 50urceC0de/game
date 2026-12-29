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
  const down=0,breath=Math.sin(t*3+p.i)*.008
  root.position.set(p.x,0,p.z);root.rotation.y=p.yaw
  const m=moves[p.action]
  const a=m?Math.sin(Math.PI*.5*Math.min(p.age/m.hit||0,1,(m.total-p.age)/(m.total-m.hit))):0
  const grip=p.holding>=0?1:p.action==='grab'?a:0
  const struggle=p.heldBy>=0?Math.sin(t*19)*.21:0
  const spin=p.action==='spin',power=p.action==='power',leap=p.action==='leap'
  const kick=spin||leap||p.action==='kick'?a:0,punch=power||p.action==='punch'?a:0,duck=p.action==='dodge'?Math.sin(p.age*7):0
  if(spin)root.rotation.y+=2*Math.PI*Math.min(1,p.age/m.hit)
  if(leap)root.position.y+=.4*Math.sin(Math.PI*p.age/m.total)
  if(power)root.translateZ(.24*a)
  const stride=Math.sin(p.stride)*p.walk
  body.position.y=.891+breath-.18*duck-.76*down+.023*Math.abs(stride)
  body.rotation.x=-down*1.56
  chest.rotation.set(.14+.18*duck-.35*kick-p.stun*2,-.34+(power?-1.2:.94)*punch+.34*grip+struggle,.12*kick)
  head.rotation.y=-chest.rotation.y
  for(const {side,arm,fore,thigh,shin} of limbs){
   const jab=side===(power?1:-1)?punch:0,k=side===1?kick:0
   arm.rotation.set(-.66-.74*grip+struggle-jab*1.02-(p.block?.47:0)+stride*side*.19+down*.67,0,side*(.19+.35*kick))
   fore.rotation.x=-1.68+1.29*grip+1.58*jab-(p.block?.35:0)+down*1.49
   thigh.rotation.set(-.29+side*(.21+stride*.56)-1.47*k,0,side*(.19-.16*k)+(spin?.65*k:0))
   shin.rotation.x=.44+Math.max(0,-stride*side)*.5-.39*k-.39*down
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
