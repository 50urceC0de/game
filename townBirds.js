import * as T from 'three'

// All birds share one low-poly mesh. Motion follows the fair's clock in seconds.
export function townBirds(town){
 const mesh=new T.InstancedMesh(new T.SphereGeometry(.5,8,6),new T.MeshStandardMaterial({roughness:.84}),320)
 mesh.name='Mohalla birds'
 mesh.frustumCulled=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 town.add(mesh)
 const root=new T.Object3D(),part=new T.Object3D(),matrix=new T.Matrix4(),color=new T.Color()
 const {sin,cos}=Math, sides=[-1,1]
 let count=0,first=true
 function place(x,y,z,yaw){
  root.position.set(x,y,z);root.rotation.y=yaw;root.updateMatrix()
 }
 function oval(c,x,y,z,w,h,d,roll=0,pitch=0){
  part.position.set(x,y,z);part.rotation.set(pitch,0,roll);part.scale.set(w,h,d);part.updateMatrix()
  mesh.setMatrixAt(count,matrix.multiplyMatrices(root.matrix,part.matrix))
  if(first)mesh.setColorAt(count,color.setHex(c))
  count++
 }
 function pigeon(t,flying){
  const flap=flying ? .84*sin(t*10):0
  oval(0x89919c,0,0,0,.19,.2,.41)
  oval(0x35585c,0,.09,.14,.15,.17,.16)
  oval(0xd39b53,0,.08,.24,.055,.044,.11)
  oval(0x39404a,0,0,-.23,.18,.045,.24)
  for(const s of sides){
   if(flying){
    oval(0x687481,s*.22*cos(flap),.05+.22*sin(flap),0,.52,.055,.25,s*flap)
    oval(0x323747,s*.52*cos(flap),.05+.52*sin(flap),-.055,.32,.04,.18,s*flap)
   }else oval(0x535966,s*.079,.01,-.055,.065,.16,.33)
  }
 }
 function peacock(t){
  const spread=.14+1.14*Math.pow(.5+.5*sin(t*.52),2),bob=.035*sin(t*5)
  for(let i=-9;i<=9;i++){
   const a=spread*i/9,x=sin(a),y=cos(a),r=1.38-.07*(i%2)**2
   oval(i%2?0x166643:0x25875d,x*.74,.39+y*.74,-.32,.23,1.56,.08,-a)
   oval(0xd6a037,x*r,.39+y*r,-.27,.16,.23,.05,-a)
   oval(0x22b4bb,x*r,.39+y*r,-.24,.124,.16,.04,-a)
   oval(0x132861,x*r,.39+y*r,-.22,.079,.11,.035,-a)
  }
  for(const s of sides){
   oval(0x86613b,s*.095,.16,s*.08*sin(t*5),.04,.34,.04)
   oval(0x9c6f37,s*.17,.41,0,.14,.27,.52)
  }
  oval(0x155479,0,.43,0,.43,.4,.72)
  oval(0x104bb4,0,.68+bob,.29,.2,.67,.21,0,.25)
  oval(0x1858b7,0,.99+bob,.38,.21,.21,.24)
  oval(0xdfac65,0,.97+bob,.53,.085,.07,.18)
  for(const s of sides){
   oval(0xfff1d6,s*.092,1+bob,.4,.04,.072,.125)
   oval(0x141820,s*.111,1.01+bob,.42,.027,.039,.042)
  }
  for(let i=-1;i<=1;i++)oval(0x116b80,i*.048,1.13+bob,.34,.033,.16,.04,-i*.36)
 }
 function update(t){
  count=0
  for(let i=0;i<8;i++){
   const a=t*.145+i*.049,r=27+i%3*1.1
   place(r*sin(a),13+i*.32+sin(a*3),r*cos(a),a+Math.PI/2)
   pigeon(t+i,true)
  }
  for(let i=0;i<6;i++){
   place(27+(i%3-1)*.65,4.16,-26.8-Math.floor(i/3)*.55,Math.sin(t+i)+i)
   // Perch along the rooftop edge away from the ramp.
   pigeon(t,false)
  }
  for(let i=0;i<2;i++){
   const a=t*.21+i*3
   place(-39+i*10+1.1*sin(a),.06,33+1.1*cos(a),a+Math.PI/2)
   peacock(t+i*5)
  }
  mesh.count=count;mesh.instanceMatrix.needsUpdate=true;first=false
 }
 update(0)
 return update
}
