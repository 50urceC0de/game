import {grid,handoff,blend} from './beatMix.js'
import {clips,audioPath,playlists} from './reactionClips.js'
export {clips}
let ctx,source,until=0,generation=0
const buffers=new Map()
const muted=()=>localStorage.reactionsOff==='1'||(document.querySelector('.world')&&localStorage.melaMuted==='1')
// Draw each option once per event before refilling. Avoid back-to-back
// repeats even when two events share the same dialogue.
export function shufflePicker(random=Math.random){
 const bags=new Map()
 let last
 return function pickNext(event){
  let bag=bags.get(event)
  if(!bag?.length){
   bag=[...new Set(clips[event])]
   bags.set(event,bag)
  }
  const choices=bag.filter(name=>name!==last)
  if(!choices.length){bag.length=0;return pickNext(event)}
  last=choices[Math.floor(random()*choices.length)]
  bag.splice(bag.indexOf(last),1)
  return last
 }
}
const pick=shufflePicker()

// Find the first audible syllable and level only the excerpt that will play.
export function excerpt(buffer){
 const rate=buffer.sampleRate,pcm=buffer.getChannelData(0)
 let start=0
 while(start<pcm.length&&Math.abs(pcm[start])<.025)start++
 start=Math.max(0,start-Math.floor(.04*rate))
 const end=Math.min(pcm.length,start+Math.floor(rate*3.5))
 let energy=0,peak=0
 for(let i=start;i<end;i++){
  peak=Math.max(peak,Math.abs(pcm[i]))
  energy+=pcm[i]*pcm[i]
 }
 const rms=Math.sqrt(energy/Math.max(1,end-start))
 return {buffer,start:start/rate,duration:(end-start)/rate,level:Math.min(.8,.34/peak,.059/rms)}
}
function unlock(){
 try{
  ctx??=new AudioContext()
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }catch{}
}
if(typeof document!=='undefined'){
 for(const event of ['pointerdown','keydown','touchend'])document.addEventListener(event,unlock,{passive:true})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopReaction()})
}
export function stopReaction(){
 generation++
 source?.stop()
 source=null
}
export function reactTo(event,assigned,delay=0){
 if(!ctx||!clips[event]||document.hidden||muted())return
 const t=performance.now()
 if(!assigned&&t<until&&event!=='win')return
 stopReaction()
 const ticket=generation,name=assigned||pick(event)
 until=t+5500
 if(!buffers.has(name)&&buffers.size>=8)buffers.delete(buffers.keys().next().value)
 if(!buffers.has(name))buffers.set(name,fetch(audioPath(name))
  .then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data)).then(excerpt))
 buffers.get(name).then(({buffer,start,duration,level})=>{
  if(generation!==ticket||document.hidden||performance.now()-t>1800||muted())return
  source=ctx.createBufferSource()
  const gain=ctx.createGain()
  gain.gain.value=level
  const when=ctx.currentTime+Math.max(0,delay-(performance.now()-t))/1000
  gain.gain.setTargetAtTime(0,when+Math.max(0,duration-.14),.04)
  source.buffer=buffer;source.connect(gain);gain.connect(ctx.destination)
  source.start(when,start,duration)
 }).catch(()=>buffers.delete(name))
}
// Observe local outcomes, not polling frequency. The first snapshot is silent.
export function cue(game,prev,p){
 if(!prev||!p)return
 if(p.win&&!prev.win)return 'win'
 if(game==='fight'&&p.hp<prev.hp)return p.hp?'hit':'out'
 if(game==='kite'&&p.lives<prev.lives)return 'cut'
 if(game==='gilli'&&p.catches>prev.catches)return 'catch'
 if(p.wallet>prev.wallet)return 'shot'
 if(game==='kancha'&&p.until!==prev.until&&p.mine&&p.until)return 'miss'
 if(game==='gilli'&&p.missed&&!prev.missed)return 'miss'
 if(p.d>5&&p.rank>prev.rank)return 'overtaken'
 if(p.d>5&&p.rank<prev.rank)return game==='cycle'?'pass':'splash'
}
export function observer(game){
 let previous
 return state=>{
  const event=cue(game,previous,state)
  previous=state
  if(event)reactTo(event)
 }
}

// Repeated snapshots and reconnects must not replay a line.
export function listener(play=reactTo){
 let last
 return (line,now)=>{
  if(!line||line.id===last||!Number.isFinite(line.at))return
  const name=line.name
  if(!Object.hasOwn(clips,line.event)||typeof name!=='string'||!clips[line.event].includes(name))return
  last=line.id
  const delay=line.at-now
  if(delay>=-1000&&delay<=1500)play(line.event,name,Math.max(0,delay))
 }
}

// Share the context unlocked on the first gesture, including mobile Safari.

