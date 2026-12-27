import React,{useEffect,useState,useRef} from "react"
import {advance,fly,launchKites,roof} from "./kite"
import "./sky.css"
const colors=["#d92e4a","#1549a4","#00856c","#88389c","#ce5100","#15364d","#bf227e","#736222","#5131c9","#0084ae"]
function fresh(){return launchKites({seat:0,n:2,rev:0,players:["You","Meera"].map(name=>({name,wallet:0}))})}
export function Practice({exit}){
 const [s,set]=useState<any>(fresh)
 return <main className="match"><header><button onClick={exit}>Exit practice</button></header><Sky key={s.rev} s={s} busy={false} move={()=>{}} again={()=>set({...fresh(),rev:s.rev+1})}/></main>
}
function Skyline(){
 return <>
 <defs>
 <linearGradient id="sunset" x2="0" y2="1"><stop stopColor="#488dbc"/><stop offset=".52" stopColor="#ffd6a0"/><stop offset="1" stopColor="#f88760"/></linearGradient>
 <radialGradient id="light"><stop stopColor="#fffce0"/><stop offset="1" stopColor="#ffdc83" stopOpacity="0"/></radialGradient>
 </defs>
 <rect width="1000" height="500" fill="url(#sunset)"/>
 <circle cx="760" cy="311" r="182" fill="url(#light)"/><circle cx="760" cy="311" r="44" fill="#fff4c2"/>
 {[75,365,831].map((x,i)=><path key={x} transform={'translate('+x+' '+(119+i*37)+')'} d="M0 0 Q8 -13 25 -11 C30 -37 62 -39 78 -16 Q100 -20 115 -5 L190 0Z" fill="#fff9e8" opacity=".36"/>)}
 {[0,1,2].map(k=><g key={k} fill={["#bc7770","#885267","#392f50"][k]}>
 {Array.from({length:27},(_,i)=>{
 const y=394+k*42+Math.sin(i*23+k*52)*22
 return <g key={i} transform={'translate('+(i*42-15)+' '+y+')'}>
 <rect width="44" height="150"/><rect x="-2" width="48" height="4"/>
 {i%4===1&&<><rect x="7" y="-19" width="22" height="20" rx="5"/><rect x="10" y="-21" width="16" height="3"/></>}
 {i%5===3&&<path d="M8 0V-36M1 -27H23M3 -32H20" stroke="currentColor" color="#6e5260" strokeWidth="2"/>}
 {i%7===0&&<path d="M4 0Q2 -23 21 -32Q41 -22 38 0M20 -31L21 -44L22 -31"/>}
 {[6,23].map(j=><rect key={j} x={j} y="13" width="9" height="16" rx="2" fill="#ffcd7a" opacity={i%3===0?.85:.29}/>)}
 </g>})}</g>)}
 </>
}
function Hands({seat,n,pulse}){
 const [a,b]=roof(seat,n)
 const side=a<500?1:-1
 const left=a-side*36*pulse, right=a+side*(125+25*pulse)
 const y=b-27+24*pulse
 return <g stroke="#562e28" strokeWidth="2" strokeLinejoin="round" pointerEvents="none">
 <defs><linearGradient id="skin" x2="0" y2="1"><stop stopColor="#ffd49d"/><stop offset=".52" stopColor="#eba06a"/><stop offset="1" stopColor="#b65c43"/></linearGradient></defs>
 <path d={`M${a} ${b} L${left} ${y} Q${(left+right)/2} ${y+18} ${right} 448 L${right} 510`} stroke="white" fill="none"/>
 {[1,-1].map((dir,i)=><g key={i} transform={`translate(${i?right:left} ${i?448-15*pulse:y}) scale(${dir*side} 1)`} fill="url(#skin)">
 <path d="M-720 84L-142 -9Q-115 -15 -88 -25Q-61 -36 -37 -26L-4 -12Q5 -7 -4 2L-26 24Q-53 34 -93 28L-720 155Z"/>
 {[0,1,2].map(k=><g key={k} transform={`translate(${-7-k*13} ${4+k*5}) rotate(${i?18+10*pulse:-12})`}><path d="M0 0Q7 6 2 19Q-5 26 -10 17L-14 3Z"/></g>)}
 <path d="M-73 -9Q-47 -8 -31 -13L-2 -7Q9 1 -3 7L-38 6Q-55 20 -78 17" />
 <path d="M-14 -5Q0 -6 0 2L-14 3Z" fill="#ffcfab" strokeWidth="1"/>
 <path d="M-109 -18L-102 28" stroke={i?"#15466e":"#bf3042"} strokeWidth="8"/>
 </g>)}
 </g>
}
export function Sky({s,busy,move,again}){
 const world=useRef<any>(structuredClone(s))
 const pointer=useRef<any>(null),gesture=useRef({at:0,sign:0})
 const [,draw]=useState(0)
 const practice=!s.code
 useEffect(()=>{
   const model=structuredClone(s)
   world.current=model
   const offset=Date.now()-model.clock
   let id,last=0,bot=60
   function frame(t){
     if(t-last>=24){
       last=t
       advance(model,Date.now()-offset)
       if(practice&&model.tick>=bot&&model.turn>=0){
         const [x,y]=model.players[0].xy
         fly(model,1,x+120*Math.cos(bot),y+85)
         bot+=105
       }
       draw(t)
     }
     if(model.turn>=0)id=requestAnimationFrame(frame)
   }
   draw(performance.now())
   id=requestAnimationFrame(frame)
   return ()=>cancelAnimationFrame(id)
 },[s])
 const live=world.current
 const pulse=gesture.current.sign*Math.sin(Math.PI*Math.min(1,(performance.now()-gesture.current.at)/540))
 function point(e){
   const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse())
   return [p.x,p.y]
 }
 const me=live.players[s.seat]
 return <article className="sky">
 <svg viewBox="0 0 1000 500" preserveAspectRatio="none" width="100%" height="100%"
 onPointerDown={e=>{if(me.out||live.turn<0||!e.isPrimary)return;e.currentTarget.setPointerCapture(e.pointerId);pointer.current=point(e)}}
 onPointerCancel={()=>{pointer.current=null}}
 onPointerUp={e=>{
   if(!pointer.current||me.out||live.turn<0||!e.isPrimary)return
   const [x,y]=point(e),dy=y-pointer.current[1]
   pointer.current=null
   const mode=dy>36?'pull':dy< -36?'send':'move'
   gesture.current={at:performance.now(),sign:mode==='pull'?1:mode==='send'?-1:.3}
   fly(live,s.seat,x,y,mode)
   if(!practice)move(x,y,mode)
 }}>
 <Skyline/>
 {live.players.map((p,i)=>{
 const [a,b]=roof(i,live.n)
 if(p.out)return null
 const [x,y]=p.xy
 const color=colors[i]
 return <g key={i}>
 <path d={'M'+(a-12)+' 500v-43h24v43'} fill="#2b2542"/>
 <circle cx={a} cy={b} r="7" fill={color} stroke="white" strokeWidth="2"/>
 {<line x1={a} y1={b} x2={x} y2={y} stroke={color} strokeWidth={i===s.seat?3:2}/>}
 <g transform={'translate('+x+' '+y+') rotate('+(p.vx*.19+5*Math.sin(live.tick/14))+')'}>
 <path d="M0 29q15 16 0 27t4 22" fill="none" stroke={color} strokeWidth="2"><animate attributeName="d" dur="1.7s" repeatCount="indefinite" values="M0 29q15 16 0 27t4 22;M0 29q-13 16 0 27t-7 22;M0 29q15 16 0 27t4 22"/></path>
 <path d="M0 -35L34 -3L0 34L-34 -3Z" fill={color} stroke="#fff6dc" strokeWidth={i===s.seat?4:1}/>
 <path d="M0 -34L0 33L-34 -3Z" fill="#fff" opacity=".23"/>
 <path d="M-33 -3Q0 -30 33 -3M0 -34V34L-11 44H11L0 34" fill="#ffcb53" stroke="#552647" strokeWidth="1.3"/>
 <circle r="12" fill={color}/><text y="6" textAnchor="middle" fontSize="17" fontWeight="bold" fill="white">{i+1}</text>
 </g></g>})}
 {!me.out&&<Hands seat={s.seat} n={s.n} pulse={pulse}/>}
 </svg>
 <div className="pilots">{live.players.map((p,i)=><div key={i} style={{background:colors[i],opacity:p.out?.55:1}}>{i+1} {p.name.slice(0,11)}{i===s.seat&&p.name!=='You'?' • You':''}　{p.out?'OUT':'♦ '+p.lives}</div>)}</div>
 <div className="wind">Wind {live.wind<0?'←':'→'} {Math.abs(live.wind)}</div>
 <div className="flight">{live.tick<live.notice?live.note:me.out?'Spectating':'Tap to steer · ↓ Pull · ↑ Send'} · Cuts {me.wallet}</div>
 {live.turn<0&&(practice||s.turn<0)&&<section><small>KAI PO CHE!</small><h2>{live.players.find(p=>!p.out)?.name} wins</h2>{s.seat===live.players.findIndex(p=>!p.left)?<button onClick={again} disabled={busy}>Fly again</button>:'Waiting for host'}</section>}
 </article>
}

