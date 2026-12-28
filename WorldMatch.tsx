import {ReactionToggle} from './ReactionToggle'
import {observer,stopReaction} from './reactions'
import React,{useEffect,useRef} from 'react'
import {Boats} from './Boats'
import {Gilli} from './Gilli'
import {Sky} from './Sky'
import {Bout} from './Fight'
import {field} from './field'
import {games} from './gear'

function Marbles({s,a,send}){
 const marbleSound=useRef(observer('kancha')).current
 useEffect(()=>{
  if(s&&!s.lobby&&(!s.game||s.game==='kancha')&&s.players[s.seat])
   marbleSound({wallet:s.players[s.seat].wallet,until:s.until,mine:s.shooter===s.seat})
 },[s])
 useEffect(()=>stopReaction,[])
 const board=useRef(null),guide=useRef(null),camera=useRef({zoom:1,target:null,redraw:null}),drag=useRef(null)
 useEffect(()=>{
  if(s.turn<0)return
  return field(board.current,{...s,guide,camera,frames:a.replay?.frames},()=>{})
 },[s.turn,a.replay?.at,s.until])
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
 const s={...a.s,game,seat,code:'world',offset:now-Date.now()}
 const send=(op,props={})=>{
  if(op==='leave'||now>=start&&!result)act({...props,game,op,round:start})
 }
 const roster=seats.map(p=>p.look).join(',')
 const exit=()=>send('leave')
 const net=useRef<any>({world:true,seat}).current
 net.latest=s.bout
 net.slots=seats.map(p=>({asset:p.look}))
 net.send=(_,data)=>send(data.attack||(data.block?'block':'move'),{x:data.x,z:data.z,block:data.block})
 const status=retry?'Reconnecting…':result|| (now<start?'Starts in '+Math.ceil((start-now)/1000)+'s':game==='kite'?'Roof '+(s.players[seat].roof+1):games[game])
 return <main className={'match worldMatch'+(game==='fight'?' duel':'')}>
 <header><b>{status}</b><span>{seats.filter(p=>!p.cpu).length}/10 online</span><ReactionToggle/><button onClick={exit}>Leave</button></header>
 {game==='fight'?<Bout key={roster} size={s.n/2} net={net} exit={exit} again={exit} asset={seats[seat].look}/>:
 game==='kancha'?<Marbles s={s} a={a} send={send}/>:
 game==='kite'?<Sky key={roster} s={s} busy={false} move={(x,y,mode)=>send(mode,{x,y})} again={exit}/>:
 game==='gilli'?<Gilli key={roster} s={s} busy={now<a.next&&!s.flight&&!s.toss} send={(op,p)=>op==='again'?exit():send(p.mode,{...p,aim:p.x})}/>:
 <Boats s={s} send={(op,p)=>op==='again'?exit():send('push',{taps:p.x})}/>}
 </main>
}
