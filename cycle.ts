import {pixelRatio} from './renderBudget'
import * as T from 'three'
import {sportBody} from './arin'
import dirt from './earth.webp'

type Point=[number,number,number]
const up=new T.Vector3(0,1,0)
export function cycleTrack(canvas,s,colors){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,2,.04,100)
 const mobile=matchMedia("(pointer:coarse)").matches
 const renderer=new T.WebGLRenderer({canvas,antialias:!mobile})
 renderer.setPixelRatio(pixelRatio(mobile?1.2:1.6))
 scene.background=new T.Color(0x9ad9f6)
 scene.fog=new T.FogExp2(0xffefcf,.038)
 const sun=new T.DirectionalLight(0xffe6bc,2.15)
 sun.position.set(-7,10,-3)
 scene.add(sun,new T.HemisphereLight(0xfff8ed,0xb69273,1.9))
 const half=Math.max(2.45,s.n*.85+.44)
 const lane=i=>(((i-s.seat+s.n)%s.n)-(s.n-1)/2)*1.7
 const soil=new T.TextureLoader().load(dirt)
 soil.colorSpace=T.SRGBColorSpace;soil.wrapS=soil.wrapT=T.RepeatWrapping;soil.repeat.set(half*.29,16)
 const road=new T.Mesh(new T.PlaneGeometry(half*2,128),new T.MeshLambertMaterial({map:soil,color:0xe7b381}))
 road.rotation.x=-Math.PI/2;road.position.z=-40;scene.add(road)
 const obj=new T.Object3D(),tint=new T.Color()
 const batch=(geometry,cap)=>{
  const mesh=new T.InstancedMesh(geometry,new T.MeshLambertMaterial(),cap)
  mesh.count=0;mesh.frustumCulled=false;scene.add(mesh)
  return mesh
 }
 const boxes=batch(new T.BoxGeometry(),1400),trees=batch(new T.IcosahedronGeometry(1,0),1800)
 const tubes=batch(new T.CylinderGeometry(1,1,1,9),1300),balls=batch(new T.SphereGeometry(1,12,9),600)
 const rims=batch(new T.TorusGeometry(1,.056,8,42),40),details=batch(new T.BoxGeometry(),200)
 function put(mesh,color,x,y,z,w,h,l,q=null){
  obj.position.set(x,y,z);obj.scale.set(w,h,l)
  if(q)obj.quaternion.copy(q);else obj.quaternion.identity()
  obj.updateMatrix()
  mesh.setMatrixAt(mesh.count,obj.matrix);mesh.setColorAt(mesh.count++,tint.set(color))
 }
 let seed=97
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 for(const side of [-1,1])put(boxes,0x9bb455,side*(half+30),-.13,-40,60,.25,130)
 for(const side of [-1,1]){
  const edge=side*half
  put(boxes,0xffebb4,edge*.99,.004,-40,.066,.008,128)
  for(let i=0;i<104;i++){
   const z=10-i
   put(boxes,i%2?0xffefe1:0xac4a32,edge+side*.12,.065,z,.23,.13,1)
   for(let j=0;j<4;j++)put(trees,[0x608636,0xb6b844,0x478448][j%3],edge+side*(.5+random()*2),.12,z+random(),.34,.1+random()*.38,.32)
   if(i%5===0){
    const x=edge+side*(1.3+random())
    put(boxes,0x805338,x,1.45,z,.32,2.9,.33)
    for(let k=0;k<6;k++)put(trees,[0x428251,0x72983b,0x90af46][k%3],x+random()*2-1,2.9+random()*1.7,z+random()*2-1,1.46,1.48,1.46)
   }
   if(i%7===0){
    const x=edge+side*6,h=2.5+random()*2
    put(boxes,[0xfebf81,0x80cecb,0xf4da92,0xff9982][i%4],x,h/2,z,5,h,5.8)
    put(boxes,0xfff2d9,x,h,z,5.34,.18,6)
    put(boxes,0x704339,x-side*2.51,.98,z,.08,1.96,1)
    for(const k of [-1,1]){
     put(boxes,0x245264,x-side*2.51,1.4,z+k*1.8,.08,1,.9)
     put(boxes,0xfff2d9,x-side*2.65,1.97,z+k*1.8,.5,.09,1.2)
    }
   }
   if(i%10===0&&i!==10){
    put(boxes,0x583f2e,edge,.71,z,.055,1.42,.055)
    put(boxes,i%20?0xff7838:0xfff5c9,edge-side*.21,1.3,z,.45,.3,.035)
   }
  }
 }
 for(let i=0;i<40;i++)for(let j=0;j<3;j++)put(boxes,(i+j)%2?0x16364a:0xfffced,half*((i+.5)/20-1),.009,-75-j*.2,half/20,.01,.2)
 put(boxes,0xfff4e1,0,.005,0,half*2,.01,.08)
 const black=0x172129,steel=0xb8c7cd,skin=0xaf6038,shorts=0x223553
 const delta=new T.Vector3(),q=new T.Quaternion()
 const riders=s.players.map((p,i)=>{
  const {torso,head}=sportBody(p,i)
  const group=new T.Group()
  group.add(torso,head);scene.add(group)
  group.scale.setScalar(.79);group.rotation.x=-.49
  head.position.y=.73;head.rotation.x=.38
  return group
 })
 function rider(p){
  const x=lane(p.i),z=-p.d,shirt=colors[p.i]
  function oval(c,a:Point,w,h=w,l=w){put(balls,c,x+a[0],a[1],z+a[2],w,h,l)}
  function rod(c,a:Point,b:Point,r){
   delta.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
   const len=delta.length()
   q.setFromUnitVectors(up,delta.normalize())
   put(tubes,c,x+(a[0]+b[0])/2,(a[1]+b[1])/2,z+(a[2]+b[2])/2,r,len,r,q)
  }
  const crank:Point=[0,.326,0],saddle:Point=[0,1.01,.18],head:Point=[0,.96,-.46]
  for(const sign of [-1,1]){
   const hub:Point=[0,.36,.57*sign]
   q.setFromAxisAngle(up,Math.PI/2)
   for(const r of [.34,.311])put(rims,r>.33?black:steel,x,.36,z+hub[2],r,r,r,q)
   for(let j=0;j<10;j++){
    const a=j*Math.PI/10+p.d/.36,y=.31*Math.cos(a),v=.31*Math.sin(a)
    rod(steel,[0,.36+y,hub[2]+v],[0,.36-y,hub[2]-v],.003)
   }
   rod(steel,[-.06,.36,hub[2]],[.06,.36,hub[2]],.029)
   rod(black,hub,sign===1?saddle:head,.019)
  }
  rod(black,[0,.36,.57],crank,.017);rod(shirt,crank,saddle,.026)
  rod(shirt,crank,[0,.79,-.43],.023);rod(black,[0,.79,-.43],head,.028)
  rod(shirt,[0,.946,.165],head,.022)
  rod(steel,head,[0,1.12,-.48],.016)
  rod(steel,[-.34,1.12,-.48],[.34,1.12,-.48],.014)
  oval(0x4c291f,[0,1.04,.2],.104,.042,.16)
  put(details,black,x,.79,z+.54,.19,.024,.45)
  rod(steel,[.07,.35,.57],[.07,.42,0],.009);rod(steel,[.07,.31,.57],[.07,.24,0],.009)
  oval(steel,[.065,.326,0],.015,.096,.096)
  oval(0x826048,[.073,.326,0],.015,.075,.075)
  // Hips stay outside the left side. The right thigh crosses below the top tube.
  const angle=p.d*1.46+.6,bob=.025*Math.sin(2*angle)
  const hip:Point=[-.247,.774+bob,.012],neck:Point=[-.17,1.153+bob,-.23]
  const group=riders[p.i]
  group.visible=true;group.position.set(x+hip[0],hip[1],z+hip[2])
  for(const side of [-1,1]){
   const hand:Point=[side*.298,1.12,-.48],shoulder:Point=[neck[0]+side*.114,neck[1],neck[2]]
   const elbow:Point=[(hand[0]+shoulder[0])/2+side*.055,1+bob,-.319]
   rod(black,[side*.235,1.12,-.48],[side*.346,1.12,-.48],.024)
   rod(shirt,shoulder,elbow,.048);oval(shirt,shoulder,.053)
   rod(skin,elbow,hand,.032);oval(skin,elbow,.036);oval(skin,hand,.043)
   const y=.326+side*.159*Math.cos(angle),v=-side*.159*Math.sin(angle)
   const foot:Point=[side*.157,y+.07,v+.044]
   rod(steel,[side*.08,.326,0],[side*.08,y,v],.014)
   put(details,black,x+side*.149,y,z+v,.15,.024,.072)
   const joint:Point=[hip[0]+side*.067,hip[1],hip[2]]
   const knee:Point=[side>0?.066:-.31,.571+(y-.326)*.52,-.199+v*.53-.046*Math.cos(angle)*side]
   rod(shorts,joint,knee,.069);oval(skin,knee,.054)
   rod(skin,knee,foot,.042)
   oval(0xffefcc,[foot[0],y+.047,v-.012],.055,.04,.107)
   oval(black,[foot[0],y+.025,v-.012],.057,.015,.112)
  }
  oval(0x784328,[.025,.006,.03],.275,.004,.85)
 }
 let last=0,follow=0,pan=0
 function frame(rows,t){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false)
  const me=rows.find(p=>p.i===s.seat)
  const dt=last?Math.min(.05,t-last):0
  follow=last?T.MathUtils.damp(follow,me.d,11,dt):me.d
  pan=last?T.MathUtils.damp(pan,Math.min(1,me.d/5),4,dt):Math.min(1,me.d/5)
  last=t
  const x=lane(me.i)
  camera.aspect=w/h;camera.updateProjectionMatrix()
  camera.position.set(x-2.22+pan*1.12,1.04+pan*.64,1.18+pan*2.09-follow)
  camera.lookAt(x,.73,-follow-pan*.91)
  for(const b of [tubes,balls,rims,details])b.count=0
  for(const group of riders)group.visible=false
  for(const p of rows)if(p.d>follow-3&&p.d<follow+38)rider(p)
  for(const b of [tubes,balls,rims,details]){
   b.instanceMatrix.clearUpdateRanges();b.instanceMatrix.addUpdateRange(0,b.count*16)
   b.instanceMatrix.needsUpdate=true
   if(b.instanceColor){b.instanceColor.clearUpdateRanges();b.instanceColor.addUpdateRange(0,b.count*3);b.instanceColor.needsUpdate=true}
  }
  renderer.render(scene,camera)
 }
 return {frame,dispose(){
  scene.traverse((o:any)=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()})
  soil.dispose();renderer.dispose()
 }}
}
