import React,{useState} from 'react'
import {controls,venues} from './venues'
import './arena.css'
export default function ArenaPanel({match:a,watch,setWatch,act}){
 const [aim,A]=useState(0),[power,P]=useState(.85)
 const {game,seats,scores,s,seat,start,now,result,queue}=a
 const send=op=>act({game,round:start,op,aim,power})
 const playing=seat>=0,ready=now>=start
 const myTurn=seat===s.turn
 const seconds=Math.max(0,Math.ceil(((ready?a.deadline:start)-now)/1000))
 const status=result||(!ready?'Starts in '+seconds+'s':game==='fight'?'HP · Auto approach':game==='kite'?'Lives · '+seconds+'s':
  game==='cycle'||game==='boat'?'75 m · '+seconds+'s':s.turn<0?'Finished':seats[s.turn].name+' to play')
 const canJoin=!result&&(!ready||seats.every(p=>p.cpu))&&seats.some(p=>p.cpu)
 const allowed=Object.keys(controls[game]).filter(op=>{
  if(game==='kancha')return myTurn&&now>=a.next
  if(game==='gilli')return s.flight?!myTurn&&!s.flight.runs[seat]&&op==='catch':myTurn&&(s.toss?op==='hit':op==='lift'&&now>=a.next)
  return true
 })
 return <div className={'arenaPanel'+(playing?' playing':'')}>
 <div className="arenaTitle"><b>{venues[game][2]}</b><small>{seats.every(p=>p.cpu)?'CPU MATCH':'LIVE'} · {status}</small></div>
 <div className="versus">{seats.map((p,i)=><div key={i}>{i===seat?'You':p.name} <b>{scores[i]}</b></div>)}</div>
 {playing&&ready&&!result&&<>
 {game==='kancha'&&myTurn&&<label>Power<input aria-label="Shot power" type="range" min=".15" max="1" step=".05" value={power} onChange={e=>P(+e.target.value)}/>{Math.round(power*100)}%</label>}
 {['gilli','kancha'].includes(game)&&myTurn&&<label>Aim<input aria-label="Aim" type="range" min="-1" max="1" step=".05" value={aim} onChange={e=>A(+e.target.value)}/>{Math.round(aim*100)}</label>}
 {game==='gilli'&&s.toss&&<progress value={Math.max(0,now-s.toss.start)} max="1740"/>}
 <div className="matchButtons">{allowed.map(op=><button key={op} onClick={()=>send(op)}>{controls[game][op]}</button>)}</div>
 {!allowed.length&&<div>{s.flight?'In flight':s.note||'Waiting for turn'}</div>}
 </>}
 <div className="matchButtons">
 <button onClick={()=>setWatch(!watch)}>{watch?'Free view':'Watch 360°'}</button>
 {playing||queue>0?<button onClick={()=>{send('leave');setWatch(false)}}>{playing?'Leave match':'Leave queue · '+queue}</button>:
 <button className="playNow" onClick={()=>{send('join');setWatch(true)}}>{canJoin?'Join match':'Join next'}</button>}
 </div></div>
}
