import {checkpoint,restored} from './reload.js'
import {listener} from './reactions.js'
import {matchAudio} from './matchAudio.js'
import {ReactionToggle} from './ReactionToggle'
import {boutMusic,stopReaction} from './reactions'
import {Shell,Gear,useGear} from './Hub'
import {fighters} from './gear'
import {connect} from './fightNet'
import React,{useEffect,useRef,useState} from 'react'
import {match,step,moves,combos} from './fight.js'
import {view} from './street'
import './fight.css'

function point(e){
 const r=e.currentTarget.getBoundingClientRect()
 const x=e.clientX-r.left,y=e.clientY-r.top
 return getComputedStyle(e.currentTarget).getPropertyValue('--rotated').trim()==='1'?[y,r.width-x]:[x,y]
}
export function Bout({size,exit,again,net,asset,roundId=0}){
 const [backup]=useState(()=>net?.world?null:restored('fight'))
 const restore=backup&&backup.size===size&&backup.round===(net?.round??roundId)&&backup.code===(net?.code??null)
 const canvas=useRef(null),[g]=useState(()=>net?.world?structuredClone(net.latest):restore&&backup.game?structuredClone(backup.game):match(size))
 useEffect(()=>{
  if(!net?.world&&(!net||!net.seat))return checkpoint('fight',()=>({size,round:net?.round??roundId,code:net?.code??null,game:g}))
 },[])
 const seat=net?.seat||0,team=g.people[seat].team
 const input=useRef({x:0,z:0,attacks:[] as string[],block:false,orbit:0,drag:null}).current
 const tap=(key:string)=>{if(input.attacks.length<5)input.attacks.push(key)}
 const [,render]=useState(0)
 const [results,showResults]=useState(false)
 useEffect(()=>{
  if(net&&!seat&&!net.world&&!restore){
   for(const p of g.people){
    const plan=net.setup?.[p.i]
    if(plan){p.x=plan.x;p.z=plan.z*(p.team?-1:1);p.plan=plan.order}
   }
  }
  for(const p of g.people)p.asset=net?net.slots[p.i]?.asset:p.i===0?asset:undefined
  const scene=view(canvas.current,g,seat)
  const music=boutMusic(),hear=listener()
  const shared:any={game:'fight',bout:g}
  if(!net||(!net.world&&!seat))matchAudio(shared,Date.now(),false,180)
  let sent=0,ended=0,prior=null,lastSnapshot=null
  let id,last=performance.now(),angle=(team?0:Math.PI)-.72,update=0
  const keys=new Set<string>()
  const down=e=>{
   if(e.repeat)return
   keys.add(e.code)
   if(['KeyJ','KeyK','KeyG','KeyE','Space'].includes(e.code)){
    e.preventDefault();tap(({KeyJ:'punch',KeyK:'kick',KeyG:'grab',KeyE:'escape',Space:'dodge'})[e.code])
   }
  }
  const up=e=>keys.delete(e.code)
  const clear=()=>{keys.clear();input.attacks.length=0;input.x=input.z=0;input.block=false;input.drag=null}
  function frame(now){
   const dt=Math.min(.1,(now-last)/1000);last=now
   const x=input.x+Number(keys.has('KeyD'))-Number(keys.has('KeyA'))
   const y=input.z+Number(keys.has('KeyW'))-Number(keys.has('KeyS'))
   const attacks=input.attacks.splice(0)
   const data={attacks,attack:attacks[0],block:input.block||keys.has('KeyL'),x:y*Math.sin(angle)-x*Math.cos(angle),z:y*Math.cos(angle)+x*Math.sin(angle)}
   const n=Math.max(1,Math.ceil(dt*60))
   if(!net){
    for(let i=0;i<n;i++)step(g,data,dt/n)
   }else if(seat||net.world){
    if(net.latest&&net.latest!==lastSnapshot){
     lastSnapshot=net.latest
     net.latest.people.forEach((p,i)=>{
      const actor=g.people[i],{x,z,yaw}=actor
      Object.assign(actor,p)
      actor.x=x;actor.z=z;actor.yaw=yaw
     })
     g.winner=net.latest.winner;g.impact=net.latest.impact
    }else{
     g.impact=Math.max(0,g.impact-dt)
     for(const actor of g.people){
      if(actor.action)actor.age=Math.min(moves[actor.action].total,actor.age+dt)
      actor.stride+=actor.walk*dt*10
     }
    }
    net.latest?.people.forEach((p,i)=>{
      const actor=g.people[i],{x,z,yaw}=actor
      const mix=1-Math.exp(-dt*(net.world?16:30))
      actor.x=x+(p.x-x)*mix;actor.z=z+(p.z-z)*mix
      actor.yaw=yaw+Math.atan2(Math.sin(p.yaw-yaw),Math.cos(p.yaw-yaw))*mix
     })
    const changed=!prior||prior.block!==data.block||Math.hypot(prior.x-data.x,prior.z-data.z)>.22
    if(data.attack||changed||now-sent>(net.world?150:35)){net.send(0,{...data,order:g.changed?g.order:undefined});sent=now;prior=data}
   }else{
    const seats={0:{...data,order:g.changed?g.order:undefined}}
    for(const id of net.players){
     const remote=net.inputs[id]
     seats[id]=remote&&now-remote.stamp<450?remote:{}
    }
    for(let i=0;i<n;i++)step(g,{seats},dt/n)
    if(now-sent>40){
     matchAudio(shared,Date.now(),false,180)
     const people=g.people.map(({plan,...p})=>p)
     for(const id of net.players)net.send(id,{state:{people,winner:g.winner,impact:g.impact,dialogue:shared.dialogue,sentAt:Date.now()}})
     sent=now
    }
   }
   music.update(g,!net?.world||net.started,now)
   if(!net)matchAudio(shared,Date.now(),false,40)
   if(!net?.world){
    const packet=seat?net.latest:shared
    hear(packet?.dialogue,seat?packet?.sentAt:Date.now())
   }
   if(g.winner!==null){
    if(!ended)ended=now
    if(now-ended>1450)showResults(true)
   }

   angle=scene.draw(now/1000,dt,input.orbit)??angle
   if(!input.drag)input.orbit*=Math.exp(-dt*3)
   if(now-update>70){render(v=>v+1);update=now}
   id=requestAnimationFrame(frame)
  }
  id=requestAnimationFrame(frame)
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear)
  return ()=>{music.close();stopReaction();cancelAnimationFrame(id);scene.dispose();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear)}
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
 {!results&&<><div className="duelMeters">{[watch,g.people[watch.target]].map(p=><div key={p.i} style={{order:p.team}}>
 <b>{p.i===seat?'YOU':(p.team!==team?'RIVAL ':'ALLY ')+(net?.world?Math.floor(p.i/2)+1:p.i%size+1)}　{p.hp} HP</b>
 <div><i style={{width:p.hp+'%'}}/></div><div><i style={{width:p.energy+'%'}}/></div>
 </div>)}</div>
 <div className="duelCount">{[0,1].map(t=>g.people.filter(p=>p.team===t&&p.hp).length).join('  vs  ')}</div></>}
 {g.winner===null&&me.hp>0&&<>
 <div className="duelStick" onPointerDown={e=>{capture(e);stick(e)}} onPointerMove={stick} onLostPointerCapture={()=>{input.x=input.z=0}}>
 <i style={{transform:'translate('+input.x*32+'px,'+(-input.z*32)+'px)'}}/></div>
 <div className="fightPad">
 <div className="comboPad">
 {Object.entries({power:'Power',spin:'Spin',leap:'Fly'}).map(([key,label])=>{
  const first=combos[key][0]
  const cost=moves[key].cost+(me.action===first?0:moves[first].cost)
  return <button key={key} aria-label={label} disabled={me.energy<cost||me.heldBy>=0||me.holding>=0} className={me.action===key?'active':''}
   onPointerDown={e=>{capture(e);tap(key)}} onClick={e=>{if(e.detail===0)tap(key)}}>
   {label}
  </button>
 })}
 </div>
 <div className="duelKeys">{['punch','kick','dodge','block',me.heldBy>=0?'escape':'grab'].map(a=>
 <button key={a} className={a===me.action||a==='block'&&me.block||a==='escape'?'active':''} onPointerDown={e=>{capture(e);if(a==='block')input.block=true;else tap(a)}}
 onLostPointerCapture={()=>{if(a==='block')input.block=false}}>{a}</button>)}</div>
 </div>
 {me.heldBy>=0&&<div className="gripHint">Escape × {3-me.escapes}</div>}
 {size>1&&(!net||seat===net.captain)&&<div className="duelOrders">{['Auto','Follow','Guard','Focus'].map(o=><button key={o} className={g.order===o?'on':''} onClick={()=>{g.order=o;g.changed=true}}>{o}</button>)}</div>}
 </>}
 {g.winner===null&&!me.hp&&<div className="duelOrders">OUT · Spectating</div>}
 {results&&<FightResult winner={g.winner} team={team} seat={seat} net={net} again={again} exit={exit}/>}
 </>
}
export function FightResult({winner,team,seat,net,again,exit}){
 const rematch=!net?.world&&seat===0
 return <div className="fightBackdrop">
  <div className="fightResult" role="dialog" aria-modal="true" aria-labelledby="fightTitle">
   <h2 id="fightTitle">{winner===2?'Draw':winner===team?'Your team wins':'Rivals win'}</h2>
   {!net?.world&&!rematch&&<p>Waiting for host</p>}
   <div className="fightActions">
    {rematch&&<button autoFocus onClick={again}>Rematch</button>}
    <button autoFocus={!rematch} onClick={exit}>{net?.world?'Back to Mohalla':net?'Leave':'Change teams'}</button>
   </div>
  </div>
 </div>
}
export function cpuTeamSize(params){
 const value=Number(params.get('size'))
 return params.get('mode')==='cpu'&&Number.isInteger(value)&&value>=1&&value<=5?value:1
}
export function changeTeams(size){
 location.replace('/?game=fight&mode=cpu&size='+size)
}
export default function Fight({FullScreen}){
 const params=new URLSearchParams(location.search)
 const saved=params.get('mode')==='cpu'?restored('fight'):null
 const [size,pick]=useState(()=>saved?.size||cpuTeamSize(params)),[round,set]=useState(saved?.round||0),[room,update]=useState<any>(null)
 const [asset,select]=useGear("fight")
 const [name,N]=useState(localStorage.nickname||''),[err,E]=useState(''),[busy,B]=useState(false)
 const net=useRef<any>(null)
 const invite=new URLSearchParams(location.hash.slice(1)).get('invite'),code=params.get('fight')
 async function enter(){
  B(true);E('')
  try{
   net.current=await connect({op:code?'fightJoin':'fightCreate',code,invite,n:size,name:name.trim()||'Player'},update,E)
   history.replaceState(null,'','/?game=fight&fight='+net.current.code)
  }catch(e){E(e.message)}finally{B(false)}
 }
 useEffect(()=>{
  if(code&&!invite&&performance.getEntriesByType('navigation')[0]?.type==='reload')enter()
 },[])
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
 const me=room?.slots[seat],online=code||params.get('mode')==='online'
 const everyone=room?.slots.every(p=>p?.confirmed)
 if(!playing&&!room)return <Shell back={()=>location.assign('/?game=fight')}><div className="sheet">
 <small>{code?'TEAM INVITE':online?'ONLINE MULTIPLAYER':'VS CPU'}</small><h2>Street Fight</h2>
 {!code&&<label>Team size<select value={size} onChange={e=>pick(+e.target.value)}>{[1,2,3,4,5].map(i=><option key={i} value={i}>{i}v{i}</option>)}</select></label>}
 {online?<><input placeholder="Online nickname" maxLength={18} value={name} onChange={e=>{N(e.target.value);localStorage.nickname=e.target.value}}/>
 <button className="primary" disabled={busy} onClick={enter}>{busy?'Connecting…':code?'Join team':'Create room'}</button></>:
 <><Gear game="fight" asset={asset} select={select}/><button className="primary" onClick={()=>set(1)}>Play</button></>}
 <p>Tap Power, Spin or Fly once near a rival. Or tap Punch twice, Kick twice, or Punch then Kick. Grey buttons need more energy. · Drag to look · Tap Escape 3 times to break a grab.</p>
 {err&&<p>{err}</p>}</div></Shell>
 return <main className="match duel">
 <header>{room&&<>
 <button onClick={()=>net.current.mic()}>{room.mic?'Mute':'Mic off'}</button>
 <button onClick={()=>toggle(!panel)}>Voice {room.voices.length}</button>
 </>}<ReactionToggle/><FullScreen/><button onClick={()=>room?leave():location.assign('/')}>{room&&!seat?'End room':'Exit'}</button></header>
 {err&&<button className="fightError" onClick={()=>{E('');net.current?.listen()}}>{err} ×</button>}
 {room&&panel&&<div className="voicePanel">
 <b>Team {team?'B':'A'} only</b>
 <button onClick={()=>{net.current.listen();E('')}}>Enable audio</button>
 {room.slots.map((p,i)=>p&&i!==seat&&Math.floor(i/room.n)===team?<button key={i} onClick={()=>net.current.mute(i)}>{p.name} · {room.muted.includes(i)?'Unmute':'Mute'}</button>:null)}
 </div>}
 {playing?<Bout roundId={playing} asset={asset} key={playing} size={room?.n||size} net={net.current} exit={()=>room?leave():changeTeams(size)} again={()=>room?net.current.start():set(round+1)}/>:
 <section className="fightLobby">
 <small>ROOM {room.code} · TEAM {team?'B':'A'}</small>
 <button onClick={()=>showPlan(!planning)}>{planning?'Back to invites':'Plan positions & CPU roles'}</button>
 {planning?<Plan room={room} net={net.current}/>:<>
 <div className="sides">{[0,1].map(t=><div key={t}><b>Team {t?'B':'A'}</b>
 {room.slots.map((p,i)=>Math.floor(i/room.n)===t?<div key={i}>{p?.name||'Open seat'} {seat===i?'(you) ':''}{p?.confirmed?'✓ '+fighters[p.asset]:p?'○':''}</div>:null)}
 {room.links&&<button onClick={async()=>{try{await navigator.clipboard.writeText(link(t));E('Team '+(t?'B':'A')+' link copied')}catch{prompt('Copy team link',link(t))}}}>Copy {t?'B':'A'} link</button>}
 </div>)}</div>
 <p>Send each link only to that team. All seats must be ready. Mic starts off.</p></>}
 {!planning&&<>
 <Gear game="fight" locked={me.confirmed} asset={me.confirmed?me.asset:asset} select={select}/>
 <button className="go" onClick={()=>net.current.ready(asset,!me.confirmed)}>{me.confirmed?'Change selection':'Ready to play'}</button>
 {!seat?<button className="go" disabled={!everyone||!room.slots.slice(room.n).some(Boolean)} onClick={()=>net.current.start()}>Play</button>:null}
 <p>{!room.slots.slice(room.n).some(Boolean)?'Waiting for Team B':!everyone?room.slots.filter(p=>p?.confirmed).length+' of '+room.slots.length+' ready':seat?'Waiting for host':ready?'Everyone is ready':'Ready · relay available'}</p>
 </>}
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
