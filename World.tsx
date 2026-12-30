import {checkpoint,restored} from './reload.js'
import {Icon,RoomControls} from './RoomControls'
import {television,seatPose,tappedTV} from './television.js'
import {ropeShow} from './ropeShow.js'
import {chowkTyre} from './chowkTyre.js'
import {nearbyVoice} from './nearbyVoice.js'
import {soundtrack} from './reactions.js'
import {movement,runHold} from './worldMovement.js'
import {pixelRatio} from './renderBudget'
import {nearby} from './worldAudio.js'
import {listener,stopReaction} from './reactions.js'
import {neighbourhood} from './neighbourhood'
import {magician,stage} from './magic'
import {evening} from './melaEvening'
import {ambience} from './melaAudio'
import React,{useEffect,useRef,useState} from 'react'
import * as T from 'three'
import {buildTown,places,floorAt,canStep} from './mohalla'
import './world.css'
import {buildFoodMarket} from './foodModels'
import {counterAt,order,advanceFood,foodPacket} from './streetFood'
import {FoodPanel} from './FoodPanel'
import {fairRiders} from './fairRiders'
import {inFair} from './rides'
import RidePanel from './RidePanel'
import {touchDelta} from './viewport.js'
import WorldMatch from './WorldMatch'
import ArenaPanel from './ArenaPanel'
import {liveScene} from './liveScene'
import {directions} from './directions'
import {software} from './software'
import {savedLook,saveLook,portraits,characterOrder} from './gear'
import {avatar,residents,looks,nameplates} from './residents'
import {connectWorld} from './worldNet'

