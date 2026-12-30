import {streetSounds} from "./streetSounds.js"
// Unlock playback from Enter World. Web Audio gain also works on mobile Safari.
export function ambience(){
 let street
 let ctx,source,gain,loading=false,level=0,closed=false,muted=localStorage.melaMuted==='1'
 let voice=null,line=null,track=null,pending=false
 function stopVoice(){
  if(voice){voice.stop();voice.disconnect();voice=null}
 }
 function play(){
  if(!line||!track||muted||closed||document.hidden||voice)return
  // A delayed download or unmute must join the current act, never replay old cues.
  const offset=(performance.now()-line.start)/1000
  if(offset>=10.7)return
  voice=ctx.createBufferSource()
  voice.buffer=track;voice.connect(ctx.destination)
  voice.start(0,11*line.id+offset,10.7-offset)
 }
 function preload(){
  if(!ctx||pending||track||closed||muted)return
  pending=true
  fetch('/assets/jaadu.mp3').then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data)).then(buffer=>{
   if(closed)return
   track=buffer;play()
  }).catch(()=>{pending=false})
 }
 function speak(id,elapsed=0){
  stopVoice()
  line=id===null?null:{id,start:performance.now()-elapsed*1000}
  if(line){preload();play()}
 }
 function apply(){
  if(document.hidden||muted)street?.clear()
  if(document.hidden||muted)stopVoice()
  else if(line)play()
  if(!gain)return
  const target=muted||document.hidden?0:level
  gain.gain.setTargetAtTime(target,ctx.currentTime,.12)
  if(!target||loading||source||closed)return
  preload()
  loading=true
  fetch('/assets/mela.mp3').then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data)).then(buffer=>{
   if(closed)return
   source=ctx.createBufferSource()
   source.loop=true;source.buffer=buffer;source.connect(gain);source.start()
  }).catch(()=>{loading=false})
 }
 function unlock(){
  if(muted||closed)return
  try{
   if(!ctx){
    ctx=new (window.AudioContext||window.webkitAudioContext)()
    gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination)
    if(ctx.createStereoPanner)street=streetSounds(ctx)
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
   apply()
  }catch{}
 }
 unlock()
 document.addEventListener('visibilitychange',apply)
 document.addEventListener('pointerdown',unlock)
 // Short drumhead impacts triggered by the two palms in the street act.
 function dholak(bass,level){
  if(!ctx||closed||muted||document.hidden||ctx.state!=='running')return
  const t=ctx.currentTime
  for(const [freq,amount,decay] of (bass?[[112,.42,.32],[181,.14,.17],[490,.09,.045]]:[[258,.29,.17],[409,.13,.12],[1120,.08,.039]])){
   const o=ctx.createOscillator(),g=ctx.createGain()
   o.frequency.setValueAtTime(freq*1.28,t)
   o.frequency.exponentialRampToValueAtTime(freq,t+.024)
   g.gain.setValueAtTime(0,t)
   g.gain.linearRampToValueAtTime(amount*level,t+.002)
   g.gain.exponentialRampToValueAtTime(.00001,t+decay)
   o.connect(g);g.connect(ctx.destination)
   o.onended=()=>{o.disconnect();g.disconnect()}
   o.start(t);o.stop(t+decay)
  }
 }
 return {muted,speak,dholak,street(items,pos,right){if(!items)street?.clear();else if(!muted&&!document.hidden)street?.frame(items,pos,right)},volume(v){if(Math.abs(level-v)>.002||(!v&&level)){level=v;apply()}},
  toggle(){muted=!muted;localStorage.melaMuted=muted?'1':'0';if(muted)apply();else {unlock();preload();play()}return muted},
  close(){closed=true;street?.clear();stopVoice();document.removeEventListener('visibilitychange',apply);document.removeEventListener('pointerdown',unlock);source?.stop();ctx?.close()}
 }
}
