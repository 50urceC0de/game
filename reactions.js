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
 let gait=null
 let current,track,pending,closed=false,retry=0
 const last=new Map()
 function fade(){
  if(!track)return
  const {node,gain}=track
  const end=ctx.currentTime+(node.loop?.015:.14)
  gain.gain.cancelScheduledValues(ctx.currentTime)
  gain.gain.setValueAtTime(gain.gain.value,ctx.currentTime)
  gain.gain.linearRampToValueAtTime(0,end)
  node.stop(end)
  track=null
 }
 function tick(){
  if(closed)return
  const key=document.hidden||muted()?null:gait||scene()
  if(key!==current){
   current=key
   pending?.abort()
   pending=null
   fade()
   retry=0
  }
  const pool=playlists[key]
  if(!pool||!ctx||ctx.state!=='running')return
  const now=performance.now()
  if(track){
   if(key==='fight')track.node.playbackRate.setTargetAtTime(danger()?1.085:1,ctx.currentTime,.35)
   const volume=gaitVolume[key]??(key==='fair'?.085:.115)
   track.gain.gain.setTargetAtTime(volume*(now<until?.25:1),ctx.currentTime,.13)
   return
  }
  if(pending||now<retry)return
  const options=pool.filter(x=>x!==last.get(key))
  const name=options[Math.floor(Math.random()*options.length)]||pool[0]
  const request=pending=new AbortController()
  last.set(key,name)
  const loop=key==='walk'||key==='run'
  const decoded=loop?gaitBuffer(name):decode(name,request.signal)
  decoded.then(buffer=>{
   if(closed||request!==pending)return
   const node=ctx.createBufferSource(),gain=ctx.createGain()
   node.buffer=buffer
   node.loop=loop
   gain.gain.value=0
   if(node.loop)gain.gain.setTargetAtTime(gaitVolume[key]*(performance.now()<until?.25:1),ctx.currentTime,.004)
   node.connect(gain);gain.connect(ctx.destination)
   node.onended=()=>{
    node.disconnect();gain.disconnect()
    if(track?.node===node)track=null
   }
   node.start()
   track={node,gain}
  }).catch(()=>{if(request===pending)retry=performance.now()+1600})
    .finally(()=>{if(request===pending)pending=null})
 }
 if(walking&&ctx){
  for(const key of ['walk','run'])gaitBuffer(playlists[key][0]).catch(()=>{})
 }
 const timer=setInterval(tick,120)
 document.addEventListener('visibilitychange',tick)
 tick()
 const close=()=>{
  closed=true
  clearInterval(timer)
  document.removeEventListener('visibilitychange',tick)
  pending?.abort()
  fade()
 }
 close.gait=next=>{
  if(walking&&!closed&&next!==gait){gait=next;tick()}
 }
 return close
}

export function boutMusic(){
 let active=false,low=false
 const close=soundtrack(()=>active?'fight':null,()=>low)
 return {update(g,started){active=started&&g.winner===null;low=g.people.some(p=>p.hp>0&&p.hp<=25)},close}
}
