import * as T from 'three'
export const stage=[9,-22.35]
// Separate exit radius avoids restarting the show at the edge of the crowd.
export function audience(){
 let start=null
 return (now,x,z,available=true)=>{
  const distance=Math.hypot(x-stage[0],z-stage[1])
  if(!available||distance>6)start=null
  else if(start===null&&distance<=4.5)start=now
  return start===null?null:(now-start)/1000
 }
}
export function magician(scene){
 const root=new T.Group()
 root.position.set(stage[0],.09,stage[1]);scene.add(root)
 const gold=0xffc348,red=0xb71943,ink=0x262038,skin=0xbc704a,cream=0xffedc3
 function part(parent,c,x,y,z,w,h,d,kind='box',lit=false){
  const geo=kind==='box'?new T.BoxGeometry():kind==='ball'?new T.SphereGeometry(.5,12,8):new T.CylinderGeometry(.5,.5,1,18)
  const m=new T.Mesh(geo,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c}))
  parent.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m
 }
 const orb=(p,c,x,y,z,w,h=w,d=w)=>part(p,c,x,y,z,w,h,d,'ball')
 const rug=(w,d,h,c)=>part(root,c,0,h,.12,w,.012,d)
 rug(4.3,1.85,.01,red);rug(4.14,1.72,.024,gold);rug(4,1.6,.038,0x472055)
 for(const s of [-1,1]){
  part(root,ink,s*.15,.46,0,.23,.82,.29)
  orb(root,ink,s*.15,.13,.07,.26,.2,.46)
  part(root,gold,s*1.91,1.38,-.58,.06,2.7,.06)
  part(root,red,s*1.91,2.48,-.58,.32,.5,.32,'tube')
  part(root,0xffdd74,s*1.91,2.49,-.58,.33,.33,.33,'tube',true)
 }
 const torso=new T.Group();root.add(torso);torso.position.y=.86
 part(torso,0x007d77,0,.31,0,.6,.76,.4)
 part(torso,red,0,.08,0,.63,.16,.43)
 part(torso,gold,0,.43,.21,.035,.51,.03)
 orb(torso,skin,0,.95,0,.55,.63,.52)
 for(const s of [-1,1]){
  orb(torso,ink,.099*s,.99,.238,.054)
  orb(torso,ink,.078*s,.852,.255,.178,.069,.05).rotation.z=s*.26
 }
 const mouth=orb(torso,0x682333,0,.798,.237,.106,.036,.04)
 for(let i=0;i<3;i++)orb(torso,i===1?0xff6521:red,0,1.19+.084*i,0,.69-.04*i,.24,.62).rotation.z=(i-1)*.23
 orb(torso,gold,0,1.29,.307,.123)
 const arms=[-1,1].map(s=>{
  const a=new T.Group();torso.add(a);a.position.set(s*.31,.57,0)
  orb(a,0x007d77,0,-.24,0,.22,.65,.22)
  part(a,gold,0,-.51,0,.19,.07,.19,'tube')
  orb(a,skin,0,-.62,0,.2,.24,.21)
  return a
 })
 part(arms[1],ink,0,-.65,.22,.055,.055,.75)
 part(arms[1],cream,0,-.65,.6,.065,.065,.12)
 part(root,red,0,.46,.57,1.84,.83,.59)
 part(root,gold,0,.86,.57,1.96,.07,.68)
 for(let j=-3;j<=3;j++)part(root,gold,j*.25,.66,.874,.105,.105,.024).rotation.z=.785
 const hat=new T.Group();root.add(hat);hat.position.set(0,.9,.6)
 part(hat,ink,0,.16,0,.51,.32,.51,'tube')
 part(hat,red,0,.258,0,.524,.07,.524,'tube')
 part(hat,ink,0,.33,0,.72,.05,.72,'tube')
 const rabbit=new T.Group();root.add(rabbit)
 orb(rabbit,cream,0,.19,0,.36,.47,.31)
 orb(rabbit,cream,0,.48,.035,.35,.32,.33)
 for(const s of [-1,1]){
  orb(rabbit,cream,s*.083,.71,.02,.106,.36,.1).rotation.z=-s*.18
  orb(rabbit,0xff91a2,s*.083,.71,.053,.054,.24,.05).rotation.z=-s*.18
  orb(rabbit,ink,s*.072,.51,.184,.036)
 }
 orb(rabbit,0xff7486,0,.448,.2,.05)
 const balls=[0xff4257,0x35efdf,gold].map(c=>part(root,c,0,0,0,.19,.19,.19,'ball',true))
 const sparks=Array.from({length:28},(_,i)=>part(root,i%2?gold:cream,0,0,0,.052,.052,.052,'box',true))
 const check=audience()
 return (now,pos,available=true)=>{
  const elapsed=check(now,pos.x,pos.z,available),playing=elapsed!==null
  root.visible=Math.hypot(pos.x-stage[0],pos.z-stage[1])<35
  if(!root.visible)return false
  const t=playing?elapsed%26:0
  const rise=(from,to)=>T.MathUtils.smoothstep(t,from,to)
  torso.rotation.y=.32*Math.sin(now*.0016)
  mouth.scale.y=playing ? .035+.06*Math.abs(Math.sin(t*13)):.03
  arms[0].rotation.set(playing?1.15+.53*Math.sin(2*t):.14,0,-.56)
  arms[1].rotation.set(playing?1.65+.58*Math.cos(2*t):.24,0,playing ? .8:1.92+.3*Math.sin(now*.003))
  const lift=rise(2,5)-rise(11,13)
  balls.forEach((b,i)=>{
   const a=i*2*Math.PI/3+t*2
   b.position.set((i-1)*.65*(1-lift)+lift*Math.cos(a)*1.04,1+lift*(1.33+.62*Math.sin(a)),.74)
   b.scale.setScalar(.19*(1-rise(11,12)+rise(24,26)))
  })
  const reveal=rise(13,15)-rise(22,24)
  rabbit.scale.setScalar(reveal);rabbit.visible=reveal>0
  rabbit.position.set(-.6*reveal,1.24+reveal*(.42+.24*Math.sin(t*3)),.67)
  rabbit.rotation.y=Math.sin(t*2)*.6
  sparks.forEach((m,i)=>{
   const u=((t+i*.27)%1.6)/1.6
   m.visible=reveal>0
   m.position.set(Math.sin(i*7)*u*1.65,1.32+u*2.8-u*u*1.45,.62+Math.cos(i*7)*u*.64)
   m.scale.setScalar(.08*(1-u)*reveal);m.rotation.z=t*3
  })
  return playing
 }
}
