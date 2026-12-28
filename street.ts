import {fitFighter} from './arin'
import {arinId,varsityId,vihaanId} from './gear'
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
 const look=p.asset??p.i
 const skin=[0xad623e,0x925336,0xbd7750,0x894b33][look%4],hair=0x211b1b
 const shirt=(p.team?[0xb32621,0xd4432a,0x942a2f]:[0x215b95,0x167caa,0x273f76])[look%3],jeans=p.team?0x292631:0x22304a
 const trim=p.team?0xffc781:0xb0e2ef,shade=p.team?0x721b20:0x132b4a
 const torso=shape(chest,shirt,[[-.03,0],[-.03,.183],[.065,.176],[.1,.168],[.19,.163],[.36,.205],[.46,.218],[.51,.195],[.57,.091],[.57,0]])
 torso.scale.set(1.1,1,.68)
 for(const [height,width,depth] of [[.065,.2,.123],[.087,.192,.12],[.32,.217,.14],[.478,.236,.15]]){
  const seam=shape(chest,height>.4?trim:shade,[[height,1],[height+.009,1]])
  seam.scale.set(width,1,depth)
 }
 const collar=shape(chest,shade,[[.533,.125],[.569,.099],[.575,.078]])
 collar.scale.z=.82
 box(chest,trim,.091,.397,.127,.05,.052,.009)
 box(chest,shade,.091,.4,.134,.033,.028,.008)
 box(chest,0x785539,0,.012,0,.37,.041,.219)
 box(chest,0xbca783,0,.015,.116,.057,.034,.013)
 for(let k=0;k<3;k++)box(chest,trim,(k-1)*.042,.4,-.14,.022,.089,.009).rotation.z=-.31

 oval(chest,skin,0,.588,0,.074,.117,.079)
 oval(chest,jeans,0,-.018,0,.194,.106,.127)
 const face=shape(head,skin,[[-.126,0],[-.119,.058],[-.068,.091],[.015,.1],[.084,.092],[.128,.052],[.139,0]])
 face.scale.z=1.12
 oval(head,hair,0,.075,-.023,.108,.084,.114)
 for(let j=0;j<11;j++){
  const a=j*.58
  oval(head,look%3===1?0x30201a:hair,.073*Math.sin(a),.102+Math.sin(3*a)*.008,.059*Math.cos(a),.036,look%3===0?.058:.035,.048).rotation.z=.32
 }
 oval(head,hair,0,.014,-.074,.098,.106,.058)
 oval(head,skin,0,-.02,.106,.019,.036,.022)
 if(look%3!==2)oval(head,0x35231d,0,-.086,.053,.079,.048,.051)
 oval(head,0x39261e,0,-.046,.111,.039,.009,.007)
 oval(head,0x713d32,0,-.06,.108,.035,.006,.006)
 const limbs=[-1,1].map(side=>{
  oval(head,skin,side*.099,-.009,0,.017,.032,.023)
  oval(head,0xcdb7a1,side*.042,.006,.101,.016,.006,.005)
  oval(head,0x211817,side*.04,.006,.106,.006,.006,.004)
  oval(head,skin,side*.058,-.021,.078,.025,.022,.017)
  if(look%3!==2)oval(head,hair,side*.079,-.055,.042,.016,.053,.026).rotation.z=-side*.25
  box(head,hair,side*.043,.025,.101,.045,.009,.006).rotation.z=side*.16
  const arm=group(chest,side*.218,.455),fore=group(arm,0,-.307)
  oval(arm,shirt,0,0,0,.087,.083,.091)
  shape(arm,shirt,[[-.176,0],[-.176,.077],[-.16,.081],[-.04,.088],[0,.081]])
  shape(arm,trim,[[-.168,.08],[-.153,.082]])
  oval(arm,skin,0,-.217,0,.065,.14,.068)
  oval(fore,skin,0,0,0,.052,.057,.052)
  shape(fore,skin,[[-.256,.037],[-.19,.042],[-.075,.061],[0,.05]])
  oval(fore,skin,0,-.289,.01,.052,.073,.054)
  oval(fore,skin,-side*.04,-.284,.037,.024,.042,.027)
  for(let k=0;k<4;k++)oval(fore,skin,(k-1.5)*.021,-.333,.028,.014,.024,.027)
  oval(fore,0xf1debd,0,-.223,0,.043,.03,.044)
  const thigh=group(body,side*.101,-.03),shin=group(thigh,0,-.43)
  shape(thigh,jeans,[[-.43,.067],[-.35,.077],[-.16,.1],[0,.099],[.036,.08]])
  oval(shin,jeans,0,0,0,.071,.082,.073)
  shape(shin,jeans,[[-.403,.061],[-.366,.067],[-.34,.061],[-.16,.077],[0,.067]])
  oval(shin,0x29292b,0,-.407,.052,.073,.061,.147)
  for(let a=0;a<4;a++)box(shin,0xc5c2bb,0,-.352-a*.005,.055+a*.018,.076,.006,.008)
  oval(shin,0xe7decc,0,-.444,.053,.074,.022,.148)
  ;[arm,fore,thigh,shin].forEach(bake)
  return {side,arm,fore,thigh,shin}
 })
 bake(head);bake(chest)
 if(p.asset===arinId||p.asset===varsityId||p.asset===vihaanId)fitFighter(chest,head,limbs,p.asset)
 const height=[1.03,.99,1.06,1][look%4]
 root.scale.set(1+(look%3)*.055,height,1)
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
  const kick=p.action==='kick'?a:0,punch=p.action==='punch'?a:0,duck=p.action==='dodge'?Math.sin(p.age*7):0
  const stride=Math.sin(p.stride)*p.walk
  body.position.y=.891+breath-.18*duck-.76*down+.023*Math.abs(stride)
  body.rotation.x=-down*1.56
  chest.rotation.set(.14+.18*duck-.35*kick-p.stun*2,-.34+.94*punch+.34*grip+struggle,.12*kick)
  head.rotation.y=-chest.rotation.y
  for(const {side,arm,fore,thigh,shin} of limbs){
   const jab=side===-1?punch:0,k=side===1?kick:0
   arm.rotation.set(-.66-.74*grip+struggle-jab*1.02-(p.block?.47:0)+stride*side*.19+down*.67,0,side*(.19+.35*kick))
   fore.rotation.x=-1.68+1.29*grip+1.58*jab-(p.block?.35:0)+down*1.49
   thigh.rotation.set(-.29+side*(.21+stride*.56)-1.47*k,0,side*(.19-.16*k))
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
 const gl=new T.WebGLRenderer({canvas,antialias:true})
 gl.setPixelRatio(Math.min(1.5,devicePixelRatio));gl.shadowMap.enabled=true
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(46,2,.05,75)
 scene.background=new T.Color(0xffdeb4);scene.fog=new T.FogExp2(0xffdaa9,.06)
 scene.add(new T.HemisphereLight(0xfff7ed,0xaa8c86,1.62))
 const sun=new T.DirectionalLight(0xffe4b8,2.65)
 sun.position.set(-5,12,-6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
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
  gl.dispose()
 }}
}
