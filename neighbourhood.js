import * as T from 'three'

const pi=Math.PI, sin=Math.sin, cos=Math.cos
const ink=0x2a2430,white=0xfff1cf,grey=0xc1b8ab,skin=0xba7247,gold=0xffb726,red=0xcd343d,teal=0x008f86
const sides=[-1,1]
const mod=(n,d)=>((n%d)+d)%d
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const hash=i=>mod(sin(i*79.87+5.13)*43579.23,1)

// The two concentric lanes turn around the four corners of the Chowk.
export function lane(distance,outer){
 const r=outer?5.25:2.75,straight=26,side=straight+pi*r/2
 const along=mod(outer?distance:-distance,side*4)
 const quarter=Math.floor(along/side),u=along-quarter*side
 const turn=Math.max(0,u-straight)/r
 let x=-13+Math.min(u,straight)+r*sin(turn),z=-13-r*cos(turn)
 for(let i=0;i<quarter;i++)[x,z]=[-z,x]
 return {x,z,yaw:pi/2-quarter*pi/2-turn+(outer?0:pi)}
}
export const routes=[
 // cow, centre X/Z, half-width/depth, seconds per circuit
 [true,-34,33,7,3.3,44],[true,10,0,1.05,4,36],[true,-37,-47,6,.9,41],
 [false,-10,0,1.25,4,16],[false,0,11,7,1.25,19],
 [false,43,-47,4,1,15],[false,-35,45,8,1.5,24],[false,0,-11,7,1.3,20]
]
export function animalPath(index,t){
 const [,cx,cz,w,d,period]=routes[index]
 const u=mod(t/period+index*.34,1),a=2*pi*ease(u/.85)
 return {x:cx+w*cos(a),z:cz+d*sin(a),yaw:Math.atan2(-w*sin(a),d*cos(a)),phase:a}
}
export const gates=[[-8,-49],[8,49],[40,-49],[-40,49],[-24,-49],[-8,49],[-24,49],[24,-49]]
// A shared clock gives visitors the same family scene without extra network traffic.
export function familyEvent(t){
 const slot=Math.floor(t/36),age=mod(t,36)-hash(slot)*9
 const gate=4+mod(slot*2+Math.floor(hash(slot+11)*2),4)
 const beat=age-6-hash(slot+29)*6
 return {gate,age,visible:age>=0&&age<21,reach:ease(beat/.22)-ease((beat-.25)/.42),
  recoil:ease((beat-.18)/.22)-ease((beat-.48)/.6)}
}
export function neighbourhood(scene){
 const group=new T.Group();scene.add(group)
 const mat=new T.MeshStandardMaterial({roughness:.79})
 function batch(geo,count){
  const m=new T.InstancedMesh(geo,mat,count)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false
  m.count=0;group.add(m);return m
 }
 const cube=batch(new T.BoxGeometry(),540),round=batch(new T.SphereGeometry(.5,9,6),520)
 const tube=batch(new T.CylinderGeometry(.5,.5,1,10),420)
 const skirt=batch(new T.CylinderGeometry(.28,.5,1,12),42)
 const wheel=batch(new T.TorusGeometry(.325,.036,6,20),12)
 const root=new T.Object3D(),part=new T.Object3D(),color=new T.Color()
 const up=new T.Vector3(0,1,0),axis=new T.Vector3()
 function start(x,z,yaw,y=.08,size=1){
  root.position.set(x,y,z);root.rotation.y=yaw;root.scale.setScalar(size);root.updateMatrix()
 }
 function put(m,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  part.position.set(x,y,z);part.scale.set(w,h,d)
  if(rx===null)part.quaternion.setFromUnitVectors(up,axis.normalize())
  else part.rotation.set(rx,ry,rz)
  part.updateMatrix();part.matrix.premultiply(root.matrix)
  m.setMatrixAt(m.count,part.matrix);m.setColorAt(m.count++,color.set(c))
 }
 const box=(...a)=>put(cube,...a)
 const ball=(c,x,y,z,w,h=w,d=w,...rot)=>put(round,c,x,y,z,w,h,d,...rot)
 function link(c,a,b,r){
  axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
  put(tube,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,axis.length(),r,null)
 }
 const shadow=(w,d)=>ball(0x835438,0,.006,0,w,.014,d)
 function face(y,hair,elder=false,woman=false,nod=0){
  y+=nod
  ball(skin,0,y,0,.44,.5,.42)
  ball(hair,0,y+.16,-.035,.48,.26,.46)
  for(const s of sides){
   ball(ink,s*.084,y+.02,.195,.036)
   ball(woman?gold:skin,s*.22,y-.045,0,.057,.095,.06)
   if(elder)ball(hair,s*.073,y-.089,.19,.18,.065,.069,0,0,-s*.28)
  }
  if(woman){ball(red,0,y+.086,.196,.036);ball(ink,0,y+.07,-.25,.25)}
  ball(0x682b26,0,y-.124,.184,.085,.028,.028)
 }
 function arm(s,y,cloth,end,bend){
  const shoulder=[s*.235,y,0]
  link(cloth,shoulder,bend,.15);ball(cloth,...shoulder,.165)
  link(skin,bend,end,.109);ball(skin,...end,.134)
 }
 function elder(x,z,i,t){
  const s=i%2?1:-1
  start(x,z,-s*.56)
  const talk=Math.max(0,s*sin(t*1.1+i*.07))
  box(i===2?0xf2ad65:white,0,.91,0,.52,.65,.41)
  box(i===3?teal:0xb57542,0,1.02,.208,.3,.43,.025)
  face(1.47,grey,true,false,.027*talk*sin(t*5))
  if(i%2)ball(i===1?red:gold,0,1.69,-.035,.57,.26,.54,0,0,.14)
  else box(white,0,1.7,0,.44,.14,.34)
  for(const k of sides){
   link(white,[k*.13,.65,0],[k*.17,.62,.53],.22)
   link(white,[k*.17,.62,.53],[k*.17,.12,.56],.175)
   ball(ink,k*.17,.095,.61,.19,.14,.32)
   const a=k===-s?talk:0
   arm(k,1.16,white,[k*.18,.79+.42*a,.47+.1*a],[k*.34,.87,.21])
  }
  link(0x754026,[s*.43,.03,.48],[s*.43,1.01,.41],.044)
  ball(0x754026,s*.43,1.01,.41,.1)
 }
 function woman(x,z,yaw,c,t,gesture,reach=0){
  start(x,z,yaw);shadow(.71,.49)
  put(skirt,c,0,.5,0,.81,1,.6)
  put(skirt,gold,0,.082,0,.793,.065,.596)
  ball(c,0,1.055,0,.52,.66,.4)
  link(gold,[-.21,1.33,.135],[.21,.83,.17],.086)
  face(1.56,ink,false,true,.023*sin(t*4)*gesture)
  arm(-1,1.25,c,[-.19,.89,.23],[-.33,1,.03])
  const y=1.03+.27*gesture
  arm(1,1.25,c,[.22-.18*reach,y+.09*reach,.41+.31*reach],[.33,1+.19*reach,.15+.23*reach])
  ball(gold,.22-.18*reach,y+.09*reach,.355+.31*reach,.144,.135,.056)
 }
 function family(t,event){
  const {gate,age,reach,recoil}=event,[x,z]=gates[gate],side=-Math.sign(z)
  const step=ease(age/3)-ease((age-17)/4),a=z+side*(-2.6+2.6*step)
  woman(x-.48,a,pi/2,0x9f266f,t,Math.max(0,sin(t*4))*(1-reach),reach)
  start(x+.51+recoil*.14,a,-pi/2,.08,.67)
  shadow(.6,.45);face(1.55-.11*recoil,ink)
  box(teal,0,1,0,.49,.66,.39)
  for(const s of sides){
   const f=.19*sin(age*10)*Number(step<1)*s
   link(0x28416b,[s*.12,.73,0],[s*.15,.09,f],.18)
   ball(ink,s*.15,.08,f+.04,.2,.15,.26)
   arm(s,1.23,teal,[s*.23,.78+.58*recoil,.22],[s*.31,1,.09])
  }
 }
 function animal(i,t){
  const [cow]=routes[i],p=animalPath(i,t)
  start(p.x,p.z,p.yaw,.075,cow?1:.59)
  const coat=cow?(i===1?0xa66132:white):i%2?0xb87539:0x624331
  const y=cow?.94:.71,step=sin(p.phase*(cow?18:26))
  shadow(.82,1.89)
  ball(coat,0,y,0,cow?.77:.52,cow?.81:.55,1.52)
  if(cow){
   for(const s of sides)ball(0x73492d,s*.31,y+.1,-.14,.19,.44,.57)
   ball(coat,0,1.24,.42,.59,.43,.54)
   put(tube,red,0,1.1,.65,.59,.089,.51)
   ball(gold,0,.92,.84,.14)
  }
  for(const s of sides)for(const a of sides){
   const z=a*.48+.16*s*a*step
   link(coat,[s*.18,y-.1,a*.45],[s*.19,.12,z],cow?.157:.115)
   ball(ink,s*.19,.08,z,.156,.15,.19)
  }
  const head=y+.24+.054*sin(t*3+i)
  ball(coat,0,head,.81,.51,.57,.53)
  ball(cow?0xe9ac91:white,0,head-.13,1.05,.45,.26,.32)
  for(const s of sides){
   ball(ink,s*.142,head+.035,1.016,.064)
   ball(ink,s*.092,head-.115,1.188,.051)
   ball(coat,s*.286,head+.1,.8,.28,.13,.19,0,0,-s*.35)
   if(cow)link(0x634438,[s*.135,head+.16,.81],[s*.222,head+.41,.77],.074)
   else put(skirt,coat,s*.16,head+.25,.8,.145,.26,.16)
  }
  if(!cow)ball(ink,0,head-.082,1.17,.17,.14,.12)
  const tail=[.26*sin(t*(cow?2:8)),cow?.36:1.28,-.92]
  link(coat,[0,y+.14,-.62],tail,cow?.059:.105);ball(ink,...tail,.119,.2,.115)
 }
 function car(c,d){
  shadow(1.8,3.4)
  box(c,0,.58,0,1.64,.64,3.34)
  box(0x264656,0,1.07,-.16,1.48,.57,2.11)
  box(c,0,1.38,-.16,1.57,.115,2.26)
  for(const s of sides){
   for(const a of sides){
    box(a===1?0xffee9a:red,s*.56,.65,a*1.677,.39,.18,.05)
    put(tube,ink,s*.77,.34,a*1.06,.65,.25,.65,0,0,pi/2)
    put(tube,grey,s*.91,.34,a*1.06,.38,.055,.38,0,0,pi/2)
    box(c,s*.74,1.13,-.16+a*1.01,.07,.49,.08)
    box(ink,0,.33,a*1.67,1.7,.13,.13)
    const angle=d/.325
    link(white,[s*.95,.34,a*1.06],[s*.95,.34+.16*cos(angle),a*1.06+.16*sin(angle)],.032)
   }
   box(c,s*.744,1.1,-.11,.075,.51,.073)
   box(c,s*.88,1,.79,.25,.13,.15)
   box(white,0,.54,s*1.696,.41,.115,.035)
  }
 }
 function bike(motor,c,d){
  shadow(.53,1.95)
  const seat=[0,.97,-.18],pedal=[0,.34,0],fork=[0,.98,.47]
  for(const a of sides){
   const hub=[0,.353,a*.62]
   put(wheel,ink,...hub,1,1,motor?2.6:1,0,pi/2)
   for(let j=0;j<5;j++){
    const angle=j*pi/5+d/.352,y=.31*cos(angle),z=.31*sin(angle)
    link(grey,[0,.353-y,hub[2]-z],[0,.353+y,hub[2]+z],motor?.039:.014)
   }
   link(ink,hub,a>0?fork:seat,.055)
   link(ink,hub,pedal,.04)
   const x=.28*a
   link(ink,fork,[x,1.1,.44],.043)
   link(c,[x*.71,1.36,0],[x,1.14,.2],.124)
   link(skin,[x,1.14,.2],[x,1.1,.44],.095)
   const f=motor?0:a*.132*cos(d*1.73),z=motor?0:a*.132*sin(d*1.73)
   const foot=[a*.16,.36+f,z]
   link(ink,pedal,foot,.04)
   const knee=[a*.18,.63+f,.24+z*.5]
   link(0x254367,[a*.09,1,-.19],knee,.175)
   link(0x254367,knee,foot,.129)
   ball(ink,...foot,.15,.115,.27)
  }
  link(c,seat,fork,.072);link(c,pedal,seat,.062);link(c,pedal,fork,.061)
  ball(ink,0,.96,-.23,.35,.13,.44)
  if(motor){
   ball(c,0,.84,.17,.46,.4,.73);box(grey,0,.54,.03,.4,.34,.45)
   ball(white,0,.94,.574,.25);box(ink,0,.88,-.48,.44,.2,.74)
   ball(ink,0,1.72,-.021,.535,.51,.5)
  }
  link(c,seat,[0,1.39,.01],.41);face(1.62,ink)
 }
 // Vehicles on each circuit share a travel offset so a queue cannot overlap.
 const fleet=[[true,0,red],[true,44,0x369db4],[true,88,gold],[false,11,teal],[false,70,red]]
 const travel=fleet.map(([,offset])=>offset), animalTimes=[]
 let previous=null
 return (time,pos)=>{
  const sounds=[]
  const dt=previous===null?0:Math.min(.1,Math.max(0,time-previous));previous=time
  for(const m of group.children)m.count=0
  const near=(x,z)=>Math.hypot(pos.x-x,pos.z-z)<30
  for(const [i,[x,z]] of [[-7,6],[-7,6],[7,-6],[7,-6]].entries())
   if(near(x,z))elder(x+(i%2?.65:-.65),z+.085,i,time)
  for(let i=0;i<4;i++){
   const [x,z]=gates[i]
   if(!near(x,z))continue
   for(const s of sides)woman(x+s*.73,z,-s*pi/2,[red,teal,0x823ba1,0xd7731f][(i+(s+1)/2)%4],time,Math.max(0,s*sin(time*1.63+i)))
  }
  const event=familyEvent(time)
  if(event.visible&&near(...gates[event.gate]))family(time,event)
  for(let i=0;i<routes.length;i++){
   animalTimes[i]??=time
   const {x,z,yaw}=animalPath(i,animalTimes[i])
   const dx=pos.x-x,dz=pos.z-z
   if(Math.hypot(dx,dz)>(routes[i][0]?2.35:1.6)||dx*sin(yaw)+dz*cos(yaw)<=0)animalTimes[i]+=dt
   if(near(x,z))sounds.push({id:i,kind:routes[i][0]?"cow":"dog",x,z})
   if(near(x,z))animal(i,animalTimes[i])
  }
  fleet.forEach(([outer,,c],i)=>{
   const length=104+2*pi*(outer?5.25:2.75)
   const before=travel[i]
   const p=lane(travel[i],outer)
   const dx=pos.x-p.x,dz=pos.z-p.z,forward=dx*sin(p.yaw)+dz*cos(p.yaw)
   const blocked=forward>0&&forward<(i<2?3.4:2.1)&&Math.abs(dx*cos(p.yaw)-dz*sin(p.yaw))<(i<2?1.28:.8)
   if(!blocked&&!fleet.some(([other],j)=>i!==j&&outer===other&&mod(travel[j]-travel[i],length)<5.5))
    travel[i]+=dt*(outer?5.5:3.25)
   const d=travel[i],{x,z,yaw}=lane(d,outer)
   if(!near(x,z))return
   sounds.push({id:"v"+i,kind:i<2?"car":i===2?"bike":"cycle",x,z,moving:before!==d})
   start(x,z,yaw,.035)
   if(i<2)car(c,d)
   else bike(i===2,c,d)
  })
  for(const m of group.children){
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
  return sounds
 }
}
