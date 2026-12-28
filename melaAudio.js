// Unlock playback from Enter World. Web Audio gain also works on mobile Safari.
export function ambience(){
 let ctx,source,gain,loading=false,level=0,closed=false,muted=localStorage.melaMuted==='1'
 let voice=null,line=null
 function stopVoice(){
  if(voice){voice=null;window.speechSynthesis?.cancel()}
 }
 function speak(text){
  line=text
  stopVoice()
  if(!text||closed||muted||document.hidden||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return
  const utterance=new window.SpeechSynthesisUtterance(text)
  utterance.lang='hi-IN'
  const hindi=window.speechSynthesis.getVoices().find(v=>v.lang.startsWith('hi'))
  if(hindi)utterance.voice=hindi
  utterance.onend=utterance.onerror=()=>{if(voice===utterance)voice=null}
  voice=utterance
  window.speechSynthesis.speak(utterance)
 }
 function apply(){
  if(document.hidden||muted)stopVoice()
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
 return {muted,speak,volume(v){if(Math.abs(level-v)>.002||(!v&&level)){level=v;apply()}},
  toggle(){muted=!muted;localStorage.melaMuted=muted?'1':'0';if(muted)apply();else {unlock();speak(line)}return muted},
  close(){closed=true;stopVoice();document.removeEventListener('visibilitychange',apply);document.removeEventListener('pointerdown',unlock);source?.stop();ctx?.close()}
 }
}
