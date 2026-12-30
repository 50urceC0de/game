import {checkpoint} from './reload.js'
import {pixelRatio} from './renderBudget'
import {observer,stopReaction} from './reactions'
import {paints} from './gear'
import {cycleTrack} from './cycle'
import React,{useEffect,useRef,useState} from 'react'
import * as T from 'three'
import {distance,pushBoat} from './boats.js'
import {projectedRace,raceMotion} from './raceMotion.js'
import dirt from './earth.webp'
import './boats.css'

const defaults=[0xff563b,0x236beb,0xf8b921,0x9a42dc,0x00916d,0xff6098,0x00bddd,0x90482d,0xa1c820,0x303768]
const bend=d=>1.6*Math.sin(d*.14)+.32*Math.sin(d*.32)
function river(canvas,s,paint){
 const mobile=matchMedia("(pointer:coarse)").matches
 const gl=new T.WebGLRenderer({canvas,antialias:!mobile})
 gl.setPixelRatio(pixelRatio(mobile?1.2:1.6))
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(57,2,.04,120)
 scene.fog=new T.FogExp2(0xc7e5e2,.041)
 scene.add(new T.HemisphereLight(0xfff8ef,0x889ca1,1.85))
 const sun=new T.DirectionalLight(0xffecd0,2.1)
 sun.position.set(-6,9,3);scene.add(sun)
 const sky=document.createElement('canvas')
 sky.width=mobile?900:1800;sky.height=mobile?450:900
 const c=sky.getContext('2d')!,g=c.createLinearGradient(0,0,0,340)
 if(mobile)c.scale(.5,.5)
 g.addColorStop(0,'#69b6da');g.addColorStop(1,'#e5f4e9')
 c.fillStyle=g;c.fillRect(0,0,1800,900)
 let seed=42
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<60;i++){
  c.fillStyle='rgba(255,255,255,.18)';c.beginPath()
  c.ellipse(rand()*1800,110+rand()*190,45+rand()*180,20+rand()*35,0,0,7);c.fill()
 }
 ;['#ff6961','#ffab36','#ffea45','#58cf76','#31bcff','#5c73e2','#b373df'].forEach((color,i)=>{
  c.globalAlpha=.64;c.lineWidth=8;c.strokeStyle=color;c.beginPath()
  c.arc(944,450,408-7*i,Math.PI,Math.PI*2);c.stroke()
 })
 const bg=new T.CanvasTexture(sky);bg.colorSpace=T.SRGBColorSpace;scene.background=bg
 const half=Math.max(1.65,s.n*.49+.25)
 const lane=i=>(i-(s.n-1)/2)*.94
 function mesh(parent,geo,mat,x=0,y=0,z=0){
  const o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o
 }
 const soil=new T.TextureLoader().load(dirt)
 soil.wrapS=soil.wrapT=T.RepeatWrapping;soil.colorSpace=T.SRGBColorSpace
 function strip(a,b,y,h,mat){
  const v=[],uv=[],idx=[]
  for(let i=0;i<=260;i++){
   const d=i*.5-12,x=bend(d),j=i*2
   v.push(x+a,y,-d,x+b,h,-d);uv.push(a/3,i/6,b/3,i/6)
   if(i)idx.push(j-2,j-1,j,j,j-1,j+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals()
  mesh(scene,geo,mat)
 }
 const mud=new T.MeshStandardMaterial({map:soil,color:0x92684b,side:T.DoubleSide})
 const bank=new T.MeshStandardMaterial({map:soil,color:0xbd996d,side:T.DoubleSide})
 strip(-half,half,-.22,-.22,new T.MeshBasicMaterial({map:soil,color:0x7abeb1}))
 const water=new T.MeshPhongMaterial({color:0x41cdd3,transparent:true,opacity:.53,shininess:45,specular:0xffffff,depthWrite:false})
 strip(-half,half,0,0,water)
 const batches=new Map()
 const box=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(1,0),blade=new T.ConeGeometry(1,1,4)
 function item(geo,color,x,y,d,w,h,l,tilt=0){
  const o=new T.Object3D()
  o.position.set(x,y,-d);o.scale.set(w,h,l);o.rotation.z=tilt;o.updateMatrix()
  if(!batches.has(geo))batches.set(geo,[])
  batches.get(geo).push([o.matrix,new T.Color(color)])
 }
 for(const side of [-1,1]){
  const e=side*half
  strip(e-side*.02,e+side*.38,-.18,.23,mud)
  strip(e+side*.38,e+side*32,.23,.24,bank)
  for(let i=0;i<(mobile?420:790);i++){
   const d=rand()*107-7,x=bend(d)+e+side*(.4+rand()**2*3)
   const size=.05+rand()**3*.21
   item(ball,rand()>.5?0x866d58:0x504a43,x,.21,d,size,size*.6,size*.9)
   for(let j=-1;j<=1;j++)item(blade,rand()>.5?0x618c2b:0x9dbc3e,x+j*.05,.29,d,.042,.15+rand()*.3,.045,j*.48)
   if(i%6===0)item(ball,i%4?0xffbd23:0xfff8dc,x,.46,d,.065,.06,.065)
  }
  for(let i=0;i<32;i++){
   const d=i*3.5,x=bend(d)+e+side*(3+rand()*5)
   if(i%3){
    const h=1.5+rand()*2
    item(box,0x654732,x,h/2,d,.22,h,.22)
    for(let j=0;j<6;j++)item(ball,[0x437632,0x629735,0x265f45][j%3],x+rand()*2-1,h+rand(),d+rand(),1.2,1.3,1.2)
   }else{
    item(box,i%2?0xffbf77:0x87cec8,x,1.4,d,3.2,2.5,3)
    item(box,0xb45231,x,2.7,d,3.5,.24,3.3)
    for(const sign of [-1,1]){
     item(box,0x923927,x+sign*.89,3.09,d,1.98,.11,3.4,-sign*.42)
     item(box,0x25566b,x-side*1.61,1.48,d+sign*.8,.06,.86,.62)
     item(box,0xffe6bf,x-side*1.65,1.48,d+sign*.8,.08,.86,.05)
    }
    item(box,0xd57843,x,2.96,d,2.1,.5,2.99)
    for(const k of [-1,1])item(box,0x325264,x+k,.99,d-1.51,.62,1.1,.05)
   }
  }
  for(let d=0;d<=75;d+=5){
   const x=bend(d)+side*(half+.08)
   item(box,0xfff4dc,x,.48,d,.05,1.2,.05)
   item(box,d===75?0xf53c26:0xffac1c,x+side*.21,.95,d,.42,.26,.04)
  }
 }
 for(let i=0;i<(mobile?850:1800);i++){
  const d=rand()*105-5
  item(ball,rand()<.5?0x849186:0xcdb794,bend(d)+(rand()*2-1)*half,-.19,d,.04+rand()*.1,.06,.09)
 }
 for(let i=0;i<24;i++)for(let j=0;j<2;j++)
  item(box,(i+j)%2?0xffffff:0x193047,bend(75)+half*((i+.5)/12-1),.012,75+j*.15,half/12,.014,.15)
 for(const [geo,items] of batches){
  const inst=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),items.length)
  items.forEach(([m,color],i)=>{inst.setMatrixAt(i,m);inst.setColorAt(i,color)})
  scene.add(inst)
 }
 function paper(i){
  const boat=new T.Group();scene.add(boat)
  const A=[0,.44,-.8],B=[0,.44,.8],P=[0,.61,0],O=[0,0,0]
  function fold(color,...pts){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));geo.computeVertexNormals()
   mesh(boat,geo,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.95}))
  }
  for(const side of [-1,1]){
   const L=[side*.21,0,-.35],R=[side*.21,0,.35],M=[side*.32,.205,0]
   fold(paint[i],A,L,M,M,L,R,M,R,B)
   const front=[0,.11,-.44],rear=[0,.11,.44],mid=[side*.18,.1,0]
   fold(0xfff6de,front,mid,P,rear,P,mid)
   fold(0xe9c89b,A,M,front,B,rear,M,front,M,mid,rear,mid,M)
   fold(0xffe8bb,L,O,A,R,B,O)
   fold(paint[i],[0,.615,0],[side*.041,.505,0],[0,.504,side*.1])
   fold(0xfff8e7,A,M,[side*.313,.179,0],B,M,[side*.313,.179,0])
  }
  const shade=mesh(boat,new T.CircleGeometry(1,28),new T.MeshBasicMaterial({color:0x123944,transparent:true,opacity:.36}),.035,.008,.02)
  shade.scale.set(.32,.63,1);shade.rotation.x=-Math.PI/2
  const wake=new T.Group();boat.add(wake)
  for(const side of [-1,1])for(let j=0;j<3;j++){
   const foam=mesh(wake,new T.SphereGeometry(1,8,5),new T.MeshBasicMaterial({color:0xeaffff,transparent:true,opacity:.65-j*.16}),side*(.34+j*.08),.01,.5+j*.21)
   foam.scale.set(.017,.012,.48);foam.rotation.y=.29*side
  }
  return {boat,wake}
 }
 const boats=s.players.map((_,i)=>paper(i))
 const rainGeo=new T.BufferGeometry(),lines=new Float32Array(340*6)
 rainGeo.setAttribute('position',new T.BufferAttribute(lines,3))
 const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.52}))
 rain.frustumCulled=false;scene.add(rain)
 const rings=new T.InstancedMesh(new T.RingGeometry(.94,1,24),new T.MeshBasicMaterial({color:0xf4ffff,transparent:true,opacity:.68,side:T.DoubleSide}),100)
 rings.frustumCulled=false;scene.add(rings)
 const drop=new T.Object3D();drop.rotation.x=-Math.PI/2
 let follow=0,previous=0
 function frame(rows,time){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  if(gl.domElement.width!==Math.floor(w*gl.getPixelRatio())||gl.domElement.height!==Math.floor(h*gl.getPixelRatio()))gl.setSize(w,h,false)
  const me=rows.find(p=>p.i===s.seat)||rows[0]
  follow=previous?T.MathUtils.damp(follow,me.d,8,Math.min(.05,time-previous)):me.d;previous=time
  const x=lane(me.i),back=Math.max(3.15,half*1.3/(w/h))
  cam.aspect=w/h;cam.updateProjectionMatrix()
  cam.position.set(bend(follow)+x*.84+(x>0?-1.05:1.05),1.62+back*.1,back-follow)
  cam.lookAt(bend(follow+4)+x*.75,.04,-follow-4)
  boats.forEach(({boat})=>boat.visible=false)
  for(const p of rows){
   const {boat,wake}=boats[p.i]
   boat.visible=true;boat.position.set(bend(p.d)+lane(p.i),.018+.012*Math.sin(time*3+p.i),-p.d)
   boat.rotation.set(.018*Math.cos(time*4+p.i),-Math.atan(bend(p.d+.5)-bend(p.d-.5))+.05*Math.sin(time*2+p.i),.04*Math.cos(time*3+p.i))
   wake.visible=p.v>.05;wake.scale.z=.3+p.v*.15
  }
  for(let i=0;i<340;i++){
   const d=follow-4+((i*7.153-follow)%30+30)%30
   const y=7-((time*4+i*1.297)%7),rx=bend(d)+(i*4.77)%14-7+y*.13
   lines.set([rx,y,-d,rx+.018,y+.14,-d],6*i)
   if(i<100){
    const rd=follow-3+((i*3.73-follow)%24+24)%24
    drop.position.set(bend(rd)+((i*.618)%1*2-1)*half,.009,-rd)
    const r=(time*1.28+i*.352)%1
    drop.scale.setScalar(.23*r);drop.updateMatrix();rings.setMatrixAt(i,drop.matrix)
   }
  }
  rings.instanceMatrix.needsUpdate=true;rainGeo.attributes.position.needsUpdate=true
  gl.render(scene,cam)
 }
 return {frame,dispose(){
  scene.traverse((o:any)=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()})
  bg.dispose();soil.dispose();gl.dispose()
 }}
}

