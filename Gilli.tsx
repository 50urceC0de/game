import React,{useEffect,useRef,useState} from 'react'
import * as T from 'three'
import {station} from './gilli'
import dirt from './earth.webp'
import './gilli.css'

const colors=['#c73d27','#1762ad','#008c65','#60329d','#c06710','#007387','#b93476','#515c1e','#332b94','#624033']
const clamp=v=>Math.max(0,Math.min(1,v))
function garden(canvas,model){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-25,25,13,-13,.1,120)
 const gl=new T.WebGLRenderer({canvas,antialias:true})
 gl.setPixelRatio(Math.min(devicePixelRatio,1.75))
 cam.position.set(0,34,21);cam.lookAt(0,0,-1.7)
 scene.add(new T.HemisphereLight(0xfff4de,0xab8252,1.9))
 const sun=new T.DirectionalLight(0xffe8c4,2.2)
 sun.position.set(-14,24,-9);scene.add(sun)
 function shape(parent,geo,color,x,y,z){
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({color}))
   m.position.set(x,y,z);parent.add(m);return m
 }
 const box=(parent,c,x,y,z,w,h,d)=>shape(parent,new T.BoxGeometry(w,h,d),c,x,y,z)
 const sphere=(parent,c,x,y,z,r)=>shape(parent,new T.SphereGeometry(r,14,10),c,x,y,z)
 function circle(c,x,z,r,w){
   const ring=shape(scene,new T.RingGeometry(r-w,r,80),c,x,.035,z)
   ring.rotation.x=-Math.PI/2;return ring
 }
 const ground=box(scene,0xd8ad7c,0,-.16,0,170,.3,110)
 const map=new T.TextureLoader().load(dirt)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(6,4);map.colorSpace=T.SRGBColorSpace
 ground.material.map=map;ground.material.color.set(0xfff4e6)
 circle(0xffedbf,0,-1,13,.09)
 for(let j=0;j<24;j++){
   const a=j*Math.PI/12
   const x=Math.sin(a)*13,z=Math.cos(a)*13-1
   const marker=box(scene,0xffedd4,x,.03,z,.09,.024,.5)
   marker.rotation.y=a
 }
 for(const sign of [-1,1]){
   for(let k=0;k<5;k++){
     const x=sign*(18.2+Math.sin(k*5)*.65),z=k*5-11
     box(scene,0x573b26,x,.9,z,.09,1.8,.09)
     const flag=box(scene,k%2?0xffcf39:0xc63724,x+.49,1.59,z,.96,.55,.06)
     flag.rotation.x=-.62
   }
 }
 circle(0xfff2cc,0,8,1.55,.08)
 box(scene,0x54331b,0,.02,8,.87,.05,.26)
 for(const side of [-1,1]){
   for(let j=-5;j<=5;j++){
     const x=side*(22+Math.sin(j*12)*1.8),z=j*4
     box(scene,0x724930,x,1.5,z,.5,3,.6)
     for(let k=0;k<3;k++)sphere(scene,[0x426539,0x789343,0x51752a][k],x+Math.sin(j+k),3+k*.66,z+Math.cos(k),1.95)
   }
 }
 for(let j=-7;j<=7;j++){
   box(scene,[0xbb7049,0xcf9963,0xc18354][(j+9)%3],j*4,.74,-16,3.98,1.5,.48)
   box(scene,0xe8cba3,j*4,1.56,-16,4,.13,.62)
   if(j%2)sphere(scene,0x688435,j*4,2,-19,2.8)
 }
 function stick(parent,length,radius,color){
   const obj=new T.Group();parent.add(obj)
   shape(obj,new T.CylinderGeometry(radius,radius,length,12),color,0,0,0)
   for(const d of [-1,1]){
    const tip=shape(obj,new T.ConeGeometry(radius,.23,12),0xe8b86d,0,d*(length/2+.115),0)
    tip.rotation.x=d<0?Math.PI:0
   }
   return obj
 }
 const actors=model.current.s.players.map((p,i)=>{
   const root=new T.Group();scene.add(root)
   const shirt=colors[i],skin=0xad6035
   box(root,shirt,0,1.22,0,.73,.93,.46)
   sphere(root,skin,0,1.94,0,.36)
   const hair=sphere(root,0x291c17,0,2.09,.04,.37);hair.scale.y=.77
   const legs=[],arms=[]
   for(const k of [-1,1]){
    const leg=box(root,0x223048,k*.22,.44,0,.29,.85,.34);legs.push(leg)
    box(leg,0x422c25,0,-.35,-.07,.31,.19,.52)
    const shoulder=new T.Group();root.add(shoulder);shoulder.position.set(k*.43,1.51,0)
    box(shoulder,shirt,0,-.15,0,.25,.36,.32)
    box(shoulder,skin,0,-.55,0,.2,.5,.23)
    sphere(shoulder,skin,0,-.83,0,.145);arms.push(shoulder)
   }
   const shade=circle(0x452d1e,0,0,.86,.86)
   shade.material.transparent=true;shade.material.opacity=.38;shade.scale.y=.55
   const mark=circle(0xfffbcd,0,0,1.01,.12)
   const bat=stick(root,2.1,.103,0x81411d)
   return {root,legs,arms,shade,mark,bat}
 })
 const peg=stick(scene,.68,.15,0x652908)
 for(const y of [-.23,.23])shape(peg,new T.CylinderGeometry(.155,.155,.09,12),0xffd448,0,y,0)
 const landing=circle(0xffffff,0,0,1.55,.18)
 const dot=circle(0x392313,0,0,.4,.4)
 const line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:0xfff6ce}))
 line.frustumCulled=false;scene.add(line)
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0)
 function locate(u,v){
   ray.setFromCamera(new T.Vector2(u*2-1,1-v*2),cam)
   return ray.ray.intersectPlane(plane,new T.Vector3())
 }
 let raf,width,height
 function frame(){
   const {s,drag,bar}=model.current,f=s.flight,now=Date.now()+(s.offset||0)
   if(bar?.current&&f)bar.current.style.transform='scaleX('+clamp((f.end-now)/(f.end-f.start))+')' 
   if(width!==canvas.clientWidth||height!==canvas.clientHeight){
     width=canvas.clientWidth;height=canvas.clientHeight
     const a=width/Math.max(1,height),half=Math.max(13.8,21/a)
     cam.left=-half*a;cam.right=half*a;cam.top=half;cam.bottom=-half
     cam.updateProjectionMatrix();gl.setSize(width,height,false)
   }
   const t=f?clamp((now-f.start)/(f.end-f.start)):0
   const lift=f?clamp(1+(now-f.start)/240):0
   const x=f?f.x*t:0,z=f?8+(f.z-8)*t:8
   peg.position.set(x,.2+lift*1.24+25*t*(1-t),z)
   peg.rotation.set(0,t*15,Math.PI/2+lift*5+t*27)
   dot.visible=!!f;dot.position.set(x,.055,z)
   landing.visible=!!f||!!drag
   if(f||drag){
     const a=f?f.x:Math.sin(drag.x*1.03)*(7+drag.y*13)
     const b=f?f.z:8-Math.cos(drag.x*1.03)*(7+drag.y*13)
     landing.position.set(a,.06,b);landing.scale.setScalar(1+.09*Math.sin(now/110))
     landing.material.color.set(s.turn===s.seat?0xffdf45:0x65fff4)
     line.visible=!!drag||!!f
     const attr=line.geometry.attributes.position
     attr.setXYZ(0,x,drag?.1:peg.position.y,z);attr.setXYZ(1,drag?a:x,.07,drag?b:z);attr.needsUpdate=true
   }else line.visible=false
   actors.forEach(({root,mark,shade,legs,arms,bat},i)=>{
     root.visible=shade.visible=!s.players[i].left
     const batting=i===s.turn,r=f?.runs[i]
     const [sx,sz]=station(s,i)
     const progress=r?clamp((now-r.start)/Math.max(1,r.arrival-r.start)):0
     const u=batting?-1:sx+(r?r.x-sx:0)*progress,v=batting?8.45:sz+(r?r.z-sz:0)*progress
     root.position.set(u,0,v);root.rotation.y=batting?0:Math.atan2(u-x,v-z)
     shade.position.set(u+.29,.04,v+.23)
     mark.visible=s.seat===i;mark.position.set(u,.05,v)
     bat.visible=batting
     bat.position.set(1.22,1.1,-.46)
     bat.rotation.set(0,-.7+lift*1.55,1.7)
     const stride=progress>0&&progress<1?Math.sin(now/70)*.7:0
     legs.forEach((leg,j)=>leg.rotation.x=j?stride:-stride)
     arms.forEach((arm,j)=>{
       arm.rotation.x=batting?1.16:r&&now>=r.start?1.36+t*.88:.25+(j?stride:-stride)
       arm.rotation.z=batting?.82:0
     })
   })
   gl.render(scene,cam);raf=requestAnimationFrame(frame)
 }
 frame()
 return {locate,dispose(){
  cancelAnimationFrame(raf)
  scene.traverse((o:any)=>{o.geometry?.dispose();o.material?.dispose()})
  map.dispose();gl.dispose()
 }}
}

