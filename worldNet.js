export const heading=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function connectWorld(profile,onUpdate,voice=null,previous=null){
 const token=previous?.token||crypto.randomUUID()
 let sleeping=false,active=false,seq=previous?.seq||0,inFlight=false
 const actions=[]
 let locked=0
 let cached=null
 let position=previous?.position||{x:0,z:9,a:0,j:0},closed=false,timer,errors=0,last='',idle=0
 const payload=()=>JSON.stringify({...profile,...position,token,voice:voice?.packet(),replayAt:cached?.arena?.replay?.at,command:actions[0]})
 function deliver(state){
  try{onUpdate(state)}catch(err){console.error('World rendering failed',err)}
 }
 async function tick(){
  if(closed||inFlight)return
  inFlight=true; sleeping=false
  const start=performance.now(),body=payload()
  locked=actions[0]?.seq||0
  try{
   const r=await fetch('/api/world',{method:'POST',headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(8500)})
   if(!r.ok)throw Error()
   const state=await r.json()
   if(closed){inFlight=false;return}
   const {command,voice:sent}=JSON.parse(body)
   if(command&&actions[0]?.seq===command.seq&&!(command.game?state.arenaError:state.fairError))actions.shift()
   if(state.arenaError&&cached?.world===state.world)state.arena=cached.arena
   if(state.arena?.replay&&!state.arena.replay.frames){
    const old=cached?.arena
    state.arena.replay=old?.game===state.arena.game&&old?.replay?.at===state.arena.replay.at?old.replay:null
   }
   if(state.arena)state.arena.lag=Math.min(250,(performance.now()-start)/2)
   try{voice?.sync(state,position,sent?.id)}catch{voice?.stop("Retry mic")}
   cached=state
   if(state.fair)state.fair.lag=Math.min(350,(performance.now()-start)/2)
   active=!!state.arena
   errors=0;deliver(state)
   idle=last===body?idle+1:0;last=body
  }catch{
   if(closed){inFlight=false;return}
   voice?.stop();errors++;if(errors>=2||!cached)deliver({...cached,peers:cached?.peers||[],retry:true})
  }
  inFlight=false
  const delay=errors?Math.min(5000,500*2**errors):document.hidden?4000:actions.length?0:active?(cached?.arena?.seat>=0?180:350):idle>6?550:200
  sleeping=!errors&&idle>6&&!document.hidden
  timer=setTimeout(tick,Math.max(15,delay-(performance.now()-start)))
 }
 function leave(){
  if(closed)return
  voice?.stop();closed=true;clearTimeout(timer)
  navigator.sendBeacon?.('/api/world',new Blob([JSON.stringify({token,leave:true})],{type:'application/json'}))
 }
 function resume(){closed=false;wake()}
 function wake(){if(document.hidden)voice?.stop();if(!closed&&!inFlight&&!document.hidden){clearTimeout(timer);idle=0;tick()}}
 window.addEventListener('online',wake);document.addEventListener('visibilitychange',wake)
 // The server retains presence during a quick refresh. Explicit Exit still releases it.
 function suspend(){voice?.stop();closed=true;clearTimeout(timer)}
 window.addEventListener('pagehide',suspend);window.addEventListener('pageshow',resume)
 tick()
 return {snapshot:()=>({token,seq,position}),act(cmd){
  if(closed)return
  const tail=actions.at(-1)
  if(cmd.game==='kite'&&['left','right'].includes(cmd.op)){
   const merge=tail?.game==='kite'&&tail.round===cmd.round&&tail.seq!==locked&&tail.turns?.length<12
   cmd={...cmd,turns:merge?[...tail.turns,cmd.op]:[cmd.op]}
   if(merge)actions.pop()
  }
  if(cmd.game==='fight'&&Array.isArray(cmd.attacks)&&tail?.game==='fight'&&Array.isArray(tail.attacks)&&tail.round===cmd.round&&tail.seq!==locked){
   cmd={...cmd,attacks:[...tail.attacks,...cmd.attacks].slice(0,5)}
   actions.pop()
  }
  if(cmd.op==='push'&&Array.isArray(cmd.taps)&&tail?.op==='push'&&tail.game===cmd.game&&tail.round===cmd.round&&tail.seq!==locked&&Array.isArray(tail.taps)){
   cmd={...cmd,taps:[...new Set([...tail.taps,...cmd.taps])].slice(-16)}
   actions.pop()
  }
  if(cmd.op==='leave')actions.splice(actions[0]?.seq===locked?1:0)
  else if(!cmd.attacks&&cmd.game==='fight'&&['move','block'].includes(cmd.op)&&actions.length>Number(inFlight)&&['move','block'].includes(actions.at(-1).op))actions.pop()
  else if(actions.length>=5)return
  actions.push({...cmd,seq:++seq})
  if(!inFlight){clearTimeout(timer);tick()}
 },move(x,z,a,j,food){
  const round=n=>Math.round(n*100)/100
  const previous=position
  position={x:round(x),z:round(z),a:round(heading(a)),j:round(j),food}
  voice?.move(position)
  if(sleeping&&(previous.x!==position.x||previous.z!==position.z||previous.j!==position.j||previous.food?.phase!==food?.phase)){clearTimeout(timer);idle=0;tick()}
 },close(){
  window.removeEventListener('online',wake);document.removeEventListener('visibilitychange',wake)
  window.removeEventListener('pagehide',suspend);window.removeEventListener('pageshow',resume);leave()
 }}
}
