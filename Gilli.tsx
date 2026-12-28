import {paints} from './gear'
import React,{useEffect,useRef,useState} from 'react'
import * as T from 'three'
import {station,impact,drop,tossHeight} from './gilli'
import dirt from './earth.webp'
import './gilli.css'

const colors=['#c73d27','#1762ad','#008c65','#60329d','#c06710','#007387','#b93476','#515c1e','#332b94','#624033']
const clamp=v=>Math.max(0,Math.min(1,v))
function garden(canvas,model){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,2,.06,150)
 const gl=new T.WebGLRenderer({canvas,antialias:true})
 gl.setPixelRatio(Math.min(devicePixelRatio,1.75))
 scene.background=new T.Color(0x9ed3ed)
 scene.fog=new T.Fog(0xffe3c2,22,64)
 gl.shadowMap.enabled=true
 gl.shadowMap.type=T.PCFShadowMap
 scene.add(new T.HemisphereLight(0xfff4de,0xab8252,1.9))
 const sun=new T.DirectionalLight(0xffe8c4,2.2)
 sun.position.set(-14,24,-9);scene.add(sun)
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-23,right:23,bottom:-21,top:21,far:65})
 sun.shadow.normalBias=.02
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
 ground.receiveShadow=true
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
 for(let j=-6;j<=6;j++){
   const h=3.2+2.1*Math.sin(13*j+1),x=j*5.4
   box(scene,[0xe9ab78,0xc28973,0x73afba][(j+6)%3],x,h/2,-25,5.15,h,5)
   box(scene,0xffe3bd,x,h,-25,5.4,.18,5.4)
   for(let k=-1;k<=1;k++)box(scene,0x374855,x+k*1.44,h-.94,-22.45,.76,1.18,.14)
   if(j%2)shape(scene,new T.CylinderGeometry(.78,.78,1.4,16),0x384047,x,h+.8,-24)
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
   const shirt=paints[p.asset]??colors[i],skin=0xad6035
   const body=new T.Group();root.add(body);body.position.y=.89
   function oval(parent,c,x,y,z,a,b,d){
     const m=sphere(parent,c,x,y,z,1);m.scale.set(a,b,d);return m
   }
   const torso=shape(body,new T.CylinderGeometry(.395,.312,.74,18),shirt,0,.36,0)
   torso.scale.z=.65
   oval(body,shirt,0,.675,0,.405,.135,.24)
   oval(body,0x202d42,0,-.025,0,.32,.16,.21)
   oval(body,skin,0,.82,0,.127,.16,.13)
   const head=new T.Group();body.add(head);head.position.y=1.046
   oval(head,skin,0,0,0,.226,.281,.238)
   oval(head,0x261c19,0,.114,.048,.245,.215,.243)
   oval(head,0x261c19,0,.039,.14,.205,.176,.142)
   oval(head,skin,0,-.04,-.224,.046,.054,.06)
   const stripe=shape(body,new T.CylinderGeometry(.355,.35,.045,18),0xf9e9c5,0,.21,0);stripe.scale.z=.68
   const legs=[],arms=[]
   for(const k of [-1,1]){
     oval(head,skin,k*.215,-.025,0,.04,.067,.052)
     oval(head,0x251a15,k*.085,.009,-.22,.02,.017,.012)
     const leg=new T.Group();root.add(leg);leg.position.set(k*.168,.86,0)
     const thigh=shape(leg,new T.CylinderGeometry(.154,.108,.445,12),0x273953,0,-.194,-.05)
     thigh.rotation.x=.24
     oval(leg,0x273953,0,-.408,-.1,.11,.112,.113)
     const calf=shape(leg,new T.CylinderGeometry(.11,.079,.37,12),0x25364d,0,-.585,-.057)
     calf.rotation.x=-.25
     oval(leg,0xe8dfcd,0,-.777,-.056,.109,.079,.204)
     oval(leg,0x272731,0,-.82,-.056,.11,.033,.207)
     legs.push(leg)
     const shoulder=new T.Group();body.add(shoulder);shoulder.position.set(k*.349,.66,0)
     oval(shoulder,shirt,0,0,0,.135,.132,.141)
     const upper=shape(shoulder,new T.CylinderGeometry(.128,.089,1,14),shirt,0,0,0)
     const fore=shape(shoulder,new T.CylinderGeometry(.094,.061,1,14),skin,0,0,0)
     const elbow=sphere(shoulder,skin,0,0,0,.09)
     const fist=oval(shoulder,skin,0,0,0,.083,.104,.078)
     const segment=(m,a,b)=>{
       const delta=b.clone().sub(a)
       m.position.copy(a).lerp(b,.5)
       m.scale.y=delta.length()
       m.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),delta.normalize())
     }
     arms.push((target,bend)=>{
       const end=body.worldToLocal(root.localToWorld(target)).sub(shoulder.position)
       elbow.position.copy(end).multiplyScalar(.5).add(bend)
       fist.position.copy(end)
       segment(upper,new T.Vector3(),elbow.position)
       segment(fore,elbow.position,end)
     })
   }
   const shade=circle(0x452d1e,0,0,.86,.86)
   shade.material.transparent=true;shade.material.opacity=.38;shade.scale.y=.55
   const mark=circle(0xfffbcd,0,0,1.01,.12)
   const bat=new T.Group();root.add(bat)
   shape(bat,new T.CylinderGeometry(.067,.046,1.62,14),0x955126,0,0,0)
   shape(bat,new T.CylinderGeometry(.055,.055,.38,14),0x422016,0,-.55,0)
   for(const y of [.64,.72])shape(bat,new T.CylinderGeometry(.069,.069,.033,14),0xffd873,0,y,0)
   root.traverse(o=>o.castShadow=true)
   return {root,legs,arms,shade,mark,bat,body,head}
 })
 const peg=stick(scene,.46,.087,0x652908)
 for(const y of [-.16,.16])shape(peg,new T.CylinderGeometry(.089,.089,.05,12),0xffd448,0,y,0)
 peg.traverse(o=>o.castShadow=true)
 const landing=circle(0xffffff,0,0,1.55,.18)
 const dot=circle(0x392313,0,0,.18,.18)
 const line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:0xfff6ce}))
 line.frustumCulled=false;scene.add(line)
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0)
 function locate(u,v){
   ray.setFromCamera(new T.Vector2(u*2-1,1-v*2),cam)
   return ray.ray.intersectPlane(plane,new T.Vector3())
 }
 let raf,width,height
 function frame(){
   const {s,bar}=model.current,f=s.flight,now=Date.now()+(s.offset||0)
   const ms=s.toss?now-s.toss.start:f?.ms??0
   const air=clamp((ms-impact)/(drop-impact))
   if(bar?.current){
     if(f)bar.current.style.transform='scaleX('+clamp((f.end-now)/(f.end-f.start))+')'
     else bar.current.style.left=(100*air)+'%'
   }
   if(width!==canvas.clientWidth||height!==canvas.clientHeight){
     width=canvas.clientWidth;height=canvas.clientHeight
     cam.aspect=width/Math.max(1,height)
     cam.fov=Math.max(52,2*Math.atan(1.05/cam.aspect)*180/Math.PI)
     cam.updateProjectionMatrix();gl.setSize(width,height,false)
   }
   const t=f?clamp((now-f.start)/(f.end-f.start)):0
   const swing=f?clamp((now-f.start+120)/260):0
   const x=f?f.x*t:0,z=f?8+(f.z-8)*t:8
   const close=s.turn===s.seat
   if(close){
     // Locked crease view, then pan onto the shot and track from behind.
     // The trailing camera stays inside the boundary even on a square hit.
     const smooth=(v)=>{const u=clamp(v);return u*u*(3-2*u)}
     const follow=smooth(t/.34),wide=smooth((t-.37)/.6)
     const dir=f?Math.atan2(f.x,8-f.z):0
     const side=Math.sin(dir),forward=Math.cos(dir)
     const trail=6.8+wide*3.3
     const height=.14+((f?.height??.14)-.14)*(1-t)+24*t*(1-t)
     const mix=T.MathUtils.lerp
     cam.position.set(mix(.35,x-side*trail+forward*1.8,follow),
       mix(2.04,height*.68+4.4+wide*2.1,follow),mix(12.35,z+forward*trail+side*1.8,follow))
     cam.lookAt(mix(-.11,x+side*.65,follow),mix(1.04,height*.72+.54,follow),mix(7,z-forward*.65,follow))
   }else{
     cam.position.set(0,16,18)
     cam.lookAt(0,0,-1.6)
   }
   cam.updateMatrixWorld()
   peg.position.set(x,f?(.14+(f.height-.14)*(1-t)+24*t*(1-t)):tossHeight(ms),z)
   peg.rotation.set(0,t*15,Math.PI/2+air*4*Math.PI+t*27)
   dot.visible=!!f||!!s.toss;dot.position.set(x,.055,z)
   landing.visible=line.visible=!!f
   if(f){
     landing.position.set(f.x,.06,f.z);landing.scale.setScalar(1+.09*Math.sin(now/110))
     landing.material.color.set(close?0xffdf45:0x65fff4)
     const attr=line.geometry.attributes.position
     attr.setXYZ(0,x,peg.position.y,z);attr.setXYZ(1,x,.07,z);attr.needsUpdate=true
   }
   actors.forEach(({root,mark,shade,legs,arms,bat,body,head},i)=>{
     root.visible=shade.visible=!s.players[i].left
     const batting=i===s.turn,r=f?.runs[i]
     const [sx,sz]=station(s,i)
     const progress=r?clamp((now-r.start)/Math.max(1,r.arrival-r.start)):0
     const u=batting?-1.18:sx+(r?r.x-sx:0)*progress,v=batting?8.53:sz+(r?r.z-sz:0)*progress
     root.position.set(u,0,v);root.rotation.y=batting?0:Math.atan2(u-x,v-z)
     shade.position.set(u+.29,.04,v+.23)
     mark.visible=s.seat===i&&!batting;mark.position.set(u,.05,v)
     body.rotation.set(batting?-.18+.15*swing:-.06,batting?-.79+.78*swing:0,batting?-.17+.12*swing:0)
     head.rotation.y=batting?-.38+.2*swing:0
     head.rotation.x=batting?-.58+.64*clamp(air*3):.28
     bat.visible=batting
     if(batting){
       // Swing the free end down at the pointed tip, draw back, then
       // sweep through the airborne stick towards the selected field.
       const down=clamp(ms/impact)
       const back=clamp((ms-impact)/240)
       const reach=Math.sin(swing*Math.PI)
       const angle=f?Math.atan2(f.x,8-f.z):0
       const grip=new T.Vector3(.37,.98+.29*back+.22*reach,-.34)
       const aim=new T.Vector3(1.03+.28*back,.82-.7*down+1.02*back,-.54+1.12*back)
       if(f){
         const through=new T.Vector3(1.18,f.height,-.53)
         if(swing<.46)aim.lerp(through,swing/.46)
         else aim.copy(through).lerp(new T.Vector3(.78+Math.sin(angle)*1.4,1.76,-1.32), (swing-.46)/.54)
       }
       const axis=aim.sub(grip).normalize()
       bat.position.copy(grip).addScaledVector(axis,.41)
       bat.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis)
       arms.forEach((arm,j)=>{
         const hand=grip.clone().addScaledVector(axis,j?.08:-.12)
         arm(hand,new T.Vector3(j?.18:-.18,-.14,.15))
       })
     }
     const stride=progress>0&&progress<1?Math.sin(now/70)*.7:0
     legs.forEach((leg,j)=>{
       leg.rotation.set(j?stride:-stride,batting?-.48:0,batting?(j?.14:-.14):0)
     })
     arms.forEach((arm,j)=>{
       if(batting)return
       const up=r&&now>=r.start?clamp(t*1.34):0
       arm(new T.Vector3(j?.23:-.23,.78+up*1.1,-.2-up*.33+(j?stride:-stride)*.42),new T.Vector3(j?.13:-.13,-.08,.12))
     })
   })
   gl.render(scene,cam);raf=requestAnimationFrame(frame)
 }
 frame()
 return {locate,dispose(){
  cancelAnimationFrame(raf)
  scene.traverse((o:any)=>{o.geometry?.dispose();o.material?.dispose()})
  sun.shadow.dispose();map.dispose();gl.dispose()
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
 return <article className="gilli">
 <canvas ref={canvas} onPointerDown={e=>{
  if(!e.isPrimary||busy||done||failed)return
  const [u,v]=point(e)
  if(batting&&!f){
    if(!s.toss)send("shoot",{mode:"lift",serial:s.serial})
    else send("shoot",{mode:"hit",x:Math.max(-1,Math.min(1,(u-.5)*2.25)),y:Date.now()+(s.offset||0)-s.toss.start,serial:s.serial})
  }else if(f&&!batting&&!tried){
    const p=view.current.locate(u,v)
    if(p)send("shoot",{mode:"catch",x:p.x,y:p.z,serial:s.serial})
  }
 }}/>
 <div className="gscore">{s.players.map((p,i)=><div key={i} style={{background:paints[p.asset]??colors[i],opacity:p.left?.4:1}}>{i===s.turn?'◆ ':''}{i===s.seat?'You':p.name.slice(0,10)} · {p.wallet}</div>)}</div>
 {!done&&<div className="ghint">{f?batting?'Gilli in flight':tried?'Running to catch…':'Tap the blue ring to catch':batting?s.toss?'Tap left, centre or right to hit':'Tap to lift the gilli':s.players[s.turn].name+(s.toss?' lifting…':' batting')} · {s.shots+1}/3
 {batting&&s.toss&&<div className="timing"><div ref={clock}/></div>}
 {f&&<div ref={clock} className="gtime"/>}
 {s.note&&<small>{s.note}</small>}</div>}
 {failed&&<section>WebGL 2 required</section>}
 {done&&<section><small>GILLI DANDA · FINAL SCORE</small><h2>Round complete</h2>
 {s.note&&<p>{s.note}</p>}
 {s.players.map((p,i)=><p key={i}>{p.name} · {p.wallet} runs · {p.catches} catches{p.left?' · Left':''}</p>)}
 {s.seat===s.players.findIndex(p=>!p.left)&&<button onClick={()=>send("again")}>Play again</button>}</section>}
 </article>
}
