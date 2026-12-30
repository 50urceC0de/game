import * as T from 'three'

const {sin,cos,PI,hypot}=Math
const wood=0xb57a3b,cord=0xf3ce83,skin=0xad6038,hair=0x271922,red=0xc01c62,gold=0xffbc28,blue=0x106c72
const up=new T.Vector3(0,1,0),axis=new T.Vector3(),tmp=new T.Object3D(),tint=new T.Color()
export function ropeShow(scene,walls,hit){
 const root=new T.Group()
 root.position.set(-34,.04,17)
 scene.add(root)
 for(const x of [-5,5])walls.push({x:x-34,z:17,w:.35,d:2,h:3.1})
 walls.push({x:-34,z:16.3,w:.85,d:.65,h:1})
 let liftY=0
 const mat=new T.MeshStandardMaterial({roughness:.86})
 function batch(shape,n){
  const m=new T.InstancedMesh(shape,mat,n)
  m.frustumCulled=false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(m)
  return m
 }
 const rods=batch(new T.CylinderGeometry(1,1,1,10),100),balls=batch(new T.SphereGeometry(1,12,8),64)
 function add(m,c){
  tmp.updateMatrix()
  m.setMatrixAt(m.count,tmp.matrix)
  if(!m.instanceColor||!m.userData.ready)m.setColorAt(m.count,tint.setHex(c))
  m.count++
 }
 function link(c,r,x,y,z,X,Y,Z){
  axis.set(X-x,Y-y,Z-z)
  tmp.position.set((X+x)/2,(Y+y)/2+liftY,(Z+z)/2)
  tmp.scale.set(r,axis.length(),r)
  tmp.quaternion.setFromUnitVectors(up,axis.normalize())
  add(rods,c)
 }
 function oval(c,x,y,z,w,h,d){
  tmp.position.set(x,y+liftY,z);tmp.scale.set(w,h,d);tmp.rotation.set(0,0,0);add(balls,c)
 }
 function face(x,y,z,a){
  oval(skin,x,y,z,.15,.19,.15)
  oval(hair,x,y+.1,z,.164,.125,.164)
  for(const s of [-1,1]){
   oval(hair,x+.14*sin(a)+s*.058*cos(a),y+.012,z+.14*cos(a)-s*.058*sin(a),.016,.021,.016)
   oval(gold,x+s*.15*cos(a),y-.06,z-s*.15*sin(a),.024,.043,.024)
  }
 }
 let last=-1
 return (time,pos)=>{
  const range=hypot(pos.x+34,pos.z-16.3)
  root.visible=range<39
  if(!root.visible)return
  liftY=0
  rods.count=balls.count=0
  for(const x of [-5,5]){
   for(const s of [-1,1]){
    link(wood,.065,x,0,s*.96,x,3.22,-s*.12)
    link(cord,.025,x,2.88,0,x+s*1.65,.02,0)
   }
   for(let i=0;i<4;i++)link(i===2?red:cord,.115,x,2.8+i*.055,0,x,2.85+i*.055,0)
  }
  // Alternate planted feet, then pivot at each end.
  const t=time%28,back=t>=14,u=t%14,dir=back?-1:1
  const phase=Math.min(12,u)*1.5,n=Math.floor(phase),f=phase-n
  const x=dir*(-4.05+phase*.45),angle=dir*PI/2+Math.max(0,u-12)*PI/2
  const sag=.36*(1-(x/5)**2)+.02*sin(phase*2*PI)
  const line=q=>2.89-sag*(q<x?(q+5)/(x+5):(5-q)/(5-x))
  link(cord,.032,-5,2.89,0,x,line(x),0)
  link(cord,.032,x,line(x),0,5,2.89,0)
  const y=line(x)+.05,z=.045*sin(time*3),tilt=.19*sin(time*2.3)
  for(const s of [-1,1]){
   const swing=(n%2?1:-1)===s
   const offset=(swing?f*f*(3-2*f)*2-.5:.5)-f
   const foot=x+dir*.45*offset*Math.min(1,phase,18-phase)
   const h=line(foot)+.068+(swing?.105*sin(f*PI):0)
   const knee=(x+foot)/2+.09*sin(angle)
   link(red,.089,x,y+.79,z+s*.08,knee,y+.43,z+s*.055)
   link(0xeb5386,.068,knee,y+.43,z+s*.055,foot,h,0)
   oval(skin,foot,h,0,.115,.049,.053)
  }
  oval(red,x,y+.97,z,.205,.38,.21)
  oval(gold,x,y+.83,z,.214,.046,.213)
  face(x,y+1.47,z,angle)
  oval(hair,x-.15*sin(angle),y+1.54,z-.15*cos(angle),.105,.104,.105)
  const point=(d,h)=>[x+d*cos(angle)+.24*sin(angle),y+h+d*tilt,z-d*sin(angle)+.24*cos(angle)]
  link(wood,.032,...point(-2.85,1),...point(2.85,1))
  for(const s of [-1,1]){
   const elbow=point(.34*s,1.19),hand=point(.41*s,1)
   link(red,.067,x+.16*s*cos(angle),y+1.21,z-.16*s*sin(angle),...elbow)
   link(skin,.052,...elbow,...hand)
   oval(skin,...hand,.065,.064,.065)
   oval(red,...point(2.83*s,1),.056,.056,.056)
  }
  // Standing drummer faces the school. One clock drives hands and impacts.
  for(const s of [-1,1]){
   oval(skin,s*.105,.055,-.73,.082,.052,.129)
   link(red,.12,s*.105,.1,-.7,s*.085,.83,-.7)
  }
  oval(red,0,.51,-.7,.226,.45,.175)
  oval(gold,0,.16,-.7,.204,.019,.157)
  liftY=.62
  const beat=time*4,b=Math.floor(beat),bounce=.014*sin(beat*PI)
  oval(red,0,.51+bounce,-.7,.245,.34,.17)
  face(0,1+bounce,-.7,PI)
  oval(hair,0,1.09+bounce,-.54,.109,.105,.107)
  link(gold,.024,-.18,.72,-.77,.195,.36,-.94)
  link(wood,.164,-.32,.335,-.99,.32,.335,-.99)
  for(let i=0;i<10;i++){
   const a=i*PI/5,A=a+.29
   link(cord,.009,-.31,.335+.17*cos(a),-.99+.17*sin(a),.31,.335+.17*cos(A),-.99+.17*sin(A))
  }
  for(const s of [-1,1]){
   link(cord,.176,.31*s,.335,-.99,.34*s,.335,-.99)
   link(cord,.017,.14*s,.74,-.73,.29*s,.36,-.99)
   const lift=1-cos((beat+(s===1?1:0))*PI)
   const X=s*(.37+.042*lift),Y=.37+.09*lift
   link(red,.075,.18*s,.69+bounce,-.7,.43*s,.53,-.76)
   link(skin,.052,.43*s,.53,-.76,X,Y,-.99)
   oval(skin,X,Y,-.99,.042,.078,.063)
  }
  for(const m of [rods,balls]){m.instanceMatrix.needsUpdate=true;m.userData.ready=true}
  if(b!==last&&range<15)hit(b%2===0,(1-range/15)**1.4*(b%4===0?1:.76))
  last=b
 }
}
