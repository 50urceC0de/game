// Shared by individual games and joined Mohalla matches. Keep a single voice channel.
export const clips={
 shot:['good-shot-bhaiya','wow-beautiful'],
 miss:['aayein-meme','are-baap-re-yaad-aya'],
 cut:['no-indian-old-man-meme','aayein-meme'],
 catch:['good-shot-bhaiya','wow-beautiful'],
 pass:['indian-bus-horn'],splash:['hello-im-under-the-water-but-its-underwater'],
 hit:['indy-punch1'],out:['indian-sorry','aayein-meme'],
 win:['indian-crowd-screaming','wow-beautiful']
}
let ctx,source,until=0,generation=0
const buffers=new Map()
const muted=()=>localStorage.reactionsOff==='1'||(document.querySelector('.worldMatch')&&localStorage.melaMuted==='1')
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
export function reactTo(event){
 if(!ctx||!clips[event]||document.hidden||muted())return
 const t=performance.now()
 if(t<until&&event!=='win')return
 stopReaction()
 const ticket=generation,options=clips[event],name=options[Math.floor(Math.random()*options.length)]
 until=t+(event==='hit'?2400:5500)
 if(!buffers.has(name))buffers.set(name,fetch('/assets/reactions/'+name+'.mp3')
  .then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data)))
 buffers.get(name).then(buffer=>{
  if(generation!==ticket||document.hidden||performance.now()-t>1800||muted())return
  source=ctx.createBufferSource()
  const gain=ctx.createGain(),duration=Math.min(buffer.duration,event==='pass'?1.2:3.2)
  gain.gain.value=.35
  gain.gain.setTargetAtTime(0,ctx.currentTime+Math.max(0,duration-.14),.04)
  source.buffer=buffer;source.connect(gain);gain.connect(ctx.destination)
  source.start(0,0,duration)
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
