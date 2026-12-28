import * as T from 'three'
export const stage=[9,-17]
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
const lines=[
 ['नज़र रखो इन तीन गेंदों पर!', 'देखो, हवा में नाच रही हैं!'],
 ['देखो भाई, खाली टोपी है!', 'अरे वाह! इसमें से खरगोश निकल आया!'],
 ['दो छल्ले हैं, दोनों अलग अलग!', 'देखा? बिना तोड़े जोड़ दिए!'],
 ['एक छोटा सा बीज, और ज़रा सी फूँक!', 'लो भाई, फूलों का गुलदस्ता तैयार!']
]
export function shuffleActs(random=Math.random){
 let last=-1,bag=[]
 return ()=>{
  if(!bag.length){
   bag=lines.map((_,i)=>i)
   for(let i=bag.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[bag[i],bag[j]]=[bag[j],bag[i]]
   }
   if(bag.at(-1)===last)bag.unshift(bag.pop())
  }
  return last=bag.pop()
 }
}
export function magician(scene,speak=()=>{},random=Math.random){
 const root=new T.Group()
 root.position.set(stage[0],.032,stage[1]);scene.add(root)
 const gold=0xffc348,red=0xb71943,ink=0x262038,skin=0xbc704a,cream=0xffedc3
 function part(parent,c,x,y,z,w,h,d,kind='box',lit=false){
  const geo=kind==='box'?new T.BoxGeometry():kind==='ball'?new T.SphereGeometry(.5,12,8):new T.CylinderGeometry(.5,.5,1,18)
  const m=new T.Mesh(geo,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c}))
  parent.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m
 }
 const orb=(p,c,x,y,z,w,h=w,d=w)=>part(p,c,x,y,z,w,h,d,'ball')
 const rug=(w,d,h,c)=>part(root,c,0,h,.12,w,.012,d)
 rug(3.32,2.2,.01,red);rug(3.19,2.07,.024,gold);rug(3.06,1.94,.038,0x472055)
 for(const s of [-1,1]){
  // Folded knees, shins crossing in front and bare feet tucked under.
  orb(root,cream,s*.32,.22,-.12,.71,.3,.32).rotation.y=-s*.5
  orb(root,cream,s*.19,.19,.155,.86,.25,.24).rotation.y=s*.32
  orb(root,skin,-s*.18,.17,.28,.29,.14,.16)
  for(let j=-3;j<=3;j++)part(root,gold,j*.4,.052,.12+s*.88,.1,.008,.1).rotation.y=.785
  part(root,gold,s*1.34,.21,-.53,.26,.32,.26,'tube')
  part(root,0xffdd74,s*1.34,.38,-.53,.24,.2,.24,'ball',true)
 }
 const torso=new T.Group();root.add(torso);torso.position.set(0,.29,-.31)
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
 const hat=new T.Group();root.add(hat);hat.position.set(-.68,.05,.62)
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
 const rings=[gold,0x45ffed].map(c=>{
  const ring=new T.Mesh(new T.TorusGeometry(.33,.042,8,32),new T.MeshBasicMaterial({color:c}))
  root.add(ring);return ring
 })
 const flowers=new T.Group();root.add(flowers);flowers.position.set(.79,.06,.57)
 for(let j=-2;j<=2;j++){
  const h=.99-.09*Math.abs(j),stem=new T.Group()
  flowers.add(stem);stem.rotation.z=j*.32
  part(stem,0x54bd55,0,h/2,0,.04,h,.04)
  for(let i=0;i<6;i++)orb(stem,[red,0xff7733,cream,0xff5095,0x9e6bef][j+2],.103*Math.cos(i*1.047),h+.103*Math.sin(i*1.047),0,.16)
  orb(stem,gold,0,h,.053,.15)
 }
 const check=audience(),next=shuffleActs(random)
 let round=-1,act=-1,said=false
 return (now,pos,available=true)=>{
  const elapsed=check(now,pos.x,pos.z,available),playing=elapsed!==null
  const turn=playing?Math.floor(elapsed/12):-1
  if(turn!==round){
   round=turn;act=playing?next():-1;said=false
   speak(playing?lines[act][0]:null)
  }
  root.visible=Math.hypot(pos.x-stage[0],pos.z-stage[1])<35
  if(!root.visible)return false
  const t=playing?elapsed%12:0
  if(t>=4&&!said){said=true;speak(lines[act][1])}
  const rise=(a,b)=>T.MathUtils.smoothstep(t,a,b)
  const lift=rise(2,5)-rise(9,11.7)
  torso.rotation.y=.32*Math.sin(now*.0016)
  mouth.scale.y=playing&&t<7 ? .035+.06*Math.abs(Math.sin(t*13)):.03
  arms[0].rotation.set(playing?1.15+.53*Math.sin(2*t):.4,0,-.56)
  arms[1].rotation.set(playing?1.65+.58*Math.cos(2*t):.4,0,playing ? .8:1.92+.3*Math.sin(now*.003))
  balls.forEach((b,i)=>{
   const a=i*2*Math.PI/3+t*2,k=act===0?lift:0
   b.position.set((.22+i*.32)*(1-k)+k*Math.cos(a)*1.04,.155+k*(1.28+.64*Math.sin(a)),.82)
  })
  rabbit.visible=act===1&&lift>0
  rabbit.scale.setScalar(lift)
  rabbit.position.set(-.68,.38+lift*(.48+.2*Math.sin(t*3)),.62)
  rabbit.rotation.y=Math.sin(t*2)*.6
  rings.forEach((ring,i)=>{
   ring.visible=act===2
   ring.position.set((i?1:-1)*(.89-.66*(rise(4,6)-rise(8,9))),.12+lift*1.23,.7)
   ring.rotation.set((1-lift)*Math.PI/2,i*lift*Math.PI/2,0)
  })
  flowers.visible=act===3&&lift>0;flowers.scale.setScalar(lift)
  flowers.rotation.y=.35*Math.sin(t*3)
  sparks.forEach((m,i)=>{
   const u=((t+i*.27)%1.6)/1.6
   m.visible=lift>0
   m.position.set(Math.sin(i*7)*u*1.65,.42+u*2.8-u*u*1.45,.62+Math.cos(i*7)*u*.64)
   m.scale.setScalar(.08*(1-u)*lift);m.rotation.z=t*3
  })
  return playing
 }
}
