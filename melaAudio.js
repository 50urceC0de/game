// Unlock playback from Enter World. Web Audio gain also works on mobile Safari.
export function ambience(){
 let ctx,source,gain,loading=false,level=0,closed=false,muted=localStorage.melaMuted==='1'
 function apply(){
  if(!gain)return
  const target=muted||document.hidden?0:level
  gain.gain.setTargetAtTime(target,ctx.currentTime,.12)
  if(!target||loading||source||closed)return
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
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
   apply()
  }catch{}
 }
 unlock()
 document.addEventListener('visibilitychange',apply)
 document.addEventListener('pointerdown',unlock)
 return {muted,volume(v){if(Math.abs(level-v)>.002||(!v&&level)){level=v;apply()}},
  toggle(){muted=!muted;localStorage.melaMuted=muted?'1':'0';if(muted)apply();else unlock();return muted},
  close(){closed=true;document.removeEventListener('visibilitychange',apply);document.removeEventListener('pointerdown',unlock);source?.stop();ctx?.close()}
 }
}
