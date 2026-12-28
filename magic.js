import * as T from 'three'
export const stage=[17,-33]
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
// Each act owns one 11-second slot in the edited dialogue track.
export const acts=['pigeon','peacock','puppet','twoColors']
export function shuffleActs(random=Math.random){
 let last=-1,bag=[]
 return ()=>{
  if(!bag.length){
   bag=acts.map((_,i)=>i)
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
 const makeGroup=(x,y,z)=>{
  const g=new T.Group();root.add(g);g.position.set(x,y,z);return g
 }
 const bird=makeGroup(-.68,.4,.62)
 const plumage=[orb(bird,cream,0,.22,0,.55,.46,.39),orb(bird,cream,.15,.5,0,.3)]
 for(const side of [-1,1]){
  orb(bird,ink,.22,.54,.11*side,.05)
  const wing=orb(bird,cream,0,.3,side*.16,.44,.63,.09)
  plumage.push(wing)
 }
 orb(bird,gold,.32,.47,0,.19,.07,.11)
 const tail=makeGroup(.73,.44,.52)
 for(let j=-5;j<=5;j++){
  const a=j*.246,x=Math.sin(a),y=Math.cos(a)
  orb(tail,j%2?0x138d6d:0x11b999,x*.55,y*.55,0,.24,1.16,.1).rotation.z=-a
  orb(tail,gold,x*.94,y*.94,.06,.17,.2,.05)
  orb(tail,0x2248a9,x*.94,y*.94,.095,.1,.13,.04)
 }
 orb(tail,0x1859c2,0,.04,.24,.38,.64,.35)
 orb(tail,0x42aafa,0,.4,.23,.28)
 orb(tail,gold,0,.39,.41,.12,.09,.18)
 for(const side of [-1,1])orb(tail,ink,.07*side,.44,.342,.04)
 const snake=makeGroup(-.68,.38,.62)
 const coils=Array.from({length:12},(_,i)=>orb(snake,0x55a442,0,i*.065,0,.14))
 const hood=orb(snake,0x428439,0,.78,0,.35,.38,.21)
 const eyes=[-1,1].map(s=>orb(snake,gold,s*.07,.82,.1,.055))
 const puppet=makeGroup(.8,.09,.69)
 orb(puppet,0xfd6839,0,.34,0,.42,.7,.38)
 orb(puppet,skin,0,.79,0,.49)
 orb(puppet,cream,0,1,0,.58,.21,.51)
 for(const side of [-1,1]){
  orb(puppet,ink,.086*side,.84,.222,.047)
  orb(puppet,cream,.096*side,.745,.24,.215,.059,.05).rotation.z=side*.18
 }
 const jaw=orb(puppet,ink,0,.68,.214,.112,.04,.048)
 const bloom=makeGroup(.8,.09,.68)
 const petals=Array.from({length:12},(_,i)=>{
  const a=i*Math.PI/6
  const m=orb(bloom,red,Math.sin(a)*.35,Math.cos(a)*.35,0,.19,.56,.12)
  m.rotation.z=-a;return m
 })
 orb(bloom,gold,0,0,.08,.38)
 const sparks=Array.from({length:22},(_,i)=>part(root,i%2?gold:cream,0,0,0,.052,.052,.052,'box',true))
 const check=audience(),next=shuffleActs(random)
 let round=-1,act=-1
 return (now,pos,available=true)=>{
  const elapsed=check(now,pos.x,pos.z,available),playing=elapsed!==null
  const turn=playing?Math.floor(elapsed/12):-1
  const t=playing?elapsed%12:0
  if(turn!==round){
   round=turn;act=playing?next():-1
   speak(playing?act:null,t)
  }
  root.visible=Math.hypot(pos.x-stage[0],pos.z-stage[1])<35
  if(!root.visible)return false
  const rise=(a,b)=>T.MathUtils.smoothstep(t,a,b)
  const fade=1-rise(10.4,11.8)
  function show(m,id,size){
   m.visible=act===id&&size>0
   m.scale.setScalar(size*fade)
  }
  torso.rotation.y=.32*Math.sin(now*.0016)
  const reply=act===2&&t>6.8&&t<7.95
  mouth.scale.y=playing&&!reply&&t<9.6 ? .035+.06*Math.abs(Math.sin(t*13)):.03
  arms[0].rotation.set(playing?1.15+.53*Math.sin(2*t):.4,0,-.56)
  arms[1].rotation.set(playing?1.65+.58*Math.cos(2*t):.4,0,playing ? .8:1.92+.3*Math.sin(now*.003))
  // Whistle, colour choice, then the audience calls for white.
  show(bird,0,rise(2.22,2.97))
  bird.position.y=.38+rise(6.2,7.9)*(.71+.17*Math.sin(t*5))
  for(const m of plumage)m.material.color.setHex(t>4.4&&t<5.3?ink:0xffffff)
  plumage[2].rotation.x=-1.1+.58*Math.sin(t*16)
  plumage[3].rotation.x=-plumage[2].rotation.x
  // A snake appears by mistake, then the requested peacock fans its tail.
  show(snake,1,rise(2.95,3.67)-rise(6.9,7.55))
  coils.forEach((m,i)=>m.position.x=.14*Math.sin(i*.36+t*4))
  for(const m of eyes)m.position.x=coils[11].position.x+(m===eyes[0]?-.07:.07)
  hood.position.x=coils[11].position.x
  show(tail,1,rise(7.65,9.48));tail.rotation.y=.24*Math.sin(t*3)
  show(puppet,2,rise(0,1.12))
  puppet.rotation.z=(reply?.29:.08)*Math.sin(t*7)
  jaw.scale.y=reply?.12*Math.abs(Math.sin(t*17))+.03:.025
  show(bloom,3,(.29+.78*rise(1.86,3.05))*rise(0,.56))
  bloom.position.y=.32+.67*rise(1.86,3.05);bloom.rotation.z=t*.8
  petals.forEach((m,i)=>m.material.color.setHex(t>5.13&&i%2?0x42ffed:red))
  const burst=rise([6.2,7.8,6.8,5.2][act]??0,[7,8.8,7.45,6][act]??1)*fade
  sparks.forEach((m,i)=>{
   const u=((t+i*.27)%1.6)/1.6
   m.visible=playing&&burst>0
   m.position.set(Math.sin(i*7)*u*1.65,.42+u*2.8-u*u*1.45,.62+Math.cos(i*7)*u*.64)
   m.scale.setScalar(.08*(1-u)*burst);m.rotation.z=t*3
  })
  return playing
 }
}
