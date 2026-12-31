import {ghostMusic} from './ghostMusic.js'
import {duration} from './ghostDance.js'
import {streetSounds} from "./streetSounds.js"
// Unlock playback from Enter World. Web Audio gain also works on mobile Safari.
export function ambience(){
 const ghosts=ghostMusic(duration)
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
  if(document.hidden||muted){ghosts.stop();street?.clear();for(const sample of active)sample.stop()}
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
 document.addEventListener('visibilitychange',apply)
 document.addEventListener('pointerdown',unlock)
 // CC0 palm strikes by curesforbrokenhearts, Freesound 536872 (bass) and 536871 (treble).
 const drums={},active=new Set()
 let loadingDrums=false,retryAt=0
 async function loadDrums(){
  loadingDrums=true
  try{
   await Promise.all(['bass','treble'].map(async side=>{
    const response=await fetch('/assets/dholak-'+side+'.mp3')
    if(!response.ok)throw Error('Dholak unavailable')
    drums[side]=await ctx.decodeAudioData(await response.arrayBuffer())
   }))
  }catch{retryAt=ctx.currentTime+10}
  finally{loadingDrums=false}
 }
 function dholak(bass,level){
  if(!ctx||closed||muted||document.hidden||ctx.state!=='running')return
  const buffer=drums[bass?'bass':'treble']
  if(!buffer){
   if(!loadingDrums&&ctx.currentTime>=retryAt)loadDrums()
   return
  }
  const sample=ctx.createBufferSource(),volume=ctx.createGain()
  sample.buffer=buffer
  volume.gain.value=.65*level
  sample.connect(volume);volume.connect(ctx.destination)
  active.add(sample)
  sample.onended=()=>{active.delete(sample);sample.disconnect();volume.disconnect()}
  sample.start(0,0,.55)
 }
 unlock()
 return {dance:inside=>ghosts.frame(inside,ctx,muted||document.hidden),muted,speak,dholak,street(items,pos,right){if(!items)street?.clear();else if(!muted&&!document.hidden)street?.frame(items,pos,right)},volume(v){if(Math.abs(level-v)>.002||(!v&&level)){level=v;apply()}},
  toggle(){muted=!muted;localStorage.melaMuted=muted?'1':'0';if(muted)apply();else {unlock();preload();play()}return muted},
  close(){ghosts.close();closed=true;street?.clear();stopVoice();document.removeEventListener('visibilitychange',apply);document.removeEventListener('pointerdown',unlock);source?.stop();ctx?.close()}
 }
}