// Cache decoding across short stops and transitions between the town and the fair.
const gaitBuffers=new Map()
const gaitVolume={walk:.045,run:.024}
function decode(name,signal){
 return fetch(audioPath(name),{signal}).then(r=>{
  if(!r.ok)throw Error('Audio unavailable')
  return r.arrayBuffer()
 }).then(data=>ctx.decodeAudioData(data))
}
function gaitBuffer(name){
 if(!gaitBuffers.has(name))gaitBuffers.set(name,decode(name).catch(error=>{
  gaitBuffers.delete(name)
  throw error
 }))
 return gaitBuffers.get(name)
}
export function soundtrack(scene,danger=()=>false,walking=false){
 let current,deck,next,pending,closed=false,retry=0,bus,foot,gait=null,loading=null
 let quiet=false,footRetry=0
 const last=new Map()
 function silence(track,duration){
  if(!track)return
  const t=ctx.currentTime,param=track.gain.gain
  const level=param.value
  param.cancelScheduledValues(t)
  param.setValueAtTime(level,t)
  param.linearRampToValueAtTime(0,t+duration)
  track.node.stop(t+duration)
 }
 function stop(){
  pending?.abort();pending=null;loading=null
  silence(deck,.12);silence(next,.12);silence(foot,.015)
  deck=next=foot=null
  if(bus){
   const old=bus
   setTimeout(()=>old.disconnect(),220)
   bus=null
  }
 }
 function levels(){
  if(!bus)return
  quiet=performance.now()<until
  const volume=current==='fair'?.085:.115
  const duck=foot?(foot.key==='run'?.075:.16):1
  bus.gain.setTargetAtTime(volume*duck*(quiet?.25:1),ctx.currentTime,foot?.038:.105)
  if(foot)foot.gain.gain.setTargetAtTime(gaitVolume[foot.key]*(quiet?.25:1),ctx.currentTime,.018)
 }
 function movement(){
  if(!gait){
   loading=null
   if(foot){silence(foot,.015);foot=null;levels()}
   return
  }
  if(foot?.key===gait||loading?.key===gait||performance.now()<footRetry)return
  const job=loading={key:gait}
  gaitBuffer(playlists[gait][0]).then(buffer=>{
   if(loading!==job||closed||gait!==job.key||!bus||document.hidden||muted())return
   const node=ctx.createBufferSource(),gain=ctx.createGain()
   node.buffer=buffer;node.loop=true
   gain.gain.value=0
   node.connect(gain);gain.connect(ctx.destination)
   node.onended=()=>{node.disconnect();gain.disconnect()}
   silence(foot,.05)
   foot={key:gait,node,gain}
   node.start();levels()
  }).catch(()=>{if(loading===job)footRetry=performance.now()+1500})
   .finally(()=>{if(loading===job)loading=null})
 }
 function tick(){
  if(closed)return
  const key=document.hidden||muted()?null:scene()
  if(key!==current){
   stop();current=key;retry=0
  }
  const pool=playlists[key]
  if(!pool||!ctx||ctx.state!=='running')return
  if(!bus){
   bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination)
   levels()
  }
  movement()
  if(quiet!==(performance.now()<until))levels()
  const t=ctx.currentTime
  if(next&&t>=next.at+next.fade){deck=next;next=null}
  if(next||pending||performance.now()<retry)return
  // Load the next song before the current one ends, without keeping the whole playlist in RAM.
  if(deck&&deck.end-t>5)return
  const choices=pool.filter(n=>n!==(deck?.name||last.get(key)))
  const name=choices[Math.floor(Math.random()*choices.length)]||pool[0]
  const job=pending=new AbortController()
  decode(name,job.signal).then(buffer=>{
   if(closed||pending!==job||document.hidden||muted())return
   const now=ctx.currentTime
   if(deck?.end<=now)deck=null
   const meta=grid(name),duration=buffer.duration-meta.offset
   const plan=handoff(deck,name,now,duration,key==='fight'&&danger()?1.085:1)
   const node=ctx.createBufferSource(),gain=ctx.createGain(),level=ctx.createGain()
   const track={...meta,...plan,node,gain,name,end:plan.at+duration/plan.rate}
   node.buffer=buffer;node.playbackRate.value=plan.rate
   level.gain.value=track.level;gain.gain.value=0
   node.connect(level);level.connect(gain);gain.connect(bus)
   node.onended=()=>{node.disconnect();level.disconnect();gain.disconnect()}
   blend(gain.gain,plan.at,plan.fade,true)
   node.start(plan.at,meta.offset)
   if(deck){
    blend(deck.gain.gain,plan.at,plan.fade,false)
    deck.node.stop(plan.at+plan.fade)
    next=track
   }else deck=track
   last.set(key,name)
  }).catch(()=>{if(job===pending)retry=performance.now()+1200})
   .finally(()=>{if(job===pending)pending=null})
 }
 if(walking&&ctx)for(const key of ['walk','run'])gaitBuffer(playlists[key][0]).catch(()=>{})
 const timer=setInterval(tick,120)
 document.addEventListener('visibilitychange',tick)
 tick()
 const close=()=>{
  closed=true;clearInterval(timer)
  document.removeEventListener('visibilitychange',tick)
  stop()
 }
 close.gait=mode=>{
  if(walking&&!closed&&gait!==mode){gait=mode;tick()}
 }
 return close
}
export function boutMusic(){
 let active=false,low=false
 const close=soundtrack(()=>active?'fight':null,()=>low)
 return {update(g,started){active=started&&g.winner===null;low=g.people.some(p=>p.hp>0&&p.hp<=25)},close}
}
