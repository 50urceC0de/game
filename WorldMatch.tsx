import {MatchCanvas} from './MatchCanvas'

import {stopReaction} from './reactions'
import React,{useEffect,useRef} from 'react'
import {Boats} from './Boats'
import {Gilli} from './Gilli'
import {Sky} from './Sky'
import {Bout} from './Fight'
import {field} from './field'
import {games} from './gear'

function Marbles({s,a,send}){
 useEffect(()=>stopReaction,[])
 const board=useRef(null),guide=useRef(null),camera=useRef({zoom:1,target:null,redraw:null}),drag=useRef(null)
 useEffect(()=>{
  if(s.turn<0)return
  return field(board.current,{...s,guide,camera,frames:a.replay?.frames},()=>{})
 },[s.turn,s.until])
 const mine=s.turn===s.seat&&a.now>=a.next&&!a.result
 function aim(e){
  const d=drag.current
  const x=e.clientX-d.x,y=e.clientY-d.y
  const angle=Math.max(-1.5,Math.min(1.5,-(d.rotate?y:x)/135))
  const power=Math.max(0,Math.min(1,(d.rotate?-x:y)/d.travel))
  guide.current?.(angle,power)
  return {angle,power}
 }
 return <>
 <nav className="scores">{s.players.map((p,i)=><span key={i} className={i===s.turn?'on':''}>{s.seat===i?'You':p.name} · {p.wallet}</span>)}</nav>
 <article ref={board} onPointerDown={e=>{
  if(!mine||!e.isPrimary)return
  const el=e.currentTarget
  el.setPointerCapture(e.pointerId)
  drag.current={x:e.clientX,y:e.clientY,rotate:getComputedStyle(el).getPropertyValue('--rotated').trim()==='1',travel:Math.min(180,el.clientHeight*.42)}
 }} onPointerMove={e=>{if(mine&&drag.current&&e.isPrimary)aim(e)}}
 onPointerUp={e=>{
  if(mine&&drag.current&&e.isPrimary){
   const shot=aim(e)
   if(shot.power>=.05)send('shoot',shot)
  }
 }} onLostPointerCapture={()=>{drag.current=null;guide.current?.(0,0)}}/>
 <footer>{mine?'Drag back and release to shoot':a.result||s.players[s.turn]?.name+' to play'}</footer>
 </>
}

export default function WorldMatch({a,act,retry}){
 const {game,seat,start,seats,now,result}=a
 const s={...a.s,game,seat,code:'world',offset:now+(a.lag||0)-Date.now()}
 const send=(op,props={})=>{
  if(op==='leave'||now>=start&&!result)act({...props,game,op,round:start})
 }
 const roster=seat+":"+seats.map(p=>p.look).join(',')
 const exit=()=>send('leave')
 const net=useRef<any>({world:true,seat}).current
 net.seat=seat;net.latest=s.bout;net.started=now>=start
 net.slots=seats.map(p=>({asset:p.look}))
 net.send=(_,data)=>send(data.attack||(data.block?'block':'move'),{x:data.x,z:data.z,block:data.block,attacks:data.attacks})
 const status=retry?'Reconnecting…':result|| (now<start?'Starts in '+Math.ceil((start-now)/1000)+'s':game==='kite'?'Roof '+(s.players[seat].roof+1):games[game])
 if(game==='fight')return <main className="match worldMatch duel"><Bout status={status} key={roster} size={Math.ceil(s.n/2)} net={net} exit={exit} again={exit} asset={seats[seat].look}/></main>
 const humans=seats.filter(p=>!p.cpu).length
 return <main className="match worldMatch" style={{position:'relative'}}>
 <MatchCanvas world game={games[game]} exit={exit} status={status+' · '+humans+' online'+(seats.some(p=>p.cpu)?' + CPU':'')}
  result={result?{title:result,caption:games[game],rows:seats.map((p,i)=>p.name+' · '+a.scores[i])}:null}>
 {game==='kancha'?<Marbles key={roster} s={s} a={a} send={send}/>:
 game==='kite'?<Sky key={roster} s={s} busy={false} move={(x,y,mode)=>send(mode,{x,y})} again={exit}/>:
 game==='gilli'?<Gilli key={roster} s={s} busy={now<a.next&&!s.flight&&!s.toss} send={(op,p)=>op==='again'?exit():send(p.mode,{...p,aim:p.x})}/>:
 <Boats key={roster} s={s} send={(op,p)=>op==='again'?exit():send('push',{taps:p.x})}/>}
 </MatchCanvas>
 </main>
}
