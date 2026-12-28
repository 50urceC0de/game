import React from 'react'
import {venues,canJoin} from './venues'
import './arena.css'

export default function ArenaPanel({match:a,x,z,watch,setWatch,act}){
 const {game,seats,scores,start,now,result,queue}=a
 const humans=seats.filter(p=>!p.cpu).length
 const status=result||(now<start?'Starts in '+Math.ceil((start-now)/1000)+'s':humans?'LIVE':'CPU match')
 const send=op=>act({game,round:start,op})
 return <div className="arenaPanel">
 <div className="arenaTitle"><b>{venues[game][2]}</b><small>{humans} online{humans===1?' + 1 CPU':''} · {status}</small></div>
 <div className="versus">{seats.map((p,i)=><div key={i}>{p.name} <b>{scores[i]}</b></div>)}</div>
 <div className="matchButtons">
 <button onClick={()=>setWatch(!watch)}>{watch?'Free view':'Watch 360°'}</button>
 {queue>0?<button onClick={()=>{send('leave');setWatch(false)}}>Leave queue · {queue}</button>:
 canJoin(game,x,z)&&<button className="playNow" onClick={()=>{send('join');setWatch(true)}}>{a.open?'Join match':'Join next'}</button>}
 </div></div>
}
