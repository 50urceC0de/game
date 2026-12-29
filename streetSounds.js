// Each 2.5s slot has a 100ms lead-in. See README for recording credits.
export const slots={car:[0],bike:[1],cycle:[2],cow:[3],dog:[4,5,6]}
export function spatial(x,z,rightX,rightZ,radius){
 const d=Math.hypot(x,z)
 return {d,pan:(x*rightX+z*rightZ)/Math.max(1,d),level:Math.max(0,1-d/radius)**1.5}
}
export function streetSounds(ctx){
 const voices=new Map(),cooldown=new Map()
 let track,loading=false,retryAt=0,lastBark=-1
 async function load(){
  loading=true
  try{
   const response=await fetch('/assets/mohalla-street.mp3')
   if(!response.ok)throw Error('Street audio unavailable')
   track=await ctx.decodeAudioData(await response.arrayBuffer())
  }catch{retryAt=ctx.currentTime+10}
  finally{loading=false}
 }
 load()
 function stop(id){
  const v=voices.get(id)
  if(v){v.source.stop();v.source.disconnect();v.pan.disconnect();v.gain.disconnect();voices.delete(id)}
 }
 function frame(items,pos,right){
  const now=ctx.currentTime
  if(!track){
   if(!loading&&now>=retryAt)load()
   return
  }
  for(const id of voices.keys())if(!items.some(p=>p.id===id))stop(id)
  for(const {id,kind,x,z,moving} of items){
   const motor=kind==='car'||kind==='bike'
   const {d,pan,level}=spatial(x-pos.x,z-pos.z,right.x,right.z,motor?16:10)
   let v=voices.get(id)
   if(!level){stop(id);continue}
   if(!v){
    if(!motor&&(d>7||now<cooldown.get(kind)))continue
    const choices=slots[kind]
    let slot=choices[0]
    if(kind==='dog'){
     const available=choices.filter(i=>i!==lastBark)
     lastBark=slot=available[Math.floor(Math.random()*available.length)]
    }
    const offset=slot*2.5+.1
    const source=ctx.createBufferSource(),gain=ctx.createGain(),p=ctx.createStereoPanner()
    source.buffer=track;source.loop=motor
    if(motor){source.loopStart=offset;source.loopEnd=offset+2}
    source.connect(gain);gain.connect(p);p.connect(ctx.destination)
    gain.gain.value=0;p.pan.value=pan
    v={source,gain,pan:p,d,now};voices.set(id,v)
    if(!motor){
     cooldown.set(kind,now+5+Math.random()*6)
     source.onended=()=>{if(voices.get(id)===v)voices.delete(id)}
    }
    if(motor)source.start(0,offset)
    else source.start(0,offset-.05,2.2)
   }
   v.gain.gain.setTargetAtTime(level*(motor?(moving?.54:.24):kind==="cycle"?.75:.53),now,.045)
   v.pan.pan.setTargetAtTime(pan,now,.05)
   if(motor){
    const shift=Math.max(-.12,Math.min(.12,(v.d-d)/Math.max(.01,now-v.now)*.018))
    v.source.playbackRate.setTargetAtTime(moving?1+shift:.72,now,.09)
    v.d=d;v.now=now
   }
  }
 }
 return {frame,clear(){for(const id of voices.keys())stop(id)}}
}
