import {checkpoint} from './reload.js'
import {observer,stopReaction} from './reactions'
import {dress,paints} from './gear'
import React,{useEffect,useState,useRef} from "react"
import {advance,fly,practiceMatch,kiteInput,predictKite} from "./kite"
import "./sky.css"
import {arena} from "./rooftops"
const defaults=["#d92e4a","#1549a4","#00856c","#88389c","#ce5100","#15364d","#bf227e","#736222","#5131c9","#0084ae"]
export function Practice({exit,n,asset,initial=null}){
 const [s,set]=useState<any>(()=>initial||dress(practiceMatch(n),asset))
 return <main className="match"><header><button onClick={exit}>Exit practice</button></header><Sky key={s.rev} savePractice s={s} busy={false} move={()=>{}} again={()=>set({...dress(practiceMatch(n),asset),rev:s.rev+1})}/></main>
}
export function Sky({s,busy,move,again,savePractice=false}){
 const colors=s.players.map((p,i)=>paints[p.asset]??defaults[i])
 const world=useRef<any>(null)
 if(!world.current)world.current=structuredClone(s)
 useEffect(()=>savePractice?checkpoint('practice:kite',()=>world.current):undefined,[savePractice])
 const pending=useRef<any[]>([])
 const pointer=useRef(new Map()),gesture=useRef({at:0,sign:0,swap:false})
 const [stamp,draw]=useState(0)
 const ended=useRef(0)
 const canvas=useRef<HTMLCanvasElement>(null),view=useRef<any>(null)
 const [failed,fail]=useState(false)
 useEffect(()=>{
   const el=canvas.current!
   const lost=()=>fail(true)
   el.addEventListener("webglcontextlost",lost)
   try{view.current=arena(el,s,colors)}
   catch(err){console.error(err);fail(true)}
   return ()=>{el.removeEventListener("webglcontextlost",lost);view.current?.dispose()}
 },[s.n,s.seat])
 const practice=!s.code
 const offset=useRef(0)
 useEffect(()=>{
   world.current=structuredClone(s)
   if(!practice)pending.current=predictKite(world.current,pending.current,performance.now())
   offset.current=s.offset??(s.clock-Date.now())
 },[s])
 useEffect(()=>{
   let id,last=0,hud=0
   function frame(t){
     const model=world.current
     if(t-last>=15){
       last=t
       advance(model,Date.now()+offset.current)
       view.current?.paint(model,gesture.current)
       if(model.turn<0){if(!ended.current)ended.current=t}else ended.current=0
       if(t-hud>=90){hud=t;draw(t)}
     }
     id=requestAnimationFrame(frame)
   }
   id=requestAnimationFrame(frame)
   return ()=>cancelAnimationFrame(id)
 },[s.n,s.seat])
 const live=world.current
 function point(e){
   const rect=e.currentTarget.getBoundingClientRect()
   return matchMedia("(pointer: coarse) and (orientation: portrait)").matches && rect.height>rect.width
    ?[e.clientY-rect.top,rect.right-e.clientX,rect.height]:[e.clientX-rect.left,e.clientY-rect.top,rect.width]
 }
 const me=live.players[s.seat]
 const sound=useRef(observer('kite')).current
 useEffect(()=>{if(practice)sound({lives:me.lives,wallet:me.wallet,win:live.turn<0&&!me.out})},[me.lives,me.wallet,live.turn])
 useEffect(()=>stopReaction,[])
 return <article className="sky">
 <canvas ref={canvas} style={{position:'absolute',inset:0,width:'100%',height:'100%',touchAction:'none'}}
 onPointerDown={e=>{if(me.out||live.turn<0||e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);pointer.current.set(e.pointerId,{start:point(e),at:performance.now()})}}
 onPointerCancel={e=>pointer.current.delete(e.pointerId)}
 onPointerUp={e=>{
   const down=pointer.current.get(e.pointerId)
   pointer.current.delete(e.pointerId)
   if(!down||me.out||live.turn<0)return
   const [x,y]=point(e),[sx,sy,width]=down.start
   const mode=kiteInput(x-sx,y-sy,performance.now()-down.at,sx,width)
   gesture.current={at:performance.now(),swap:mode==='left'?false:mode==='right'?true:!gesture.current.swap,sign:mode==='pull'?1:mode==='send'?-.8:mode==='jerk'?1.4:.36}
   if(world.current.turn<0||world.current.players[s.seat].out)return
   fly(world.current,s.seat,x,y,mode)
   if(!practice){
    const p=world.current.players[s.seat]
    pending.current.push({mode,count:p.inputCount,lives:p.lives,at:performance.now()})
    move(x,y,mode)
   }
 }}/>
 {failed&&<section><h2>WebGL 2 unavailable</h2><p>Enable hardware acceleration or try another browser.</p><button onClick={()=>location.reload()}>Retry</button></section>}
 <div className="pilots">{live.players.map((p,i)=><div key={i} style={{background:colors[i],opacity:p.out?.55:1}}>{i+1} {p.name.slice(0,11)}{i===s.seat&&p.name!=='You'?' • You':''}　{p.out?'OUT':'♦ '+p.lives}</div>)}</div>
 <div className="wind">Wind {live.wind<0?'←':'→'} {Math.abs(live.wind)}</div>
 <div className="flight">{live.tick<live.notice?live.note:me.out?'Spectating':me.until>live.tick?({turn:me.side<0?'← 10°':'10° →',move:'Turn',pull:'Kheench',send:'Dheel',jerk:'Jhatka',release:'Fast release'}[me.action]):'Tap left/right 10° · Hold for jhatka · ↓ Pull · ↑ Dheel'} · Cuts {me.wallet}</div>
 {live.turn<0&&(!live.cut||ended.current&&stamp-ended.current>1650)&&(practice||s.turn<0)&&<section><small>KAI PO CHE!</small><h2>{live.players.find(p=>!p.out)?.name} wins</h2>{s.seat===live.players.findIndex(p=>!p.left)?<button onClick={again} disabled={busy}>Fly again</button>:'Waiting for host'}</section>}
 </article>
}

