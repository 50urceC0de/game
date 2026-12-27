import React,{useEffect,useState,useRef} from "react"
import {destination,fly,launchKites,roof} from "./kite"
import "./sky.css"
const colors=["#d92e4a","#1549a4","#00856c","#88389c","#ce5100","#15364d","#bf227e","#736222","#5131c9","#0084ae"]
function fresh(){return launchKites({seat:0,n:2,rev:0,players:["You","Meera"].map(name=>({name,wallet:0}))})}
export function Practice({exit}){
 const [s,set]=useState<any>(fresh)
 function move(x,y){
   const next=structuredClone(s)
   fly(next,s.turn,x,y)
   next.rev++
   set(next)
 }
 useEffect(()=>{
   if(s.turn!==1)return
   const timer=setTimeout(()=>{
     const [x,y]=s.players[0].xy
     const side=s.players[1].xy[0]>x?-1:1
     move(x+side*135-s.wind,y+50+Math.sin(s.rev)*90)
   },1500)
   return ()=>clearTimeout(timer)
 },[s])
 return <main className="match"><header><button onClick={exit}>Exit practice</button></header><Sky s={s} busy={false} move={move} again={()=>set(fresh())}/></main>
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
export function Sky({s,busy,move,again}){
 const [aim,setAim]=useState<any>(null),[progress,setProgress]=useState(1)
 const pointer=useRef<number|null>(null)
 const f=s.flight
 useEffect(()=>{
   pointer.current=null;setAim(null)
   if(!f){setProgress(1);return}
   const start=performance.now()
   let id
   function tick(t){const v=Math.min(1,Math.max(0,(t-start)/850));setProgress(v);if(v<1)id=requestAnimationFrame(tick)}
   tick(start)
   return ()=>cancelAnimationFrame(id)
 },[s.rev])
 const playing=progress<1&&f
 const mine=s.turn===s.seat&&!busy&&!playing
 function point(e){
   const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse())
   return [p.x,p.y]
 }
 const me=s.players[s.seat]
 const end=aim&&mine?destination(s,s.seat,...aim):null
 return <article className="sky">
 <svg viewBox="0 0 1000 500" preserveAspectRatio="none" width="100%" height="100%"
 onPointerDown={e=>{if(!mine||!e.isPrimary)return;e.currentTarget.setPointerCapture(e.pointerId);pointer.current=e.pointerId;setAim(point(e))}}
 onPointerMove={e=>{if(pointer.current===e.pointerId)setAim(point(e))}}
 onPointerCancel={()=>{pointer.current=null;setAim(null)}}
 onPointerUp={e=>{if(mine&&pointer.current===e.pointerId){const [x,y]=point(e);pointer.current=null;setAim(null);move(x,y)}}}>
 <Skyline/>
 {s.players.map((p,i)=>{
 const [a,b]=roof(i,s.n)
 const falling=playing&&f.hit===i&&progress>f.first*.7
 const t=playing&&i===f.i?Math.min(1,progress/.7):1
 const [x,y]=t<1?f.from.map((v,k)=>v+(f.to[k]-v)*t):p.xy
 if(p.out&&!(playing&&f.hit===i))return null
 const color=colors[i]
 return <g key={i}>
 <path d={'M'+(a-12)+' 500v-43h24v43'} fill="#2b2542"/>
 <circle cx={a} cy={b} r="7" fill={color} stroke="white" strokeWidth="2"/>
 {!falling&&<line x1={a} y1={b} x2={x} y2={y} stroke={color} strokeWidth={i===s.seat?3:2}/>}
 <g transform={'translate('+x+' '+(y+(falling?(progress-f.first*.7)*210:0))+') rotate('+(falling?progress*360:(x-a)*.04)+')'}>
 <path d="M0 29q15 16 0 27t4 22" fill="none" stroke={color} strokeWidth="2"><animate attributeName="d" dur="1.7s" repeatCount="indefinite" values="M0 29q15 16 0 27t4 22;M0 29q-13 16 0 27t-7 22;M0 29q15 16 0 27t4 22"/></path>
 <path d="M0 -35L34 -3L0 34L-34 -3Z" fill={color} stroke="#fff6dc" strokeWidth={i===s.turn?4:1}/>
 <path d="M0 -34L0 33L-34 -3Z" fill="#fff" opacity=".23"/>
 <path d="M-33 -3Q0 -30 33 -3M0 -34V34L-11 44H11L0 34" fill="#ffcb53" stroke="#552647" strokeWidth="1.3"/>
 <circle r="12" fill={color}/><text y="6" textAnchor="middle" fontSize="17" fontWeight="bold" fill="white">{i+1}</text>
 </g></g>})}
 {end&&<g stroke="white" strokeWidth="3" fill="none"><line x1={me.xy[0]} y1={me.xy[1]} x2={end[0]} y2={end[1]} strokeDasharray="7 6"/><circle cx={end[0]} cy={end[1]} r="12"/></g>}
 </svg>
 <div className="pilots">{s.players.map((p,i)=><div key={i} style={{background:colors[i],opacity:p.out?.55:1}}>{i+1} {p.name.slice(0,11)}{i===s.seat&&p.name!=='You'?' • You':''}　{p.out?'OUT':'♦ '+p.lives}</div>)}</div>
 <div className="wind">Wind {s.wind<0?'←':'→'} {Math.abs(s.wind)}</div>
 <div className="flight">{playing?s.note:mine?'Your turn · Drag to aim, release to fly':s.turn>=0?s.players[s.turn].name+' is flying':s.note}<br/>{playing||s.turn<0?'':s.note}</div>
 {s.turn<0&&!playing&&<section><small>KAI PO CHE!</small><h2>{s.players.find(p=>!p.out)?.name} wins</h2>{s.seat===s.players.findIndex(p=>!p.left)?<button onClick={again} disabled={busy}>Fly again</button>:'Waiting for host'}</section>}
 </article>
}
