import * as T from 'three'
import {exposure} from './ghostLight.js'

// Original 30 fps edit. Frame 664 starts the social outro.
export const duration=664/30
const {sin,cos,PI}=Math
export function danceCue(seconds){
 const frame=(seconds%duration)*30
 const beat=frame*2*PI/13.85
 return {frame,beat,turn:frame<28?PI:frame<56?PI*(56-frame)/28:
  frame>=305&&frame<388?PI*T.MathUtils.smoothstep(frame,305,333)*(1-T.MathUtils.smoothstep(frame,360,388)):0,
  midnight:frame>=430&&frame<443,fireworks:frame>=443&&frame<637}
}

export function ghostDance(scene){
 const root=new T.Group()
 root.position.set(67.75,.09,-38)
 root.rotation.y=-PI/2
 root.visible=false
 scene.add(root)
 const group=(p,x=0,y=0,z=0)=>{const o=new T.Group();o.position.set(x,y,z);p.add(o);return o}
 const bulb=color=>new T.MeshBasicMaterial({color})
 const mats=new Map()
 function mesh(p,geo,c,x,y,z){
  if(typeof c==='number'&&!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.68}))
  const o=new T.Mesh(geo,mats.get(c)||c)
  o.position.set(x,y,z);p.add(o);return o
 }
 const sphere=new T.SphereGeometry(1,16,12),cube=new T.BoxGeometry()
 function oval(p,c,x,y,z,w,h=w,d=w){const o=mesh(p,sphere,c,x,y,z);o.scale.set(w,h,d);return o}
 function box(p,c,x,y,z,w,h,d){const o=mesh(p,cube,c,x,y,z);o.scale.set(w,h,d);return o}
 const ring=(p,c,x,y,z,r,w)=>mesh(p,new T.TorusGeometry(r,w,6,32),c,x,y,z)
 const red=0x850c25,gold=0xffc046,black=0x100b19,skin=0x989060,bone=0xe5cd99
 const green=bulb(0xeaff96),cyan=bulb(0x63faff),pink=bulb(0xff319d),warm=bulb(0xffce60)
 const face=bulb(0xffffff),cloth=new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide})
 const lady=group(root),hips=group(lady,0,.92,0),body=group(hips),head=group(body,0,.69,0)
 const skirt=mesh(hips,new T.CylinderGeometry(.205,.49,.84,40,10,true),cloth,0,-.4,0)
 const vertices=skirt.geometry.attributes.position,base=vertices.array.slice()
 const hem=ring(hips,gold,0,-.815,0,.49,.014);hem.rotation.x=PI/2
 for(const s of [-1,1])oval(lady,skin,s*.145,.056,.045,.075,.06,.14)
 oval(body,red,0,.28,0,.231,.32,.16)
 const sash=box(body,cloth,0,.29,.145,.205,.57,.045);sash.rotation.z=-.59
 for(const s of [-1,1])box(sash,gold,s*.103,0,.024,.014,.57,.012)
 oval(head,black,0,.027,-.045,.254,.317,.211)
 const hair=[]
 for(const s of [-1,1])for(let i=0;i<4;i++){
  const lock=group(head,s*(.18-i*.021),.09,-.01-i*.062)
  oval(lock,black,0,-.66,0,.086,.806,.082);hair.push(lock)
 }
 // UV wrap the source close-up around the curved front of the head.
 const mask=new T.SphereGeometry(1,28,22,0,PI)
 mask.scale(.197,.254,.189)
 mesh(head,mask,face,0,0,.002)
 for(const s of [-1,1])oval(head,green,s*.091,.044,.162,.035,.026,.018)
 const hat=group(head,.045,.264,0);hat.rotation.z=-.22
 for(let i=0;i<5;i++)mesh(hat,new T.CylinderGeometry((4-i)*.025,(5-i)*.025,.072,16),i%2?gold:red,0,i*.072,0)
 oval(hat,warm,0,.35,0,.045)
 const arms=[]
 function arm(actor,s,y,c,thin=false){
  const upper=group(actor,.216*s,y),lower=group(upper,0,-.306,0)
  const r=thin?.026:.059
  oval(upper,c,0,-.154,0,r,.176,r)
  oval(lower,thin?bone:skin,0,-.14,0,r*.85,.16,r*.85)
  oval(lower,thin?bone:skin,0,-.32,0,.057,.084,.034)
  for(let j=-1;j<=1;j++)oval(lower,thin?bone:skin,j*.033,-.407,0,.012,.066,.012)
  if(!thin)for(let j=0;j<3;j++)ring(lower,j===1?red:gold,0,-.2-j*.027,0,.052,.012).rotation.x=PI/2
  arms.push({upper,lower,s,thin})
 }
 const bones=group(root,1.02,0,-.76)
 const sheet=group(root,-1.01,0,-.74)
 for(const s of [-1,1]){
  arm(body,s,.45,red);arm(bones,s,1.25,bone,true)
  oval(bones,bone,s*.125,.39,0,.05,.39,.05)
  oval(bones,bone,s*.125,.06,.04,.08,.06,.135)
 }
 oval(bones,bone,0,.77,0,.207,.113,.105)
 box(bones,bone,0,1.07,0,.066,.68,.055)
 for(let i=0;i<6;i++)ring(bones,bone,0,.91+.065*i,0,.154+i*.012,.016).rotation.x=PI/2
 oval(bones,bone,0,1.49,0,.2,.216,.168)
 box(bones,bone,0,1.355,.09,.2,.134,.12)
 for(const s of [-1,1])box(bones,black,s*.094,1.5,.149,.182,.099,.05)
 for(let j=0;j<3;j++)oval(bones,red,0,1.68+j*.055,0,.24-j*.026,.088,.2).rotation.z=j%2?.22:-.22
 const shroud=mesh(sheet,new T.CylinderGeometry(.24,.46,1.19,32,10,true),0xe8ded3,0,.86,0)
 oval(sheet,0xe8ded3,0,1.44,0,.24,.29,.24)
 for(const s of [-1,1])oval(sheet,cyan,s*.091,1.46,.222,.039,.061,.024)
 const folds=shroud.geometry.attributes.position,original=folds.array.slice()
 const stage=group(root,0,0,-1.47)
 const clock=ring(stage,warm,0,2.08,0,.49,.033)
 oval(clock,0x422d34,0,0,-.045,.49,.49,.03)
 for(let j=0;j<12;j++)box(clock,warm,.41*sin(j*PI/6),.41*cos(j*PI/6),0,.024,.074,.02).rotation.z=-j*PI/6
 const hand=group(clock)
 box(hand,warm,0,.177,.04,.022,.354,.02)
 box(clock,warm,-.045,.123,.03,.025,.256,.02).rotation.z=.34
 const orb=oval(root,cyan,0,2.86,-.32,.205)
 const bulbs=new T.InstancedMesh(new T.SphereGeometry(.037,6,5),bulb(0xffffff),45)
 stage.add(bulbs)
 for(let i=0;i<45;i++){
  const x=(i%15-7)*.231
  bulbs.setMatrixAt(i,new T.Matrix4().makeTranslation(x,i<15?2.85+.12*x*x:i<30?.12:2.74+.21*cos(3*x),i<15?.24:i<30?1.94:1.5))
  bulbs.setColorAt(i,[warm,pink,cyan,warm][i%4].color)
 }
 for(const s of [-1,1]){
  box(stage,black,1.52*s,.58,0,.55,1.16,.39)
  for(const h of [.32,.86])ring(stage,s>0?pink:cyan,1.52*s,h,.216,.207,.022)
 }
 const light=new T.PointLight(0xff974c,4,5)
 light.position.set(-.41,2.43,1.53);root.add(light)
 const rim=new T.PointLight(0x39cdff,4,4)
 rim.position.set(1.28,1.86,.51);root.add(rim)
 const sparks=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(360*3),3)
 sparks.setAttribute('position',xyz)
 const burst=new T.Points(sparks,new T.PointsMaterial({color:0xffcb81,size:.029,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
 burst.frustumCulled=false;root.add(burst)
 let loaded=false
 return function show(t){
  root.visible=t!=null
  if(t==null)return
  if(!loaded){
   loaded=true
   for(const [mat,file] of [[face,'face'],[cloth,'silk']]){
    const tex=new T.TextureLoader().load('/assets/haveli-'+file+'.webp')
    tex.colorSpace=T.SRGBColorSpace
    if(mat===cloth){tex.wrapS=T.RepeatWrapping;tex.repeat.x=6}
    mat.map=tex;mat.needsUpdate=true
   }
  }
  const {frame:f,beat:b,turn,midnight,fireworks}=danceCue(t)
  const swing=sin(b*.5),bounce=Math.abs(sin(b)),wave=f>=194&&f<277,final=f>=443
  const energy=exposure[Math.floor(f)]/255
  const lift=wave||final||f>=388&&f<430
  hips.position.set(.143*swing,.91+.064*bounce,0)
  hips.rotation.y=turn+.24*swing
  body.rotation.z=-.145*swing
  head.rotation.set(.11*sin(b),-.23*sin(b*.5),.13*swing)
  hair.forEach((lock,i)=>lock.rotation.z=.19*sin(b*.5-.16*i)+.08*cos(b))
  for(const {upper,lower,s,thin} of arms){
   const high=thin||lift||s<0
   upper.rotation.z=s*(high?1.44+.54*sin(b*.5+s):.75+.28*swing)
   upper.rotation.x=-.45
   lower.rotation.z=s*(high?1.1+.43*cos(b):1.97)
   lower.rotation.x=-.44
  }
  bones.rotation.z=.1*swing;bones.rotation.y=.32*sin(b)
  sheet.position.y=.16+.15*sin(b*.5);sheet.rotation.z=.18*swing
  sheet.rotation.y=f>277&&f<305?2*PI*(f-277)/28:.4*swing
  for(let i=0;i<vertices.count;i++){
   const j=3*i,u=.42-base[j+1],r=1+.052*sin(12*Math.atan2(base[j],base[j+2])+b*.35)
   vertices.setXYZ(i,base[j]*r-.128*u*swing,base[j+1],base[j+2]*r)
  }
  vertices.needsUpdate=true;hem.position.x=-.107*swing
  for(let i=0;i<folds.count;i++){
   const j=3*i,u=.595-original[j+1],r=1+.09*sin(i*2.285+b*.46)
   folds.setXYZ(i,original[j]*r+.08*u*sin(b),original[j+1]+.072*u*cos(i*.96+b),original[j+2]*r)
  }
  folds.needsUpdate=true
  hand.rotation.z=-2*PI*Math.min(1,f/360)
  face.color.setScalar(midnight?.006:1)
  bulbs.visible=clock.visible=orb.visible=!midnight
  orb.material.color.setHSL((t*.39)%1,.95,.69)
  light.intensity=midnight?0:2+energy*10
  rim.intensity=midnight?0:3+2*bounce
  rim.color.setHSL((.48+t*.17)%1,.97,.56)
  burst.visible=fireworks
  if(fireworks){
   for(let i=0;i<xyz.count;i++){
    const u=((f-443)/27+Math.floor(i/120)*.33)%1,a=i*2.4,r=u*(.3+.45*(i%11)/10)
    xyz.setXYZ(i,Math.floor(i/120)-1+r*cos(a),2.47+r*sin(a)-u*u*.35,-1.16+.12*cos(i))
   }
   xyz.needsUpdate=true
   burst.material.color.setHSL(t%1,.92,.78)
  }
 }
}
