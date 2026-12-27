import React,{useEffect,useState,useRef} from "react"
import {advance,fly,launchKites,roof,gesture as classify,line} from "./kite"
import "./sky.css"
const colors=["#d92e4a","#1549a4","#00856c","#88389c","#ce5100","#15364d","#bf227e","#736222","#5131c9","#0084ae"]
function fresh(){return launchKites({seat:0,n:2,rev:0,players:["You","Meera"].map(name=>({name,wallet:0}))})}
export function Practice({exit}){
 const [s,set]=useState<any>(fresh)
 return <main className="match"><header><button onClick={exit}>Exit practice</button></header><Sky key={s.rev} s={s} busy={false} move={()=>{}} again={()=>set({...fresh(),rev:s.rev+1})}/></main>
}
const Skyline=React.memo(function Skyline(){
 return <>
 <defs>
 <linearGradient id="sunset" x2="0" y2="1"><stop stopColor="#508ebe"/><stop offset=".46" stopColor="#b6dcdf"/><stop offset=".7" stopColor="#ffe0bc"/><stop offset="1" stopColor="#ed926b"/></linearGradient>
 <radialGradient id="light"><stop stopColor="#fffbd4"/><stop offset="1" stopColor="#ffe5be" stopOpacity="0"/></radialGradient>
 <linearGradient id="terrace" x2=".4" y2="1"><stop stopColor="#ffdfba"/><stop offset="1" stopColor="#997778"/></linearGradient>
 <pattern id="tiles" width="59" height="12" patternUnits="userSpaceOnUse" patternTransform="skewX(-38)"><path d="M0 12V0H59" fill="none" stroke="#463641" opacity=".32"/></pattern>
 </defs>
 <rect x="-250" y="-180" width="1500" height="850" fill="url(#sunset)"/>
 <circle cx="740" cy="284" r="222" fill="url(#light)"/><circle cx="740" cy="284" r="34" fill="#fffadc"/>
 {[10,355,865].map((x,i)=><path key={x} transform={'translate('+x+' '+(149+i*37)+')'} d="M0 0 Q8 -5 25 -6 C30 -17 62 -21 78 -9 Q100 -14 115 -4 L214 0Z" fill="#fff9e8" opacity=".29"/>)}
 {[0,1,2].map(k=><g key={k} opacity={[.29,.57,1][k]}>
 {Array.from({length:[65,38,22][k]},(_,i)=>{
 const w=[22,38,68][k],y=329+k*42+Math.sin(i*23+k*52)*19
 const color=['#dc9880','#73b2bd','#f6d4aa','#c7afa9','#9394b2'][i%5]
 return <g key={i} transform={'translate('+(i*w-190)+' '+y+') scale('+w/60+')'}>
 <rect width="61" height="190" fill={k?color:'#786679'}/>
 <path d="M0 0L14 -8H74L60 0Z" fill="#ffdfb7"/>
 <path d="M0 0L14 -8V153L0 168Z" fill="#29344c" opacity=".61"/>
 <path d="M0 0H60V4H0Z" fill="#fff1d2"/>
 {i%3===1&&<g fill="#394258"><rect x="21" y="-23" width="22" height="20" rx="5"/><path d="M26 -23H38M20 -15H44M20 -10H44" stroke="#606273" strokeWidth="2"/></g>}
 {i%4===2&&<path d="M18 0V-36M8 -27H31M13 -32H28" stroke="#514256" strokeWidth="1.3"/>}
 {i%6===0&&<path d="M18 0Q47 -5 37 -26Q17 -25 18 0L28 -13L13 -17" fill="#dad4cf" stroke="#756279"/>}
 {[11,39].map(j=><g key={j}><rect x={j} y="14" width="12" height="20" fill="#35405a"/><rect x={j} y="48" width="12" height="20" fill="#495066"/><path d={'M'+j+' 14h12v5h-12z'} fill="#1a273d"/></g>)}
 <path d="M2 35H60V40H2Z" fill="#fff0ce"/>
 </g>})}</g>)}
 <g transform="translate(98 357)" fill="#bb7561">
 <path d="M0 62V-5H104V62M-14 50V-62H-2V50M106 50V-62H118V50"/>
 <path d="M8 -6C-11 -48 43 -48 52 -77C58 -51 114 -46 96 -6Z" fill="#f3d6b7" stroke="#b4816b"/>
 <path d="M52 -94V-69M52 -68Q14 -34 30 -6M52 -68Q89 -35 73 -6M52 -68V-6M-18 -51H2M102 -51H122" fill="none" stroke="#906254" strokeWidth="2"/>
 {[8,33,58,83].map(x=><path key={x} transform={'translate('+x+' 9)'} d="M0 29V5Q8 -9 16 5V29Z" fill="#473947"/>)}
 </g>
 <path d="M-220 461H1220V620H-220Z" fill="url(#terrace)"/>
 <path d="M-220 461H1220V620H-220Z" fill="url(#tiles)"/>
 <path d="M-220 444H1220V466H-220Z" fill="#95665b" stroke="#ffd7ad" strokeWidth="4"/>
 </>
})
function Pilot({a,b,color,t}){
 return <g transform={'translate('+a+' '+b+')'}>
 <path d="M-36 32L-23 24H34L25 32Z" fill="#ffdeb6"/><path d="M-36 32H25V90H-36Z" fill="#76969c"/><path d="M25 32L34 24V90H25" fill="#364757"/>
 <ellipse cx="-6" cy="29" rx="16" ry="2.5" fill="#222238" opacity=".42"/>
 <path d="M-14 14L-17 28M-6 14L-3 28" stroke="#703c2b" strokeWidth="4"/>
 <path d="M-18 10H-3V21H-9L-11 16L-13 21H-18Z" fill="#222a42"/>
 <circle cx="-11" cy="-10" r="6" fill="#844931"/><path d="M-17 -9Q-20 -19 -9 -17Q-2 -16 -5 -9L-11 -7Z" fill="#261f29"/>
 <path d="M-17 13L-19 -2Q-12 -8 -4 -3L-3 13Z" fill={color}/>
 <path d={'M-17 0l-4 7 9 '+Math.sin(t/6)*3+'M-5 0L-3 5L0 0'} stroke="#87432b" strokeWidth="3.5" strokeLinecap="round" fill="none"/>
 </g>
}
function Hands({seat,n,pulse,swap}){
 const [a,b]=[seat,447]
 const side=a<500?1:-1
 const left=a-side*(18+(swap?52:23)*pulse), right=a+side*(130-(swap?22:52)*pulse)
 const y=b-14+25*pulse
 return <g stroke="#562e28" strokeWidth="2" strokeLinejoin="round" pointerEvents="none">
 <defs><linearGradient id="skin" x2="0" y2="1"><stop stopColor="#ffd49d"/><stop offset=".52" stopColor="#eba06a"/><stop offset="1" stopColor="#b65c43"/></linearGradient></defs>
 <path d={`M${left} ${y} Q${(left+right)/2} ${y+18} ${right} ${470-20*pulse} L${right} 540`} stroke="white" fill="none"/>
 {[1,-1].map((dir,i)=><g key={i} transform={`translate(${i?right:left} ${i?470-20*pulse:y}) scale(${dir*side} 1)`} fill="url(#skin)">
 <path d="M-720 84L-142 -9Q-115 -15 -88 -25Q-61 -36 -37 -26L-4 -12Q5 -7 -4 2L-26 24Q-53 34 -93 28L-720 155Z"/>
 {[0,1,2].map(k=><g key={k} transform={`translate(${-7-k*13} ${4+k*5}) rotate(${i?16+32*pulse:-12-16*pulse})`}><path d="M0 0Q7 6 2 19Q-5 26 -10 17L-14 3Z"/></g>)}
 <path d="M-73 -9Q-47 -8 -31 -13L-2 -7Q9 1 -3 7L-38 6Q-55 20 -78 17" />
 <path d="M-14 -5Q0 -6 0 2L-14 3Z" fill="#ffcfab" strokeWidth="1"/>
 <path d="M-109 -18L-102 28" stroke={i?"#15466e":"#bf3042"} strokeWidth="8"/>
 </g>)}
 </g>
}
export function Sky({s,busy,move,again}){
 const world=useRef<any>(structuredClone(s))
 const pointer=useRef<any>(null),gesture=useRef({at:0,sign:0,swap:false})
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
         fly(model,1,x,y,bot%4===0?"move":bot%3===0?"pull":"send")
         bot+=37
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
 const zoom=1.06+(400-(me.depth??280))*.00036
 const cx=500+(me.xy[0]-500)*.19, cy=250+(me.xy[1]-210)*.14
 const grip=500+(roof(s.seat,s.n)[0]-cx)*zoom
 const cut=live.cut, age=cut?live.tick-cut.at:999
 return <article className="sky">
 <svg viewBox="0 0 1000 500" preserveAspectRatio="none" width="100%" height="100%"
 onPointerDown={e=>{if(me.out||live.turn<0||!e.isPrimary)return;e.currentTarget.setPointerCapture(e.pointerId);pointer.current=[...point(e),performance.now()]}}
 onPointerCancel={()=>{pointer.current=null}}
 onPointerUp={e=>{
   if(!pointer.current||me.out||live.turn<0||!e.isPrimary)return
   const [x,y]=point(e),dy=y-pointer.current[1]
   const mode=classify(x-pointer.current[0],dy,performance.now()-pointer.current[2])
   pointer.current=null
   gesture.current={at:performance.now(),swap:!gesture.current.swap,sign:mode==='pull'?1:mode==='send'?-.8:mode==='jerk'?1.4:.36}
   fly(live,s.seat,x,y,mode)
   if(!practice)move(x,y,mode)
 }}>
 <g transform={`translate(500 250) scale(${zoom}) translate(${-cx} ${-cy})`}>
 <Skyline/>
 {live.players.map((p,i)=>{
 const [a,b]=roof(i,live.n)
 if(p.out)return null
 const [x,y]=p.xy
 const color=colors[i]
 return <g key={i}>
 {i!==s.seat&&<Pilot a={a} b={b} color={color} t={live.tick}/>}
 <polyline points={line(p,i,live.n).join(' ')} stroke={color} fill="none" strokeWidth={i===s.seat?1.9:1.15}/>
 <g transform={`translate(${x} ${y}) scale(${260/(155+(p.depth??280))})`}>
 <g transform={`rotate(${(p.heading??0)*57.296})`}>
 <path d="M0 29q15 16 0 27t4 22" fill="none" stroke={color} strokeWidth="2"><animate attributeName="d" dur="1.7s" repeatCount="indefinite" values="M0 29q15 16 0 27t4 22;M0 29q-13 16 0 27t-7 22;M0 29q15 16 0 27t4 22"/></path>
 <path d="M0 -35L34 -3L0 34L-34 -3Z" fill={color} stroke="#fff6dc" strokeWidth={i===s.seat?4:1}/>
 <path d="M0 -34L0 33L-34 -3Z" fill="#fff" opacity=".23"/>
 <path d="M-33 -3Q0 -30 33 -3M0 -34V34L-11 44H11L0 34" fill="#ffcb53" stroke="#552647" strokeWidth="1.3"/>
 </g><circle r="12" fill={color}/><text y="6" textAnchor="middle" fontSize="17" fontWeight="bold" fill="white">{i+1}</text>
 </g></g>})}
 {age<40&&<g><circle cx={cut.hit[0]} cy={cut.hit[1]} r={age+3} stroke="white" fill="none" opacity={1-age/40}/>
 <path transform={`translate(${cut.xy[0]+age} ${cut.xy[1]+age*age*.16}) rotate(${age*13})`} d="M0 -20L19 0L0 20L-19 0Z" fill={colors[cut.index]} opacity={1-age/40}/></g>}
 </g>
 {!me.out&&<>
 <line x1={grip-(grip<500?1:-1)*(18+(gesture.current.swap?52:23)*pulse)} y1={433+25*pulse} x2={500+(roof(s.seat,s.n)[0]-cx)*zoom} y2={250+(roof(s.seat,s.n)[1]-cy)*zoom} stroke="#fff4da" strokeWidth="1.6"/>
 <Hands seat={grip} n={s.n} pulse={pulse} swap={gesture.current.swap}/></>}
 </svg>
 <div className="pilots">{live.players.map((p,i)=><div key={i} style={{background:colors[i],opacity:p.out?.55:1}}>{i+1} {p.name.slice(0,11)}{i===s.seat&&p.name!=='You'?' • You':''}　{p.out?'OUT':'♦ '+p.lives}</div>)}</div>
 <div className="wind">Wind {live.wind<0?'←':'→'} {Math.abs(live.wind)}</div>
 <div className="flight">{live.tick<live.notice?live.note:me.out?'Spectating':me.until>live.tick?({move:'Turn',pull:'Kheench',send:'Dheel',jerk:'Jhatka',release:'Fast release'}[me.action]):'Tap to turn · Hold for jhatka · ↓ Pull · ↑ Dheel'} · Cuts {me.wallet}</div>
 {live.turn<0&&(practice||s.turn<0)&&<section><small>KAI PO CHE!</small><h2>{live.players.find(p=>!p.out)?.name} wins</h2>{s.seat===live.players.findIndex(p=>!p.left)?<button onClick={again} disabled={busy}>Fly again</button>:'Waiting for host'}</section>}
 </article>
}