function explore(canvas,stick,report,paused,profile,update,run,jump,orbit,audio,voice,display,quiet,openChannels){
 const context=canvas.getContext('webgl2',{antialias:true})
 const gl=context?new T.WebGLRenderer({canvas,context,antialias:true}):software(canvas)
 if(context){
 gl.setPixelRatio(pixelRatio(1.5))
 gl.shadowMap.enabled=true
 gl.shadowMap.type=T.PCFShadowMap
 }
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.12,240)
 scene.background=new T.Color(0xffe2b4)
 scene.fog=new T.FogExp2(0xffdeb1,.0095)
 const sun=new T.DirectionalLight(0xffe2aa,2.1)
 sun.position.set(-42,68,-26);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-76,right:76,top:76,bottom:-76,far:190})
 const shadowSize=matchMedia("(pointer:coarse)").matches?1024:2048
 sun.shadow.mapSize.set(shadowSize,shadowSize);sun.shadow.normalBias=.055
 const {town,signs,walls,animate,anchors}=buildTown(!!context)
 const riders=fairRiders(anchors)
 const sky=new T.HemisphereLight(0xfff6e1,0xffdbc0,1.64)
 scene.add(town,sun,sky)
 const festival=evening(scene,sun,sky,!!context)
 let fairPeers=0
 const tv=television(scene,display)
 const show=ropeShow(scene,walls,audio.dholak)
 const streetLife=neighbourhood(scene)
 const right=new T.Vector3()
 const perform=magician(scene,audio.speak)
 signs.push(['TV wala ghar',25,3.38,12.1,3.42])
 signs.push(['Jaadu Show',stage[0],3.52,stage[1],4])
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
 const {player,pose}=avatar(profile.look);scene.add(player)
 const market=buildFoodMarket(scene)
 const tags=nameplates(scene)
 const crowd=residents(scene,market,tags.mark)
 let meal=null
 const games=liveScene(scene,tags.mark)
 let height=0,velocity=0
 let yaw=0,pitch=.24,step=0,last=performance.now(),next=0,drag=null
 const keys=new Set<string>()
 const pos=player.position,target=new T.Vector3(),dir=new T.Vector3(),ray=new T.Ray(),hit=new T.Vector3()
 const blockers=[...walls,{x:34,z:-35,w:20,d:18,h:4}].map(b=>new T.Box3(
  new T.Vector3(b.x-b.w/2-.18,0,b.z-b.d/2-.18),new T.Vector3(b.x+b.w/2+.18,b.h+.2,b.z+b.d/2+.18)))
 const guide=directions(scene,walls)
 pos.set(Math.random()*5-2.5,.08,8+Math.random()*2)
 const tyre=chowkTyre(scene,player,(x,z)=>canStep(walls,x,z,floorAt(pos.x,pos.z)))
 const saved=restored('world')
 const previous=saved?.session
 if(previous){
  const {x,z,a}=previous.position
  pos.set(x,floorAt(x,z),z);player.rotation.y=a
  yaw=saved.yaw;pitch=saved.pitch
  tv.restore(pos,saved.tv)
 }
 const net=connectWorld(profile,state=>{
  if(state.retry){update(state);return}
  if(state.arena?.seat>=0){
   games.sync(null)
   update(state)
   return
  }
  const wasSeated=riders.seated
  riders.sync(state)
  const occupied=new Set(state.fair?.seats.map(p=>p.id))
  fairPeers=state.peers.filter(inFair).length
  crowd.sync(state.peers.filter(p=>!occupied.has(p.id)))
  games.sync(state.arena)
  if(!wasSeated&&riders.seated){guide.select(-1);reset();height=velocity=0}
  update(state)
 },voice,previous)
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  camera.aspect=w/h;camera.updateProjectionMatrix();gl.setSize(w,h,false)
 }
 resize()
 const down=e=>{
  if(paused.current||tv.seated)return
  if(!tv.seated&&e.code==='KeyE'&&!e.repeat&&!meal&&!riders.seated&&!orbit.current){tyre.toggle();next=0}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)jump.current=true}
  keys.add(e.code)
 }
 const up=e=>keys.delete(e.code)
 const travel=movement()
 const reset=()=>{keys.clear();stick.current=[0,0];drag=null;run.reset();jump.current=false;travel(0,0,yaw,false,false,false,false,true)}
 document.addEventListener('visibilitychange',reset)
 const stopSaving=checkpoint('world',()=>({profile,yaw,pitch,session:net.snapshot(),tv:tv.snapshot()}))
 const observer=new ResizeObserver(()=>{
  if(canvas.clientWidth&&canvas.clientHeight)resize()
 })
 observer.observe(canvas)
 window.addEventListener('resize',reset);window.addEventListener('keydown',down)
 window.addEventListener('keyup',up);window.addEventListener('blur',reset)
 let tap=null
 canvas.onpointerdown=e=>{
  if(drag||paused.current)return
  canvas.setPointerCapture(e.pointerId);drag=e
  tap=tv.status(pos)?e:null
 }
 canvas.onpointerup=e=>{
  if(!tap||tap.pointerId!==e.pointerId||paused.current||!tv.status(pos))return
  if(Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)>9)return
  const b=canvas.getBoundingClientRect()
  const [dx,dy]=touchDelta(canvas,e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2)
  if(tappedTV(camera,dx,dy,canvas.clientWidth,canvas.clientHeight))openChannels()
 }
 canvas.onpointermove=e=>{
  if(drag?.pointerId!==e.pointerId)return
  if(tap){
   if(Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)<=9)return
   tap=null
  }
  if(tv.seated)return
  const [dx,dy]=touchDelta(canvas,e.clientX-drag.clientX,e.clientY-drag.clientY)
  yaw-=dx*.007
  pitch=T.MathUtils.clamp(pitch+dy*.005,.12,1.25);drag=e
 }
 canvas.onlostpointercapture=()=>{tap=drag=null}
 const key=(a,b)=>Number(keys.has(a)||keys.has(b))
 let suspended=false
 const renderTown=now=>{
  const dt=Math.min(.075,(now-last)/1000);last=now
  if(paused.current){
   tv.pause()
   audio.street(null)
   if(!suspended){perform(now,pos,false);reset();suspended=true}
   return
  }
  suspended=false
  const sx=stick.current[0]+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')
  const sz=stick.current[1]+key('KeyS','ArrowDown')-key('KeyW','ArrowUp')
  meal=advanceFood(meal,now)
  const serving=meal&&meal.phase!=='hold'
  const blocked=tv.seated||serving||riders.seated||orbit.current
  if(blocked||meal)tyre.drop()
  const oldX=pos.x,oldZ=pos.z
  const takeoff=!blocked&&jump.current&&height===0
  const {speed,angle:desired}=travel(sx,sz,yaw,run.active,keys.has('ShiftLeft')||keys.has('ShiftRight'),height>0,takeoff,blocked)
  const a=tyre.turn(desired,dt)
  if(speed>.2){
   const x=pos.x+Math.sin(a)*dt*speed,z=pos.z+Math.cos(a)*dt*speed
   if(canStep(walls,x,pos.z,floorAt(pos.x,pos.z)))pos.x=x
   if(canStep(walls,pos.x,z,floorAt(pos.x,pos.z)))pos.z=z

   player.rotation.y=a+Math.PI;step+=dt*(speed>4.3?15:11)
  }
  if(takeoff)velocity=6.15
  jump.current=false
  velocity-=15*dt;height=Math.max(0,height+velocity*dt)
  if(!height)velocity=0
  pos.y=floorAt(pos.x,pos.z)+height
  audio.walkUntil=speed>.2?performance.now()+450:0
  pose(step,speed)
  tyre.draw(Math.hypot(pos.x-oldX,pos.z-oldZ))
  const food=foodPacket(meal,now)
  market.begin(now)
  crowd.draw(dt,pos)
  player.children.at(-1).visible=!food
  market.draw('local',player,food)
  net.move(pos.x,pos.z,player.rotation.y,height,food)
  const room=tv.status(pos)
  const magic=perform(now,pos,!riders.seated&&!orbit.current&&!meal&&!document.hidden)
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
  if(magic){
   // Leave movement and camera rotation available while watching.
   if(pos.z>stage[1]&&Math.abs(Math.sin(yaw))<.6&&Math.cos(yaw)>0){
    camera.position.lerp(target,.75)
    camera.position.x+=1.42
    camera.lookAt(target.x,target.y-.49,target.z-3)
   }
   markers.forEach(m=>m.visible=false)
  }
  const current=games.draw(now,dt)
  if(current&&orbit.current){
   const angle=yaw+({fight:1.25,gilli:.54,kancha:.58,boat:.6}[current.game]||0)
   const elev=Math.max(({boat:.78,cycle:.66,gilli:.46,kancha:.5}[current.game]||.22),pitch)
   dir.set(Math.sin(angle)*Math.cos(elev),Math.sin(elev),Math.cos(angle)*Math.cos(elev))
   camera.position.copy(current.focus).addScaledVector(dir,current.radius*(camera.aspect<1&&current.game!=="fight"?1.18:1))
   camera.lookAt(current.focus)
   player.visible=false
   markers.forEach(m=>m.visible=false)
  }
  if(serving){
   const side=meal.phase==='eat'?-1:1
   target.set(pos.x,pos.y+1.32,pos.z)
   camera.position.set(pos.x+side*(meal.phase==='eat'?1.53:2.15),pos.y+1.72,pos.z+(meal.phase==='eat'?1.32:1.5))
   camera.lookAt(target);player.visible=true
   markers.forEach(m=>m.visible=false)
  }
  if(room){
   markers.forEach(m=>m.visible=false)
   if(tv.seated){player.visible=true;seatPose(player,tv.seat)}
   else{
    // Step the eye back at the knobs so the whole set stays in view.
    const tuning=room.zone==='tune'&&dir.z>.4
    camera.position.set(pos.x,1.46,tuning?Math.max(6.93,pos.z):pos.z)
    if(tuning)camera.lookAt(24.87,1.32,5.49)
    else camera.lookAt(pos.x-dir.x,1.46-dir.y,pos.z-dir.z)
    player.visible=false
   }
  }
  tv.draw(now,pos,camera,quiet.current)
  if(now>=next){next=now+100;report({room,tyreAction:tyre.status(),tx:tyre.position.x,tz:tyre.position.z,magic,x:pos.x,z:pos.z,yaw,food,nav:guide.update(pos.x,pos.z,now)})}
  const time=riders.clock(now);animate(time);show(time,pos);const sounds=streetLife(time,pos);audio.volume(festival.draw(time,pos,magic,fairPeers+Number(inFair(pos)))*(magic ? .17 : 1))
  if(riders.seated){
   player.visible=false
   markers.forEach(m=>m.visible=false)
   riders.view(camera,dir)
  }
  audio.street(sounds,pos,right.set(1,0,0).applyQuaternion(camera.quaternion))
  if(!tv.seated)tags.mark(player,profile.name,player)
  riders.names(tags.mark)
  tags.draw(camera)
  gl.render(scene,camera)
  if(tv.seated){pos.y=.08;player.rotation.set(0,0,0)}
 }
 gl.setAnimationLoop(renderTown)
 let inMatch=false
 return {exit(){stopSaving();net.close()},tvAction(cmd,i,file){
   if(['sit','stand','bed','lie'].includes(cmd)){reset();height=velocity=0;tyre.drop();guide.select(-1);yaw=0;pitch=.12}
   tv.action(pos,cmd,i,file);next=0
  },toggleTyre(){tyre.toggle();next=0},act:net.act,navigate:guide.select,
  match(active){
   if(inMatch===active)return
   inMatch=active
   last=performance.now()
   if(active){
    tyre.drop()
    tv.pause()
    gl.setAnimationLoop(null)
    audio.street(null);perform(last,pos,false);reset();suspended=true
    // Release the hidden framebuffer while keeping meshes for the return trip.
    gl.setSize(1,1,false)
   }else{
    resize();gl.setAnimationLoop(renderTown)
   }
  },
  order(item){
   if(meal||riders.seated)return
   meal=order(item,pos.x,pos.z,performance.now())
   if(meal){reset();height=velocity=0;player.rotation.y=0;guide.select(-1);next=0}
  },
  eat(){if(meal?.phase==='hold'){meal=advanceFood(meal,performance.now(),true);reset();player.rotation.y=Math.PI;height=velocity=0;next=0}},
  dispose(){
  stopSaving();tv.dispose();audio.street(null);festival.dispose();net.close();crowd.dispose();gl.setAnimationLoop(null)
  document.removeEventListener('visibilitychange',reset)
  observer.disconnect();window.removeEventListener('resize',reset);window.removeEventListener('keydown',down)
  window.removeEventListener('keyup',up);window.removeEventListener('blur',reset)
  scene.traverse((m:any)=>{m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose();if(m.isInstancedMesh)m.dispose()})
  sun.shadow.dispose();gl.dispose()
 }}
}
export default function World(){
 const [profile,enter]=useState(()=>restored("world")?.profile||null)
 const [name,N]=useState(localStorage.nickname?.slice(0,18)||'')
 const [look,pick]=useState(savedLook)
 const sound=useRef(null)
 if(profile&&!sound.current)sound.current=ambience()
 useEffect(()=>()=>sound.current?.close(),[])
 if(profile)return <Town profile={profile} audio={sound.current}/>
 return <div className="world arrival"><a href="/">Exit</a><form className="atlas" onSubmit={e=>{
  e.preventDefault();if(name.trim()){localStorage.nickname=name.trim();saveLook(look);sound.current=ambience();enter({name:name.trim(),look})}
 }}>
 <small>OPEN WORLD　/　APNA MOHALLA</small><h2>Choose your character</h2>
 <input aria-label="Player name" placeholder="Your nickname" value={name} maxLength={18} onChange={e=>N(e.target.value)}/>
 <div className="portraits">{characterOrder.map(i=>{const [title]=looks[i];return <button type="button" key={title} aria-pressed={look===i} onClick={()=>pick(i)}>
 <svg viewBox="0 0 80 90"><image href={portraits[i]} width="80" height="90"/></svg>{title}</button>})}</div>
 <button className="enter" disabled={!name.trim()}>Enter world →</button>
 <p>Your nickname and avatar will be visible to other players.</p>
 </form></div>
}
function Town({profile,audio}){
 const [muted,setMuted]=useState(audio.muted)
 const display=useRef(null),quiet=useRef(muted)
 quiet.current=muted
 const [mic,setMic]=useState({text:'Mic off',on:false})
 const [voice]=useState(()=>nearbyVoice(setMic))
 const [state,update]=useState<any>({peers:[]})
 const orbit=useRef(false)
 const [watch,setWatch]=useState(false)
 function focus(v){orbit.current=v;setWatch(v)}
 useEffect(()=>{if(!state.arena)focus(false)},[state.arena?.game])
 const jump=useRef(false)
 const [fast,change]=useState(false)
 const [run]=useState(()=>runHold(change))
 const releaseRun=e=>run.release(e.pointerId)
 const view=useRef(null),world=useRef(null),stick=useRef([0,0]),paused=useRef(false)
 const [channels,setChannels]=useState(false)
 const [open,show]=useState(false),[failed,fail]=useState(false)
 const [{x,z,yaw,nav,food,magic,room,tyreAction,tx,tz},report]=useState<any>({x:0,z:9,yaw:0,nav:null})
 function toggle(v){if(v){audio.speak(null);voice.stop()}paused.current=v;show(v)}
 useEffect(()=>{
  try{world.current=explore(view.current,stick,report,paused,profile,update,run,jump,orbit,audio,voice,display.current,quiet,()=>setChannels(true))}catch(e){console.error(e);fail(true)}
  const shortcut=e=>{if(view.current?.parentElement?.hidden)return;if(e.code==='Escape'){toggle(false);setChannels(false)}if(e.code==='KeyM'&&!e.repeat){setChannels(false);toggle(!paused.current)}}
  window.addEventListener('keydown',shortcut)
  return ()=>{window.removeEventListener('keydown',shortcut);world.current?.dispose()}
 },[])
 const joined=state.arena?.seat>=0?state.arena:null
 const hear=useRef(listener()).current
 const zone=useRef(null)
 useEffect(()=>{
  if(state.retry||state.arenaError)return
  const local=nearby(state,{x,z,food},watch,magic)
  if(zone.current!==local?.zone||muted)stopReaction()
  zone.current=local?.zone
  if(local&&!muted)hear(local.line,local.now)
 },[state,x,z,food,watch,magic,muted])
 useEffect(()=>stopReaction,[])
 useEffect(()=>{
  paused.current=!!joined||open||channels
  world.current?.match(!!joined)
  if(joined){audio.volume(0);focus(false)}
 },[!!joined,open,channels])
 const riding=state.fair?.seats.some(p=>p.id===state.id)
 const fair=state.fair&&(riding||inFair({x,z}))
 const score=joined?joined.game:room||magic?null:fair?'fair':'town'
 useEffect(()=>score&&score!=='fight'?soundtrack(()=>score==='town'&&performance.now()<audio.walkUntil?'walk':score):undefined,[score])
 const area=places.slice(0,9).find(p=>Math.abs(x-p[2])<14&&Math.abs(z-p[3])<14)
 function move(e){
  const el=e.currentTarget
  if(!el.hasPointerCapture(e.pointerId))return
  const r=el.getBoundingClientRect()
  const [dx,dy]=touchDelta(el,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
  const n=Math.max(32,Math.hypot(dx,dy))
  stick.current=[dx/n,dy/n];el.firstChild.style.transform='translate('+dx/n*32+'px,'+dy/n*32+'px)'
 }
 const chart=<svg viewBox="-51 -51 102 102" className="streetMap">{places.slice(0,9).map(([name,,cx,cz],i)=><rect key={name} x={cx-14} y={cz-14} width="28" height="28" rx="4" fill={['#eab768','#ff8657','#d29562','#ffdbaa','#ddb97a','#cf8972','#92ad62','#55adb7','#76a676'][i]}/>)}
 <g fill="none" stroke="#fff3d7" strokeWidth=".6" strokeDasharray="2 2"><path d="M-17 -51V51M17 -51V51M-51 -17H51M-51 17H51"/></g>
 <g fill="#183b43" opacity=".46">
 <circle cx={stage[0]} cy={stage[1]} r="2.8" fill="#fff"/>
 <circle r="4"/><circle cx="-34" cy="-34" r="7"/>
 <rect x="24" y="-44" width="20" height="18"/><rect x="32" y="-26" width="4" height="8"/>
 <rect x="-45" y="-12" width="22" height="5"/><rect x="22" y="-12" width="7" height="24"/><rect x="39" y="-12" width="7" height="24"/>
 <circle cy="34" r="10" stroke="#183b43" fill="none" strokeWidth="4"/>
 <circle cx="-6" cy="-41" r="5"/><circle cx="7" cy="-39" r="4"/>
 </g>
 <path d="M34 20V48" stroke="#18678e" strokeWidth="8"/><path d="M29 34H39" stroke="#ffe2ae" strokeWidth="3"/>
 {nav?.path.length>0&&<>
 {[['#092e3b',4],['#00ffcf',2.2]].map(([color,width])=><polyline key={color} points={nav.path.map(p=>p.join(',')).join(' ')} fill="none" stroke={color} strokeWidth={width} strokeLinejoin="round"/>)}
 <circle cx={nav.path.at(-1)[0]} cy={nav.path.at(-1)[1]} r="3.4" fill="#ffbf32" stroke="#102e39" strokeWidth="1.3"/></>}
 {state.peers.map(p=><circle key={p.id} cx={p.x} cy={p.z} r="2.7" stroke="#143d44" fill="#fff"/>)}
 {tx!=null&&tyreAction!=='Drop'&&<circle cx={tx} cy={tz} r="3" fill="#ffc047" stroke="#242128" strokeWidth="2"/>}
 <path transform={'translate('+x+' '+z+') rotate('+(-yaw*180/Math.PI)+')'} d="M0-8L6 6 0 3-6 6Z" fill="#122b37" stroke="white" strokeWidth="2"/></svg>
 return <>
 {joined&&<WorldMatch key={joined.game+joined.start} a={joined} retry={state.retry||state.arenaError} act={cmd=>world.current?.act(cmd)}/>}
 <div data-tv-room={room?true:undefined} hidden={!!joined} style={joined?{display:'none'}:undefined} className={room?.seated||watch||riding||(food&&food.phase!=='hold')?"world orbit":"world"}>
 <canvas ref={view} aria-label="Apna Mohalla 3D world"/>
 <canvas ref={display} width="400" height="300" className="tvDisplay" hidden aria-label="TV programme"/>

 <div className="district"><small>APNA MOHALLA</small><strong>{room?'TV wala ghar':magic?'Jaadu Show':area?.[0]||'Colony Road'}</strong><div className="onlineCount">{state.retry?'Reconnecting…':state.world?'World '+state.world+' · '+state.count+'/4 online':'Joining…'}</div></div>
 <a href="/" aria-label="Exit" onClick={()=>world.current?.exit()}>{room?<Icon id="exit"/>:"Exit"}</a>
 <div className="worldSound">
  {!failed&&!open&&!riding&&<button className="nearMic" aria-pressed={mic.on} aria-label={`Nearby voice chat within 6 metres, ${muted?'unmute speaker first':mic.text}`} disabled={muted||!state.id||state.retry} onClick={()=>voice.toggle()}>
   <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <rect x="9" y="2" width="6" height="13" rx="3"/>
    <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/>
    {!mic.on&&<path d="M2 2l20 20"/>}
   </svg>
  </button>}
 <button className="melaAudio" aria-label="Mute world sounds" aria-pressed={muted} onClick={()=>{voice.stop();setMuted(audio.toggle())}}>{room?<Icon id={muted?'mute':'sound'}/>:muted?'🔇':'🔊'}</button>
 </div>
 {failed?<div className="atlas">3D view unavailable. Enable WebGL 2 and reload.</div>:<>
 {!room?.seated&&!riding&&<button className="atlasBtn" aria-label="Map" onClick={()=>toggle(true)}>{room?<Icon id="map"/>:<>{chart}Map</>}</button>}
 {nav&&<div className="waypoint" role="status">
 {nav.metres&&<b style={{transform:'rotate('+(nav.bearing+yaw)+'rad)'}}>↑</b>}
 <div>{nav.name}<div>{nav.arrived?'You have arrived':nav.metres?nav.metres+' m · Follow the trail':'Move to an open path'}</div></div>
 <button aria-label="Clear route" onClick={()=>world.current.navigate(-1)}>×</button></div>}
 <button className="stick" aria-label="Drag to walk" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);move(e)}} onPointerMove={move}
 onLostPointerCapture={e=>{stick.current=[0,0];e.currentTarget.firstChild.style.transform='none'}}><i/></button>
 <div className="actions" onContextMenu={e=>e.preventDefault()}>
  <button aria-label="Hold to run" aria-pressed={fast}
   onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);run.press(e.pointerId)}}
   onPointerUp={releaseRun} onPointerCancel={releaseRun} onLostPointerCapture={releaseRun}
   onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();run.press('enter')}}}
   onKeyUp={e=>{if(e.key==='Enter')run.release('enter')}} onBlur={()=>run.release('enter')}>{room?<Icon id="run"/>:fast?'Running':'Run'}</button>
  <button aria-label="Jump" onPointerDown={e=>{if(e.button===0){e.preventDefault();jump.current=true}}}
   onClick={e=>{if(e.detail===0)jump.current=true}}>{room?<Icon id="jump"/>:"Jump"}</button>
 </div>
 {(food||(fair&&!riding))&&<FoodPanel stall={counterAt(x,z)} meal={food} order={item=>world.current.order(item)} eat={()=>world.current.eat()}/>}
 {room?<RoomControls room={room} act={world.current.tvAction} channels={channels} setChannels={setChannels}/>:tyreAction&&!fair&&!food&&!watch&&!state.arena&&!magic?<button className="tyreAction" onClick={()=>world.current.toggleTyre()}>{tyreAction} tyre</button>:magic?<div className="hint">Jaadu Show · {muted?"Sound off":"Live"}</div>:food?null:fair?<RidePanel state={state} act={cmd=>world.current?.act(cmd)}/>:state.arena?<ArenaPanel x={x} z={z} key={state.arena.game} match={state.arena} watch={watch} setWatch={focus} act={cmd=>world.current?.act(cmd)}/>:<div className="hint">{state.arenaError?'Match reconnecting…':'Walk to a game zone to watch or play'}</div>}
 {open&&<div className="veil"><div className="atlas guideMap" role="dialog" aria-label="Town map">
 <button className="closeMap" onClick={()=>toggle(false)}>Close</button>
 <small>APNA MOHALLA　↑ N</small><h2>Where to?</h2>
 <div className="districts">{chart}{places.slice(0,9).map(([name,desc,cx,cz],i)=><button key={name} style={{gridColumn:cx/34+2,gridRow:cz/34+2}} aria-current={area?.[0]===name} onClick={()=>{focus(false);world.current.navigate(i);toggle(false)}}>{name}<em>{desc}</em></button>)}</div>
 <div className="extraRoutes"><button className="magicRoute" onClick={()=>{focus(false);world.current.navigate(9);toggle(false)}}>✦ Jaadu Show</button>
 <button className="magicRoute" onClick={()=>{focus(false);world.current.navigate(10);toggle(false)}}>TV wala ghar</button></div></div></div>}
 </>}
 </div>
 </>
}
