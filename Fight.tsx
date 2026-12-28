import {connect} from './fightNet'
import React,{useEffect,useRef,useState} from 'react'
import {match,step} from './fight.js'
import {view} from './street'
import './fight.css'

function point(e){
 const r=e.currentTarget.getBoundingClientRect()
 const x=e.clientX-r.left,y=e.clientY-r.top
 return getComputedStyle(e.currentTarget).getPropertyValue('--rotated').trim()==='1'?[y,r.width-x]:[x,y]
}
function Bout({size,exit,again,net}){
 const canvas=useRef(null),g=useRef(match(size)).current
 const seat=net?.seat||0,team=Math.floor(seat/size)
 const input=useRef({x:0,z:0,attack:'',block:false,orbit:0,drag:null}).current
 const [,render]=useState(0)
 const [results,showResults]=useState(false)
 useEffect(()=>{
  if(net&&!seat){
   for(const p of g.people){
    const plan=net.setup?.[p.i]
    if(plan){p.x=plan.x;p.z=plan.z*(p.team?-1:1);p.plan=plan.order}
   }
  }
  const scene=view(canvas.current,g,seat)
  let sent=0,ended=0
  let id,last=performance.now(),angle=(team?0:Math.PI)-.72,update=0
  const keys=new Set<string>()
  const down=e=>{
   if(e.repeat)return
   keys.add(e.code)
   if(['KeyJ','KeyK','KeyG','KeyE','Space'].includes(e.code)){
    e.preventDefault();input.attack=({KeyJ:'punch',KeyK:'kick',KeyG:'grab',KeyE:'escape',Space:'dodge'})[e.code]
   }
  }
  const up=e=>keys.delete(e.code)
  const clear=()=>{keys.clear();input.x=input.z=0;input.block=false;input.drag=null}
  function frame(now){
   const dt=Math.min(.1,(now-last)/1000);last=now
   const x=input.x+Number(keys.has('KeyD'))-Number(keys.has('KeyA'))
   const y=input.z+Number(keys.has('KeyW'))-Number(keys.has('KeyS'))
   const data={attack:input.attack,block:input.block||keys.has('KeyL'),x:y*Math.sin(angle)-x*Math.cos(angle),z:y*Math.cos(angle)+x*Math.sin(angle)}
   const n=Math.max(1,Math.ceil(dt*60))
   if(!net){
    for(let i=0;i<n;i++)step(g,data,dt/n)
   }else if(seat){
    if(net.latest){
     net.latest.people.forEach((p,i)=>Object.assign(g.people[i],p))
     g.winner=net.latest.winner;g.impact=net.latest.impact
    }
    if(data.attack||now-sent>35){net.send(0,{...data,order:g.changed?g.order:undefined});sent=now}
   }else{
    const seats={0:{...data,order:g.changed?g.order:undefined}}
    for(const id of net.players){
     const remote=net.inputs[id]
     seats[id]=remote&&now-remote.stamp<450?remote:{}
    }
    for(let i=0;i<n;i++)step(g,{seats},dt/n)
    if(now-sent>40){
     const people=g.people.map(({plan,...p})=>p)
     for(const id of net.players)net.send(id,{state:{people,winner:g.winner,impact:g.impact}})
     sent=now
    }
   }
   if(g.winner!==null){
    if(!ended)ended=now
    if(now-ended>1450)showResults(true)
   }
   input.attack=''
   angle=scene.draw(now/1000,dt,input.orbit)??angle
   if(!input.drag)input.orbit*=Math.exp(-dt*3)
   if(now-update>70){render(v=>v+1);update=now}
   id=requestAnimationFrame(frame)
  }
  id=requestAnimationFrame(frame)
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear)
  return ()=>{cancelAnimationFrame(id);scene.dispose();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear)}
 },[])
 const me=g.people[seat],watch=me.hp?me:g.people.find(p=>p.team===team&&p.hp)||me
 function stick(e){
  if(!e.currentTarget.hasPointerCapture(e.pointerId))return
  const [x,y]=point(e),r=e.currentTarget.clientWidth/2
  input.x=(x-r)/(.68*r);input.z=(r-y)/(.68*r)
  const k=Math.max(1,Math.hypot(input.x,input.z));input.x/=k;input.z/=k
 }
 const capture=e=>e.currentTarget.setPointerCapture(e.pointerId)
 return <>
 <canvas ref={canvas} onPointerDown={e=>{capture(e);input.drag=point(e)}} onPointerMove={e=>{
  if(input.drag){const next=point(e);input.orbit+=(next[0]-input.drag[0])*.008;input.drag=next}
 }} onLostPointerCapture={()=>input.drag=null}/>
 <div className="duelMeters">{[watch,g.people[watch.target]].map(p=><div key={p.i} style={{order:p.team}}>
 <b>{p.i===seat?'YOU':(p.team!==team?'RIVAL ':'ALLY ')+(p.i%size+1)}　{p.hp} HP</b>
 <div><i style={{width:p.hp+'%'}}/></div><div><i style={{width:p.energy+'%'}}/></div>
 </div>)}</div>
 <div className="duelCount">{[0,1].map(t=>g.people.filter(p=>p.team===t&&p.hp).length).join('  vs  ')}</div>
 {g.winner===null&&me.hp>0&&<>
 <div className="duelStick" onPointerDown={e=>{capture(e);stick(e)}} onPointerMove={stick} onLostPointerCapture={()=>{input.x=input.z=0}}>
 <i style={{transform:'translate('+input.x*32+'px,'+(-input.z*32)+'px)'}}/></div>
 <div className="duelKeys">{['punch','kick','dodge','block',me.heldBy>=0?'escape':'grab'].map(a=>
 <button key={a} onPointerDown={e=>{capture(e);if(a==='block')input.block=true;else input.attack=a}}
 onLostPointerCapture={()=>{if(a==='block')input.block=false}}>{a}</button>)}</div>
 {me.heldBy>=0&&<div className="gripHint">Escape × {3-me.escapes}</div>}
 {size>1&&(!net||seat===net.captain)&&<div className="duelOrders">{['Auto','Follow','Guard','Focus'].map(o=><button key={o} className={g.order===o?'on':''} onClick={()=>{g.order=o;g.changed=true}}>{o}</button>)}</div>}
 </>}
 {g.winner===null&&!me.hp&&<div className="duelOrders">OUT · Spectating</div>}
 {results&&<section><h2>{g.winner===2?'Draw':g.winner===team?'Your team wins':'Rivals win'}</h2>{!seat?<button className="go" onClick={again}>Rematch</button>:<p>Waiting for host</p>}<button onClick={exit}>{net?'Leave':'Change teams'}</button></section>}
 </>
}
export default function Fight({FullScreen}){
 const params=new URLSearchParams(location.search)
 const [size,pick]=useState(1),[round,set]=useState(0),[room,update]=useState<any>(null)
 const [name,N]=useState(''),[err,E]=useState(''),[busy,B]=useState(false)
 const net=useRef<any>(null)
 const invite=new URLSearchParams(location.hash.slice(1)).get('invite'),code=params.get('fight')
 async function enter(){
  B(true);E('')
  try{
   net.current=await connect({op:code?'fightJoin':'fightCreate',code,invite,n:size,name:name.trim()||'Player'},update,E)
   history.replaceState(null,'','/?game=fight&fight='+net.current.code)
  }catch(e){E(e.message)}finally{B(false)}
 }
 useEffect(()=>()=>{
  net.current?.close()
 },[])
 const seat=room?.seat||0,team=room?Math.floor(seat/room.n):0
 const ready=room?.slots.every((p,i)=>!p||!i||room.connected.includes(i))
 const playing=round||room?.round
 useEffect(()=>{if(playing){E('');toggle(false)}},[playing])
 const link=t=>location.origin+'/?game=fight&fight='+room.code+'#invite='+room.links[t]
 const [planning,showPlan]=useState(false)
 const [panel,toggle]=useState(false)
 async function leave(){await net.current?.close();location.assign('/?game=fight')}
 return <main className="match duel">
 <header>{room&&<>
 <button onClick={()=>net.current.mic()}>{room.mic?'Mute':'Mic off'}</button>
 <button onClick={()=>toggle(!panel)}>Voice {room.voices.length}</button>
 </>}<FullScreen/><button onClick={()=>room?leave():location.assign('/')}>{room&&!seat?'End room':'Exit'}</button></header>
 {err&&<button className="fightError" onClick={()=>{E('');net.current?.listen()}}>{err} ×</button>}
 {room&&panel&&<div className="voicePanel">
 <b>Team {team?'B':'A'} only</b>
 <button onClick={()=>{net.current.listen();E('')}}>Enable audio</button>
 {room.slots.map((p,i)=>p&&i!==seat&&Math.floor(i/room.n)===team?<button key={i} onClick={()=>net.current.mute(i)}>{p.name} · {room.muted.includes(i)?'Unmute':'Mute'}</button>:null)}
 </div>}
 {playing?<Bout key={playing} size={room?.n||size} net={net.current} exit={()=>room?leave():set(0)} again={()=>room?net.current.start():set(round+1)}/>:
 room?<section className="fightLobby">
 <small>PRIVATE ROOM · TEAM {team?'B':'A'}</small>
 <button onClick={()=>showPlan(!planning)}>{planning?'Back to invites':'Plan positions & CPU roles'}</button>
 {planning?<Plan room={room} net={net.current}/>:<>
 <div className="sides">{[0,1].map(t=><div key={t}><b>Team {t?'B':'A'}</b>
 {room.slots.map((p,i)=>Math.floor(i/room.n)===t?<div key={i}>{p?.name||'CPU'} {seat===i?'(you)':p&&room.connected.includes(i)?'✓':''}</div>:null)}
 {room.links&&<button onClick={async()=>{try{await navigator.clipboard.writeText(link(t));E('Team '+(t?'B':'A')+' link copied')}catch{prompt('Copy team link',link(t))}}}>Copy {t?'B':'A'} link</button>}
 </div>)}</div>
 <p>Send each link only to that team. Empty seats become CPU. Mic starts off.</p></>}
 {!seat?<button className="go" disabled={!room.slots.slice(room.n).some(Boolean)} onClick={()=>net.current.start()}>{!room.slots.slice(room.n).some(Boolean)?'Waiting for Team B':ready?'Start match':'Start match · relay'}</button>:<p>{room.connected.includes(0)?'Waiting for host':'Waiting for host · relay'}</p>}
 </section>:<section className="fightLobby">
 <small>GULLY FIGHT　 /　 {code?'TEAM INVITE':'CPU + ONLINE'}</small><h1>गली का दंगल</h1>
 {!code&&<nav>{[1,2,3,4,5].map(i=><button className={i===size?'on':''} key={i} onClick={()=>pick(i)}>{i}v{i}</button>)}</nav>}
 <p>Left stick to move · Drag to look · Tap Escape 3 times to break a grab.</p>
 <small>WASD move · J punch · K kick · L block · G grab · E escape · Space dodge</small>
 {!code&&<button className="go" disabled={busy} onClick={()=>set(1)}>Start fight vs CPU</button>}
 <input placeholder="Online nickname" maxLength={18} value={name} onChange={e=>N(e.target.value)}/>
 <button className="go" disabled={busy} onClick={enter}>{busy?'Connecting…':code?'Join team':'Create online room'}</button>
 </section>}
 </main>
}