export function Gilli({s,send,busy}){
 const canvas=useRef(null),view=useRef<any>(),model=useRef<any>({s})
 const [failed,fail]=useState(false)
 const clock=useRef<HTMLDivElement>(null)
 model.current.s=s;model.current.bar=clock
 useEffect(()=>{
   try{view.current=garden(canvas.current,model)}catch(e){console.error(e);fail(true)}
   return ()=>view.current?.dispose()
 },[s.n])
 const f=s.flight,batting=s.seat===s.turn,done=s.turn<0
 const tried=f?.runs[s.seat]
 function point(e){
   const r=e.currentTarget.getBoundingClientRect()
   const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
   return getComputedStyle(e.currentTarget).getPropertyValue('--rotated').trim()==='1'?[y,1-x]:[x,y]
 }
 function aim(e){
   const d=model.current.drag
   if(!d)return
   const [u,v]=point(e)
   d.x=Math.max(-1,Math.min(1,(u-d.u)*4))
   d.y=clamp((d.v-v)*2.6)
 }
 return <article className="gilli">
 <canvas ref={canvas} onPointerDown={e=>{
  if(!e.isPrimary||busy||done||failed)return
  const [u,v]=point(e)
  if(batting&&!f){
    e.currentTarget.setPointerCapture(e.pointerId)
    model.current.drag={u,v,x:0,y:0}
  }else if(f&&!batting&&!tried){
    const p=view.current.locate(u,v)
    if(p)send("shoot",{mode:"catch",x:p.x,y:p.z,serial:s.serial})
  }
 }} onPointerMove={aim} onPointerCancel={()=>model.current.drag=null}
 onPointerUp={e=>{
  if(!e.isPrimary)return
  aim(e);const d=model.current.drag;model.current.drag=null
  if(d&&d.y>.04&&batting&&!f&&!busy)send("shoot",{mode:"hit",x:d.x,y:d.y,serial:s.serial})
 }}/>
 <div className="gscore">{s.players.map((p,i)=><div key={i} style={{background:colors[i],opacity:p.left?.4:1}}>{i===s.turn?'◆ ':''}{i===s.seat?'You':p.name.slice(0,10)} · {p.wallet}</div>)}</div>
 {!done&&<div className="ghint">{f?batting?'Gilli in flight':tried?'Running to catch…':'Tap the blue ring to catch':batting?'Swipe up to hit · Aim left or right':s.players[s.turn].name+' batting'} · {s.shots+1}/3
 {f&&<div ref={clock} className="gtime"/>}
 {s.note&&<small>{s.note}</small>}</div>}
 {failed&&<section>WebGL 2 required</section>}
 {done&&<section><small>GILLI DANDA · FINAL SCORE</small><h2>Round complete</h2>
 {s.note&&<p>{s.note}</p>}
 {s.players.map((p,i)=><p key={i}>{p.name} · {p.wallet} runs · {p.catches} catches{p.left?' · Left':''}</p>)}
 {s.seat===s.players.findIndex(p=>!p.left)&&<button onClick={()=>send("again")}>Play again</button>}</section>}
 </article>
}
