import React,{useEffect,useRef,useState} from 'react'
import {match,step} from './fight.js'
import {view} from './street'
import './fight.css'

function point(e){
 const r=e.currentTarget.getBoundingClientRect()
 const x=e.clientX-r.left,y=e.clientY-r.top
 return getComputedStyle(e.currentTarget).getPropertyValue('--rotated').trim()==='1'?[y,r.width-x]:[x,y]
}
function Bout({size,exit,again}){
 const canvas=useRef(null),g=useRef(match(size)).current
 const input=useRef({x:0,z:0,attack:'',block:false,orbit:0,drag:null}).current
 const [,render]=useState(0)
 useEffect(()=>{
  const scene=view(canvas.current,g)
  let id,last=performance.now(),angle=Math.PI-.72,update=0
  const keys=new Set<string>()
  const down=e=>{
   if(e.repeat)return
   keys.add(e.code)
   if(['KeyJ','KeyK','Space'].includes(e.code)){
    e.preventDefault();input.attack=({KeyJ:'punch',KeyK:'kick',Space:'dodge'})[e.code]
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
   for(let i=0;i<n;i++)step(g,data,dt/n)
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
 const me=g.people[0],watch=g.people.find(p=>!p.team&&p.hp)||me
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
 <div className="duelMeters">{[watch,g.people[watch.target]].map(p=><div key={p.i}>
 <b>{p.i===0?'YOU':(p.team?'RIVAL ':'ALLY ')+(p.i%size+1)}　{p.hp} HP</b>
 <div><i style={{width:p.hp+'%'}}/></div><div><i style={{width:p.energy+'%'}}/></div>
 </div>)}</div>
 <div className="duelCount">{[0,1].map(t=>g.people.filter(p=>p.team===t&&p.hp).length).join('  vs  ')}</div>
 {g.winner===null&&me.hp>0&&<>
 <div className="duelStick" onPointerDown={e=>{capture(e);stick(e)}} onPointerMove={stick} onLostPointerCapture={()=>{input.x=input.z=0}}>
 <i style={{transform:'translate('+input.x*32+'px,'+(-input.z*32)+'px)'}}/></div>
 <div className="duelKeys">{['punch','kick','dodge','block'].map(a=>
 <button key={a} onPointerDown={e=>{capture(e);if(a==='block')input.block=true;else input.attack=a}}
 onLostPointerCapture={()=>{if(a==='block')input.block=false}}>{a}</button>)}</div>
 {size>1&&<div className="duelOrders">{['Auto','Follow','Guard','Focus'].map(o=><button key={o} className={g.order===o?'on':''} onClick={()=>g.order=o}>{o}</button>)}</div>}
 </>}
 {g.winner===null&&!me.hp&&<div className="duelOrders">OUT · Spectating</div>}
 {g.winner!==null&&<section><h2>{['Your team wins','Rivals win','Draw'][g.winner]}</h2><button className="go" onClick={again}>Rematch</button><button onClick={exit}>Change teams</button></section>}
 </>
}
export default function Fight({FullScreen}){
 const [size,pick]=useState(1),[round,set]=useState(0)
 return <main className="match duel">
 <header><FullScreen/><button onClick={()=>location.assign('/')}>Exit</button></header>
 {round?<Bout key={round} size={size} again={()=>set(round+1)} exit={()=>set(0)}/>:<section>
 <small>GULLY FIGHT　 /　 VS CPU</small><h1>गली का दंगल</h1>
 <nav>{[1,2,3,4,5].map(i=><button className={i===size?'on':''} key={i} onClick={()=>pick(i)}>{i}v{i}</button>)}</nav>
 <p>Move with the left stick. Face your nearest rival automatically. Hold Block to defend. Drag to look around.</p>
 <small>WASD move · J punch · K kick · L block · Space dodge</small>
 <button className="go" onClick={()=>set(1)}>Start fight</button>
 </section>}
 </main>
}