function Plan({room,net}){
 const first=room.seat<room.n?0:room.n
 const [index,select]=useState(first)
 const edit=room.seat===room.captain
 const at=i=>room.plan[i]||{x:match(room.n).people[i].x,z:1.55,order:'Auto'}
 const selected=at(index)
 return <>
 <p>{edit?'Select a number, then tap your half to position it.':'Your captain sets the formation.'}</p>
 <div className="planMap" onPointerDown={e=>{
  if(!edit||e.target!==e.currentTarget)return
  const [x,y]=point(e)
  net.plan(index,Math.max(-4,Math.min(4,(x/e.currentTarget.clientWidth-.5)*9)),Math.min(5,Math.max(1,y/e.currentTarget.clientHeight*6)),selected.order)
 }}>
 {Array.from({length:room.n},(_,k)=>{
  const i=first+k,p=at(i)
  return <button key={i} className={index===i?'on':''} style={{left:(50+p.x/9*100)+'%',top:p.z/6*100+'%'}} onClick={()=>select(i)}>{k+1}</button>
 })}
 </div>
 {room.slots[index]?.name||'CPU '+(index-first+1)}　{!room.slots[index]&&<select disabled={!edit} value={selected.order} onChange={e=>net.plan(index,selected.x,selected.z,e.target.value)}>{['Auto','Follow','Guard','Focus'].map(o=><option key={o}>{o}</option>)}</select>}
 </>
}
