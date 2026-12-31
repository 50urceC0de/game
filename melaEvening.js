import {haunt} from './haveli.js'
import {cloudNoise} from "./horizon.js"
import {stage} from './magic.js'
import * as T from 'three'
import {extra} from './residents.js'

const tau=2*Math.PI
const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
export function atmosphere(x,z){
 const d=Math.hypot(x,Math.max(0,Math.abs(z+35)-9))
 return {dusk:smooth((36-d)/25),volume:.58*smooth((27-d)/18)}
}
// Closed paths through pedestrian aisles, with paired walkers and short pauses.
const walks=[
 [-10,-25,10,-25],[-9,-24.2,9,-24.2],[-.95,-20,-.95,-37],
 [.86,-40,1.12,-20],[-11,-29.72,9,-29.72],[-11,-36,0,-36],
 [1.6,-42,1.6,-35],[-11.75,-21,-11.75,-26],
 [11.8,-26,11.8,-21],[-8,-20,8,-20],
 [14.35,-21,14.35,-44],[19.68,-44,19.68,-21]
]
export const visitors=walks.length*2
export const cpuVisitors=(online=0)=>Math.max(0,visitors-2*online)
export function walker(i,t){
 const [a,b,c,d]=walks[i>>1],len=Math.hypot(c-a,d-b)
 const phase=t*1.18/len+(i%2)*1.21+(i>>1)*.64
 const u=phase%2,back=u>=1,k=Math.min(1,(u%1)*1.15)
 const f=back?1-k:k,side=(i%2-.5)*.7
 return {x:a+(c-a)*f+side*(d-b)/len,z:b+(d-b)*f-side*(c-a)/len,
  yaw:Math.atan2(a-c,b-d)+(back?Math.PI:0),speed:k<1?3.4:0}
}
const colors=[0xff4254,0xffbe24,0x43dfcc,0xa586ff,0xf570c0,0x48aaff]
const bulbs=[0xffdb76,0xff807a,0x92fff3,0xfff2ab,0xf7a1ff]
export function evening(scene,sun,sky,webgl){
 const group=new T.Group()
 scene.add(group)
 const midnight=new T.Color(0x101c2a),silver=new T.Color(0x86b3de),baseDensity=scene.fog.density
 const floorLight=sky.groundColor.clone(),moonFloor=new T.Color(0x516989)
 const daylight=scene.background.clone(),fog=scene.fog.color.clone(),hemi=sky.color.clone()
 const violet=new T.Color(0x514371),rose=new T.Color(0xc16c82),blue=new T.Color(0xaca5ff)
 const gradient=webgl?new T.Mesh(new T.SphereGeometry(165,32,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{night:{value:0},mixDusk:{value:0},clouds:{value:cloudNoise()},drift:{value:0}},
  vertexShader:'varying vec3 dir;void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 dir;uniform float night;uniform float mixDusk; uniform sampler2D clouds; uniform float drift;
  void main(){
    vec3 d=normalize(dir);
    vec3 sky=mix(vec3(1.,.30,.11),vec3(.23,.072,.27),smoothstep(.0,.28,d.y));
    sky=mix(sky,vec3(.018,.021,.11),smoothstep(.2,.62,d.y));
    float r=distance(d,normalize(vec3(.37,.48,-1.)));
    sky+=vec3(1.,.80,.49)*(.12*exp(-r*12.)+1.-smoothstep(.048,.051,r));
    vec3 day=mix(vec3(1.,.76,.456),vec3(.19,.56,.89),smoothstep(.0,.42,d.y));
    day=mix(day,vec3(.052,.24,.56),smoothstep(.36,.94,d.y));
    day+=vec3(1.,.86,.57)*(.33*exp(-r*7.)+1.-smoothstep(.044,.048,r));
    vec2 uvCloud=.042*d.xz/max(.13,d.y)+vec2(drift,0.);
    float n=.52*texture2D(clouds,uvCloud).r+.27*texture2D(clouds,uvCloud*2.1).r
           +.14*texture2D(clouds,uvCloud*4.3).r+.07*texture2D(clouds,uvCloud*9.).r;
    float cover=smoothstep(.47,.69,n)*smoothstep(.08,.29,d.y);
    vec3 cloud=mix(vec3(1.,.96,.88),vec3(.85,.32,.26),mixDusk);
    gl_FragColor=vec4(mix(mix(day,sky,mixDusk),cloud,cover*(.89-.5*mixDusk)),1.);
    float moon=distance(d,normalize(vec3(-1.,.48,-.42)));
    vec3 dark=vec3(.006,.013,.026)*(.35+n)+vec3(.53,.7,.91)*(.1*exp(-moon*9.)+1.-smoothstep(.049,.052,moon))*(1.-cover*.55);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,dark,night);
    #include <colorspace_fragment>
  }`
 })):null
 if(gradient){gradient.renderOrder=-10;scene.add(gradient)}
 const lamps=[[-7,-26],[7,-26],[0,-37]].map(([x,z])=>{
  const lamp=new T.PointLight(0xffaa55,0,13,1.55)
  lamp.position.set(x,4,z);scene.add(lamp);return lamp
 })
 const dummy=new T.Object3D(),tone=new T.Color()
 function batch(geometry,n,lit=false){
  const m=new T.InstancedMesh(geometry,lit?new T.MeshBasicMaterial({fog:false}):new T.MeshStandardMaterial(),n)
  m.frustumCulled=false;m.count=0;group.add(m);return m
 }
 const lampsMesh=batch(new T.SphereGeometry(.5,6,4),300,true)
 const ribbons=batch(new T.BoxGeometry(),180)
 const balloons=batch(new T.SphereGeometry(.5,10,7),42)
 const people=[batch(new T.BoxGeometry(),240),batch(new T.SphereGeometry(.5,8,6),240)]
 const templates=[0,1,2,3].map(extra)
 const halo=webgl?new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 v;varying vec3 tint;void main(){
    v=uv-.5;tint=instanceColor;
    vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    center.xy+=position.xy*length(instanceMatrix[0].xyz)*7.;
    gl_Position=projectionMatrix*center;
  }`,
  fragmentShader:`varying vec2 v;varying vec3 tint;void main(){
   gl_FragColor=vec4(tint,.55*pow(max(0.,1.-length(v)*2.),3.));
   #include <colorspace_fragment>
  }`
 }),300):null
 if(halo){halo.count=0;halo.frustumCulled=false;group.add(halo)}
 function put(m,x,y,z,w,h,d,c,rz=0,rx=0){
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,0,rz);dummy.updateMatrix()
  m.setMatrixAt(m.count,dummy.matrix);m.setColorAt(m.count++,tone.set(c))
 }
 function light(x,y,z,s,c){
  put(lampsMesh,x,y,z,s,s,s,c)
  if(halo)put(halo,x,y,z,s,s,s,c)
 }
 function bouquet(x,y,z,i,t,n){
  for(let j=0;j<n;j++){
   const dx=(j-(n-1)/2)*.33+.17*Math.sin(t*1.36+i+j*.3)
   const dy=1.33+.43*(j%2)+.12*Math.cos(i*2+j+t)
   const dz=.21*Math.sin(i+j*2+t*.84)
   put(ribbons,x+dx/2,y+dy/2,z+dz/2,.017,Math.hypot(dx,dy,dz),.017,0xffdfa3,-Math.atan2(dx,Math.hypot(dy,dz)),Math.atan2(dz,dy))
   put(balloons,x+dx,y+dy+.22,z+dz,.47,.61,.47,colors[(i+j)%6])
   light(x+dx-.1,y+dy+.35,z+dz+.17,.075,0xfff7de)
  }
 }
 function draw(t,pos,show=false,online=0){
  const {dusk,volume}=atmosphere(pos.x,pos.z)
  scene.userData.dusk=dusk
  scene.background.copy(daylight).lerp(violet,dusk)
  scene.fog.color.copy(fog).lerp(rose,dusk)
  sky.color.copy(hemi).lerp(blue,dusk);sky.intensity=1.64-dusk*.73
  sun.intensity=2.1-1.52*dusk
  const {night,depth}=haunt(pos.x,pos.z)
  if(gradient)gradient.material.uniforms.night.value=night
  scene.fog.density=baseDensity+night*.025+depth*.08
  sky.groundColor.copy(floorLight).lerp(moonFloor,night)
  if(night){
   scene.background.lerp(midnight,night)
   scene.fog.color.lerp(midnight,night)
   sky.color.lerp(silver,night)
   sky.intensity*=1-night*(.81+depth*.092)
   sun.intensity*=1-night*.91
  }
  lamps.forEach(l=>l.intensity=27*dusk)
  if(gradient){gradient.position.copy(pos);gradient.material.uniforms.mixDusk.value=dusk;gradient.material.uniforms.drift.value=(t*.00045)%10}
  group.visible=Math.hypot(pos.x,pos.z+34)<47
  if(!group.visible)return volume
  for(const m of group.children)m.count=0
  for(const [j,z] of [-21,-29.8,-36.5,-43.5].entries()){
   const y0=6.65+j*.53
   for(let i=0;i<29;i++){
    const u=i/28,px=-12+u*24,y=y0-1.43*Math.sin(u*Math.PI)
    light(px,y,z,.195+.035*Math.sin(t*2+i*.44),bulbs[(i+j)%5])
    if(i<28){
     const next=y0-1.43*Math.sin((i+1)/28*Math.PI)
     put(ribbons,px+12/28,(y+next)/2,z,.89,.028,.028,0x392335,Math.atan2(next-y,24/28))
    }
   }
   for(const x of [-12,12])put(ribbons,x,y0/2,z,.12,y0,.12,0x683934)
  }
  for(let i=0;i<48;i++){
   const a=i*tau/48+t*.13
   light(-6+5.8*Math.cos(a),8.8+5.8*Math.sin(a),-40.78,.23,bulbs[Math.floor(i/4)%5])
  }
  for(let i=0;i<20;i++)light(7+4.78*Math.sin(i*tau/20),3.87,-39+4.78*Math.cos(i*tau/20),.25,bulbs[i%5])
  for(const x of [-10,-5,5,10])for(let i=0;i<7;i++)light(x+(i-3)*.54,2.47,-26.56,.17,0xffffaf)
  for(const [i,x] of [-4.35,4.35,-11.8,11.8].entries())bouquet(x,1.69,i<2?-22.85:-28,i,t,5)
  const budget=cpuVisitors(online)
  for(let i=0;i<visitors+4;i++){
   const watching=i>=visitors
   if(!watching&&(i*7)%visitors>=budget)continue
   const {x,z,yaw,speed}=watching?spectator(i-visitors,t,show):walker(i,t)
   if(Math.hypot(pos.x-x,pos.z-z)<1.25||Math.hypot(pos.x-x,pos.z-z)>32)continue
   const {player,pose}=templates[(i*3)%4]
   player.position.set(x,.08,z);player.rotation.y=yaw
   player.scale.setScalar(.86+(i%4)*.055)
   pose(t*5.4+i,speed);player.updateMatrixWorld()
   for(const part of player.children){
    const m=people[Number(part.geometry.type==='SphereGeometry')]
    m.setMatrixAt(m.count,part.matrixWorld)
    m.setColorAt(m.count++,part===player.children[0]?tone.set(colors[i%6]):part.material.color)
   }
   if(i<visitors&&i%4===0)bouquet(x+.33*Math.cos(yaw),.88,z-.33*Math.sin(yaw),i,t,1)
  }
  for(const m of group.children){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
  return volume
 }
 return {draw,dispose(){gradient?.material.uniforms.clouds.value.dispose();templates.forEach(({player})=>player.children.forEach(m=>{m.geometry.dispose();m.material.dispose()}))}}
}

// Spectators approach from the side, pause to watch, then walk on.
export function spectator(i,t,show){
 const side=i%2?1:-1
 const cycle=(t+i*6)%24
 const z=stage[1]+(i<2?1.4:2.55)+Math.max(0,Math.abs(cycle-12)-7)*1.55
 const x=stage[0]+side*(i<2?2.04:1.9)
 const still=cycle>=5&&cycle<=19
 return {x,z,yaw:still?Math.atan2(x-stage[0],z-stage[1]):cycle<5?0:Math.PI,
  speed:still?(show ? .46:.14):3.5}
}
