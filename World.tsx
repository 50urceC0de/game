import React,{useEffect,useRef,useState} from 'react'
import * as T from 'three'
import {buildTown,places,floorAt,canStep} from './mohalla'
import './world.css'

function explore(canvas,stick,report,paused){
 const gl=new T.WebGLRenderer({canvas,antialias:true})
 gl.setPixelRatio(Math.min(devicePixelRatio,1.5))
 gl.shadowMap.enabled=true
 gl.shadowMap.type=T.PCFShadowMap
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.12,240)
 scene.background=new T.Color(0xffe2b4)
 scene.fog=new T.FogExp2(0xffdeb1,.014)
 const sun=new T.DirectionalLight(0xffe2aa,2.1)
 sun.position.set(-42,68,-26);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-76,right:76,top:76,bottom:-76,far:190})
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.055
 const {town,signs,walls,animate}=buildTown()
 scene.add(town,sun,new T.HemisphereLight(0xfff6e1,0xffdbc0,1.64))
 const markers=[]
 for(const [label,x,y,z,width] of signs){
  const c=document.createElement('canvas');c.width=512;c.height=116
  const g=c.getContext('2d')!
  g.fillStyle='#103d42';g.beginPath();g.roundRect(4,4,504,108,32);g.fill()
  g.strokeStyle='#ffcd69';g.lineWidth=6;g.stroke()
  g.fillStyle='#fff1cb';g.font='bold 54px system-ui';g.textAlign='center';g.fillText(label,256,76,470)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
  sprite.position.set(x,y,z);sprite.scale.set(width,width*.227,1);scene.add(sprite);markers.push(sprite)
 }
 const player=new T.Group();scene.add(player)
 function part(color,x,y,z,w,h,d,round=false){
  const mesh=new T.Mesh(round?new T.SphereGeometry(.5,14,10):new T.BoxGeometry(),new T.MeshStandardMaterial({color}))
  mesh.scale.set(w,h,d);mesh.position.set(x,y,z);mesh.castShadow=true;player.add(mesh);return mesh
 }
 part(0xe35328,0,1.06,0,.58,.72,.36)
 part(0xbc6e43,0,1.66,0,.51,.56,.5,true)
 part(0x352428,0,1.82,.025,.55,.34,.54,true)
 part(0xffd45d,0,1.22,.19,.58,.09,.02)
 const limbs=[]
 for(const s of [-1,1]){
  part(0x312225,s*.1,1.65,-.224,.045,.065,.05,true)
  limbs.push(part(0x234967,s*.16,.39,0,.245,.77,.31),part(0xc27a4e,s*.38,1,0,.16,.66,.26))
 }
 let yaw=0,pitch=.44,step=0,last=performance.now(),next=0,drag=null
 const keys=new Set<string>()
 const pos=player.position,target=new T.Vector3(),dir=new T.Vector3(),ray=new T.Ray(),hit=new T.Vector3()
 const blockers=[...walls,{x:34,z:-35,w:20,d:18,h:4}].map(b=>new T.Box3(
  new T.Vector3(b.x-b.w/2-.18,0,b.z-b.d/2-.18),new T.Vector3(b.x+b.w/2+.18,b.h+.2,b.z+b.d/2+.18)))
 function travel(i){
  const [,,cx,cz,x,z]=places[i]
  pos.set(x,floorAt(x,z),z);player.rotation.y=yaw=Math.atan2(x-cx,z-cz);pitch=.44;next=0
 }
 travel(0)
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  camera.aspect=w/h;camera.updateProjectionMatrix();gl.setSize(w,h,false)
 }
 resize()
 const down=e=>{if(!paused.current)keys.add(e.code)}
 const up=e=>keys.delete(e.code)
 const reset=()=>{keys.clear();stick.current=[0,0];drag=null}
 window.addEventListener('resize',resize);window.addEventListener('keydown',down)
 window.addEventListener('keyup',up);window.addEventListener('blur',reset)
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e}
 canvas.onpointermove=e=>{
  if(drag?.pointerId!==e.pointerId)return
  yaw-=(e.clientX-drag.clientX)*.007
  pitch=T.MathUtils.clamp(pitch+(e.clientY-drag.clientY)*.005,.12,1.25);drag=e
 }
 canvas.onlostpointercapture=()=>drag=null
 const key=(a,b)=>Number(keys.has(a)||keys.has(b))
 gl.setAnimationLoop(now=>{
  const dt=Math.min(.05,(now-last)/1000);last=now
  if(paused.current){reset();return}
  const sx=stick.current[0]+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')
  const sz=stick.current[1]+key('KeyS','ArrowDown')-key('KeyW','ArrowUp')
  const speed=Math.min(Math.hypot(sx,sz),1)*6.8
  if(speed>.2){
   const a=yaw+Math.atan2(sx,sz)
   const x=pos.x+Math.sin(a)*dt*speed,z=pos.z+Math.cos(a)*dt*speed
   if(canStep(walls,x,pos.z,pos.y))pos.x=x
   if(canStep(walls,pos.x,z,floorAt(pos.x,pos.z)))pos.z=z
   pos.y=floorAt(pos.x,pos.z)
   player.rotation.y=a+Math.PI;step+=dt*11
  }
  limbs.forEach((m,i)=>{const v=(i===0||i===3?1:-1)*Math.sin(step)*speed*.098
   m.rotation.x=v;m.position.z=-Math.sin(v)*.32;m.position.y=(i%2?1:.39)+.32*(1-Math.cos(v))})
  target.copy(pos);target.y+=1.38
  dir.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
  ray.set(target,dir)
  let distance=camera.aspect<1?8:6.4
  for(const b of blockers)if(ray.intersectBox(b,hit))distance=Math.min(distance,hit.distanceTo(target)-.14)
  camera.position.copy(target).addScaledVector(dir,Math.max(.25,distance));camera.lookAt(target)
  player.visible=distance>1.1
  for(const m of markers){
   const d=Math.hypot(m.position.x-pos.x,m.position.z-pos.z)
   m.visible=d<42 && (m.position.y<3 || d>4)
  }
  animate(now/1000);gl.render(scene,camera)
  if(now>=next){next=now+100;report({x:pos.x,z:pos.z,yaw})}
 })
 return {travel,dispose(){
  gl.setAnimationLoop(null)
  window.removeEventListener('resize',resize);window.removeEventListener('keydown',down)
  window.removeEventListener('keyup',up);window.removeEventListener('blur',reset)
  scene.traverse((m:any)=>{m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose();if(m.isInstancedMesh)m.dispose()})
  sun.shadow.dispose();gl.dispose()
 }}
}
export default function World(){
 const view=useRef(null),world=useRef(null),stick=useRef([0,0]),paused=useRef(false)
 const [open,show]=useState(false),[failed,fail]=useState(false)
 const [{x,z,yaw},report]=useState({x:0,z:9,yaw:0})
 function toggle(v){paused.current=v;show(v)}
 useEffect(()=>{
  try{world.current=explore(view.current,stick,report,paused)}catch(e){console.error(e);fail(true)}
  const shortcut=e=>{if(e.code==='Escape')toggle(false);if(e.code==='KeyM'&&!e.repeat)toggle(!paused.current)}
  window.addEventListener('keydown',shortcut)
  return ()=>{window.removeEventListener('keydown',shortcut);world.current?.dispose()}
 },[])
 const area=places.find(p=>Math.abs(x-p[2])<14&&Math.abs(z-p[3])<14)
 function move(e){
  const el=e.currentTarget
  if(!el.hasPointerCapture(e.pointerId))return
  const r=el.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2
  const n=Math.max(32,Math.hypot(dx,dy))
  stick.current=[dx/n,dy/n];el.firstChild.style.transform='translate('+dx/n*32+'px,'+dy/n*32+'px)'
 }
 return <div className="world">
 <canvas ref={view} aria-label="Apna Mohalla 3D world"/>
 <div className="district"><small>APNA MOHALLA</small><strong>{area?.[0]||'Colony Road'}</strong></div>
 <a href="/">Exit</a>
 {failed?<div className="atlas">3D view unavailable. Enable WebGL 2 and reload.</div>:<>
 <button className="atlasBtn" onClick={()=>toggle(true)}>
 <svg viewBox="-51 -51 102 102">{places.map(([name,,cx,cz],i)=><rect key={name} x={cx-14} y={cz-14} width="28" height="28" rx="4" fill={['#eab768','#ff8657','#d29562','#ffdbaa','#ddb97a','#cf8972','#92ad62','#55adb7','#76a676'][i]}/>)}
 <path transform={'translate('+x+' '+z+') rotate('+(-yaw*180/Math.PI)+')'} d="M0-8L6 6 0 3-6 6Z" fill="#122b37" stroke="white" strokeWidth="2"/></svg>Map</button>
 <button className="stick" aria-label="Drag to walk" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);move(e)}} onPointerMove={move}
 onLostPointerCapture={e=>{stick.current=[0,0];e.currentTarget.firstChild.style.transform='none'}}><i/></button>
 <div className="hint">Drag to look · WASD or joystick to walk</div>
 {open&&<div className="veil"><div className="atlas" role="dialog" aria-label="Town map">
 <button className="closeMap" onClick={()=>toggle(false)}>Close</button>
 <small>APNA MOHALLA　↑ N</small><h2>Where to?</h2>
 <div className="districts">{places.map(([name,desc,cx,cz],i)=><button key={name} style={{gridColumn:cx/34+2,gridRow:cz/34+2}} aria-current={area?.[0]===name} onClick={()=>{world.current.travel(i);toggle(false)}}>{name}<em>{desc}</em></button>)}</div>
 <p>Tap any location to travel there.</p></div></div>}
 </>}
 </div>
}