export function Boats({s,send}){
 const paint=s.players.map((p,i)=>paints[p.asset]?parseInt(paints[p.asset].slice(1),16):defaults[i])
 const cycle=s.game==="cycle"
 const canvas=useRef(null),current=useRef({s,send}),pending=useRef<number[]>([])
 current.current={s,send}
 const [hud,setHud]=useState<any>(null)
 const practice=useRef(null)
 if(s.local&&!practice.current)practice.current={...s,players:s.players.map(p=>({...p,strokes:p.strokes?.slice()}))}
 useEffect(()=>s.local?checkpoint('practice:'+s.game,()=>practice.current):undefined,[s.local,s.start])
 const clock=useRef(s.offset||0)
 const now=()=>Date.now()+clock.current
 function tap(e){
  if(e.button!==0)return
  const t=now()
  if(t<s.start||t>=s.end||s.turn<0||hud?.done)return
  if(s.local){pushBoat(practice.current.players[s.seat],t);return}
  const q=pending.current
  if(t-(q.at(-1)??s.players[s.seat].last??s.start-200)>=120)q.push(t)
 }
 useEffect(()=>{
  const view=cycle?cycleTrack(canvas.current,s,paint):river(canvas.current,s,paint)
  const sound=observer(s.game)
  const smooth=raceMotion()
  let id,last=0,flying=false,previous=performance.now()
  function loop(){
   const {s}=current.current,t=now()
   const frameTime=performance.now()
   const rows=projectedRace(practice.current||s,pending.current,t)
   const visual=smooth(rows,(frameTime-previous)/1000)
   previous=frameTime
   view.frame(visual,frameTime/1000)
   if(t-last>65){
    const me=rows.find(p=>p.i===s.seat)
    const done=s.local?!!rows[0].finish||t>=s.end:s.turn<0
    if(s.local)sound({rank:rows.indexOf(me),d:me.d,win:done&&rows[0]===me})
    setHud({rows,me:done?me:visual[rows.indexOf(me)],done,rank:rows.indexOf(me)+1,left:Math.ceil((s.start-t)/1000),seconds:Math.max(0,Math.ceil((s.end-Math.max(s.start,t))/1000))})
    last=t
   }
   id=requestAnimationFrame(loop)
  }
  loop()
  const timer=s.local?null:setInterval(async()=>{
   const {s,send}=current.current
   if(flying||s.turn<0)return
   pending.current=pending.current.filter(t=>t>s.players[s.seat].last&&t>=now()-2000)
   if(!pending.current.length)return
   flying=true
   try{await send('shoot',{serial:s.start,x:pending.current.slice(0,16)})}
   finally{flying=false}
  },s.code==='world'?165:240)
  return ()=>{stopReaction();clearInterval(timer);cancelAnimationFrame(id);view.dispose()}
 },[])
 return <article className="boats">
  <canvas ref={canvas} onPointerDown={tap} aria-label={cycle?"Tap to pedal":"Tap to propel your paper boat"}/>
  {hud&&<>
   <div className="raceInfo"><b style={{background:'#'+paint[s.seat].toString(16).padStart(6,'0')}}/> You · {hud.rank}/{hud.rows.length}　{Math.floor(hud.me.d)} / {distance} m　{hud.seconds}s
    <div><i style={{width:hud.me.d/distance*100+'%'}}/></div>
   </div>
   {!hud.done&&<div className="stroke">{hud.left>0? 'Ready · '+hud.left :hud.me.finish?'Finish!':hud.seconds===0?'Checking results…':hud.me.v<.1?'Tap repeatedly to race':hud.me.v.toFixed(1)+' m/s　·　Keep tapping'}</div>}
   {hud.done&&<section><small>{cycle?'KAINCHI RACE':'MONSOON RACE'}</small><h2>{hud.rows[0].finish?hud.rows[0].name+' wins!':'Time up'}</h2>
    {hud.rows.map((p,i)=><div key={p.i}>{i+1}. {p.i===s.seat?p.name==='You'?'You':p.name+' (you)':p.name} · {p.finish?((p.finish-s.start)/1000).toFixed(2)+' s':p.d.toFixed(1)+' m'}</div>)}
    {s.seat===s.players.findIndex(p=>!p.left)?<button className="go" onClick={()=>send('again')}>Race again</button>:<p>Waiting for host</p>}
   </section>}
  </>}
 </article>
}
