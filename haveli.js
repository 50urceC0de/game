import * as T from 'three'

// Face west down the new Patang lane. Both axes reflect about the same pivot.
const east=x=>20-x,north=z=>-6-z
export function haunt(x,z){
 x=east(x);z=north(z)
 const side=Math.abs(z-32)
 const d=Math.hypot(Math.max(0,x+43),Math.max(0,side-5)*1.85)
 return {night:1-T.MathUtils.smoothstep(d,11,18),inside:x<-43.2&&x>-49.8&&side<6.8,
  depth:(1-T.MathUtils.smoothstep(x,-46,-42))* (1-T.MathUtils.smoothstep(side,6.3,7))}
}

export function haveli({town:world,put,wall:collider,bricks:masonry}){
 const town=new T.Group()
 town.position.set(east(0),0,north(0))
 town.rotation.y=Math.PI
 world.add(town)
 // Brick batches and collisions use absolute coordinates.
 const wall=(x,z,...size)=>collider(east(x),north(z),...size)
 const bricks=(x,y,z,...args)=>masonry(east(x),y,north(z),...args)
 const wood=0x573328,black=0x16151c,stone=0xa69783,rust=0x55352b
 const piece=(kind,c,x,y,z,w,h,d,...angles)=>put(town,kind,c,x,y,32+z,w,h,d,...angles)
 const box=(...args)=>piece('box',...args),plank=(...args)=>piece('timber',...args)
 const block=(x,z,w,d,h=3.7)=>wall(x,32+z,w,d,h)
 const plaster=(x,y,z,w,h,d)=>bricks(x,y,32+z,w,h,d,new T.Color(0xc0c4b1))
 const solid=(x,z,w,d)=>{plaster(x,1.85,z,w,3.7,d);block(x,z,w,d)}
 solid(-49.65,0,.34,13.6)
 for(const s of [-1,1]){
  solid(-46.55,s*6.65,6.3,.32)
  solid(-44.5,s*4.3,.3,4.6)
  solid(-43.35,s*1.61,.38,.86)
  solid(-44,s*1.95,1.35,.23)
  // Open doors sit against the return walls.
  plank(wood,-44.11,1.43,s*1.21,1.58,2.86,.11)
  block(-44.11,s*1.21,1.58,.11)
  for(const y of [.54,1.48,2.37])plank(0x371f19,-44.1,y,s*1.14,1.31,.69,.05)
  piece('ring',0xd0a058,-44.7,1.29,s*1.06,.19,.19,.18)
  for(const z of [2.08,4.35,6.56]){
   piece('disc',stone,-43.46,1.58,s*z,.33,3.16,.33)
   for(const y of [.22,2.54])box(stone,-43.46,y,s*z,.5,.36,.5)
   block(-43.46,s*z,.36,.36)
  }
  for(const z of [3.2,5.44]){
   box(black,-44.32,1.41,s*z,.08,2.55,1.12)
   for(let i=-2;i<=2;i++)plank(wood,-44.26,1.42,s*z+i*.2,.06,2.46,.16)
  }
 }
 // Scalloped masonry arches with a recessed dark border.
 for(const z of [-5.45,-3.2,0,3.2,5.45]){
  const r=z?1.13:1.25,x=z?-43.46:-43.28
  const arch=new T.Shape()
  arch.moveTo(-r,3.75)
  for(let i=0;i<=90;i++){
   const u=i/45-1
   arch.lineTo(u*r,2.48+Math.sqrt(1-u*u)*(.78+.066*Math.cos(6*Math.PI*u)))
  }
  arch.lineTo(r,3.75)
  arch.closePath()
  const lintel=new T.Mesh(new T.ExtrudeGeometry(arch,{depth:.32,bevelEnabled:true,bevelSize:.026,bevelThickness:.032,bevelSegments:1}),
   new T.MeshStandardMaterial({color:stone,roughness:.95}))
  lintel.rotation.y=Math.PI/2
  lintel.position.set(x-.16,0,z+32)
  lintel.castShadow=lintel.receiveShadow=true
  town.add(lintel)
 }
 plaster(-46.55,5.49,0,6.44,3.55,13.62)
 for(const y of [3.64,7.21]){
  box(rust,-46.55,y,0,6.91,.18,14.05)
  box(stone,-46.55,y+.13,0,7.1,.11,14.24)
 }
 for(let i=-13;i<=13;i++){
  box(stone,-43.32,7.67,i*.5,.32,.62,.26)
  box(stone,-43.32,7.96,i*.5,.35,.15,.51)
 }
 for(const z of [-5.95,0,5.95]){
  const y=z?8:8.35
  for(const side of [-1,1])for(const offset of [-1,1])
   piece('disc',stone,-44.3+side*.7,y+.46,z+offset*.67,.16,1.48,.16)
  box(stone,-44.3,y+1.22,z,1.96,.16,1.96)
  piece('round',rust,-44.3,y+1.29,z,1.87,1.58,1.87)
  piece('cone',stone,-44.3,y+2.21,z,.29,.66,.29)
 }
 // Projecting carved jharokha.
 for(const y of [4.24,6.59])plank(wood,-42.98,y,0,1.35,.22,3.25)
 for(let i=-1;i<=1;i++){
  box(black,-42.63,5.4,i*.91,.66,2.11,.87)
  for(let j=-2;j<=2;j++)plank(wood,-42.27,5.38,i*.91+j*.15,.08,2.14,.08)
  for(const y of [4.65,6.14])plank(wood,-42.22,y,i*.91,.11,.12,.92)
  plank(wood,-42.9,4,i*.91,.88,.21,.24,.56)
 }
 const pane=new T.Mesh(new T.PlaneGeometry(1.23,1.87),new T.MeshBasicMaterial({color:0x9fa994}))
 pane.rotation.y=Math.PI/2;pane.position.set(-43.2,5.41,35.16);town.add(pane)
 for(const z of [-5.34,-3.16,3.16,5.34]){
  box(black,-43.26,5.39,z,.12,2.15,1.4)
  for(const s of [-1,1]){
   plank(wood,-43.15,5.4,z+s*.81,.19,2.14,.32)
   for(let i=0;i<9;i++)plank(0x342b25,-43.03,4.52+i*.22,z+s*.81,.06,.066,.33)
  }
  box(stone,-43.13,4.3,z,.52,.15,1.92)
 }
 const shade=new T.Group()
 town.add(shade);shade.position.set(-43.13,4.47,35.16)
 // A long veil and uneven hem in silhouette against the lit pane.
 const veil=new T.Shape()
 veil.moveTo(-.44,0)
 veil.bezierCurveTo(-.36,.42,-.31,.95,-.19,1.44)
 veil.bezierCurveTo(-.14,1.71,.14,1.68,.18,1.46)
 veil.bezierCurveTo(.3,1.04,.35,.42,.42,0)
 for(let i=0;i<10;i++)veil.lineTo(.4-.085*i,.045*(i%2))
 const apparition=new T.Mesh(new T.ShapeGeometry(veil),new T.MeshBasicMaterial({color:0x0a0d11,side:T.DoubleSide}))
 apparition.rotation.y=Math.PI/2
 shade.add(apparition)
 // Forecourt and open iron gates.
 for(const s of [-1,1]){
  plaster(-39,.62,s*4.26,.33,1.24,5.25);block(-39,s*4.26,.33,5.25,1.32)
  plaster(-39,1.04,s*1.72,.57,2.08,.57);block(-39,s*1.72,.57,.57,2)
  box(stone,-39,2.13,s*1.72,.72,.16,.72)
  piece('round',stone,-39,2.38,s*1.72,.38,.47,.38)
  for(let j=0;j<8;j++){
   const x=-39+j*.2,h=1.64+.29*Math.sin(j*.44)
   piece('disc',black,x,h/2,s*1.49,.054,h,.054)
   piece('cone',rust,x,h+.09,s*1.49,.12,.24,.12)
  }
  for(const y of [.28,1.42])box(rust,-38.3,y,s*1.49,1.54,.084,.08)
  block(-38.3,s*1.49,1.54,.08,1.8)
 }
 for(let i=0;i<14;i++)for(let j=-1;j<=1;j++)
  box(i%3?0x756e68:0x918782,-37.36-i*.83,.052,j*.75,.81,.049,.728,0,.023*Math.sin(i+j))
 // A forgotten cycle leaning against the outer wall.
 const iron=0x272325
 const bar=(z,y,b,h,r=.038,c=iron)=>{
  piece('disc',c,-38.54,(y+h)/2,(z+b)/2,r,Math.hypot(y-h,z-b),r,0,0,Math.atan2(b-z,h-y))
 }
 for(const z of [3.28,4.62]){
  piece('ring',black,-38.54,.49,z,.43,.43,.43,0,Math.PI/2)
  for(let i=0;i<9;i++)bar(z-.41*Math.cos(i*.35),.49-.41*Math.sin(i*.35),z+.41*Math.cos(i*.35),.49+.41*Math.sin(i*.35),.012,stone)
 }
 bar(3.28,.49,3.55,1.32);bar(3.55,1.32,3.76,1.32)
 bar(3.47,1.04,4.24,1.05);bar(3.47,1.04,4,.45);bar(4,.45,4.29,1.2)
 bar(4.62,.49,4.24,1.05);bar(4.62,.49,4,.45)
 box(wood,-38.54,1.21,4.29,.16,.085,.35)
 // Interior hallway, side passages, broken boards and a moonlit end window.
 for(const s of [-1,1]){
  solid(-47,s*2.35,.31,3.12)
  for(let i=0;i<4;i++)plank(wood,-48.85,.08,s*(1.7+i*.67),1.1,.09,.24,0,i*.41)
  for(let i=0;i<6;i++)plank(wood,-46.5,3.38,s*(i+.5),6.1,.32,.16)
 }
 box(black,-49.42,1.72,0,.12,2.6,1.85)
 for(let i=-2;i<=2;i++)plank(wood,-49.31,1.72,.35*i,.13,2.54,.08)
 const blue=new T.Mesh(new T.PlaneGeometry(1.66,2.38),new T.MeshBasicMaterial({color:0x3a5465}))
 blue.position.set(-49.34,1.72,32);blue.rotation.y=Math.PI/2;town.add(blue)
 for(const y of [1.2,2.12])plank(wood,-49.18,y,0,.12,.21,2.1,0,0,y===1.2?.23:-.31)
 const bulb=new T.Mesh(new T.SphereGeometry(.113,8,6),new T.MeshBasicMaterial({color:0xffb14c}))
 bulb.position.set(-42.88,2.29,30.42);town.add(bulb)
 for(const y of [2.1,2.5])piece('disc',black,-42.88,y,-1.58,.39,.1,.39)
 const light=new T.PointLight(0xff9a42,1.8,4)
 light.name="Haveli lantern";light.position.copy(bulb.position);light.position.x+=.2;town.add(light)
 // Empty swing and hanging roots.
 const swing=new T.Group()
 swing.position.set(-40.5,4.13,36.9);town.add(swing)
 plank(wood,-40.5,4.22,5.56,.29,.26,3.6)
 for(const s of [-1,1])put(swing,'disc',0xa58553,0,-1.59,s*.51,.036,3.18,.036)
 put(swing,'timber',wood,0,-3.18,0,.51,.11,1.26)
 for(let i=0;i<14;i++)piece('bough',wood,-40.54+.32*Math.sin(i),2.8,6.43+.44*Math.cos(i),.13,5.6,.13,0,0,.13*Math.cos(i))
 for(let i=0;i<11;i++)for(let j=0;j<6+i%5;j++)
  piece('sprig',0x38513a,-43+.12*Math.sin(j),7.45-j*.19,-6.5+i*1.28+.1*Math.sin(i+j),.24,.35,.16,j*.91)
 return t=>{
  swing.rotation.z=.18*Math.sin(t*1.86)
  shade.visible=Math.sin(t*.68)>-.48
  pane.material.color.setScalar(shade.visible?.28:.01)
  light.intensity=1.75+.23*Math.sin(12*t)+.15*Math.sin(19*t)
 }
}
