// Short mono effects, shared across emitters and generated once per world.
export function samples(kind){
 const motor=kind==='car'||kind==='bike',cow=kind==='cow',dog=kind==='dog'
 const data=new Float32Array(22050*(cow?2:1))
 let phase=0,noise=0
 for(let i=0;i<data.length;i++){
  const t=i/22050,u=dog?t%.5:t
  noise=.78*noise+.22*(2*Math.random()-1)
  const hz=motor?(kind==='car'?79:116)+5*Math.sin(4*Math.PI*t):
   cow?101+29*Math.sin(2*t)+2*Math.sin(31*t):dog?145+190*Math.exp(-10*u):1190
  phase+=2*Math.PI*hz/22050
  const tone=n=>Math.sin(n*phase)
  if(motor)data[i]=.28*tone(1)+.19*tone(2)+.11*tone(4)+noise*.67
  else if(cow)data[i]=Math.sin(Math.PI*t/2)**.7*(.43*tone(1)+.28*tone(2)+.16*tone(4)+.08*tone(7)+noise*.08)
  else if(dog)data[i]=Math.min(1,u*140)*Math.exp(-12*u)*Math.tanh(2*tone(1)+tone(3)+tone(5)+4*noise)
  else data[i]=Math.exp(-6*t)*Math.min(t*600,1)*(.44*tone(1)+.25*tone(1.014)+.18*tone(2.61))
 }
 return data
}
export function spatial(x,z,rightX,rightZ,radius){
 const d=Math.hypot(x,z)
 return {d,pan:(x*rightX+z*rightZ)/Math.max(1,d),level:Math.max(0,1-d/radius)**1.5}
}
export function streetSounds(ctx){
 const buffers=new Map(),voices=new Map(),cooldown=new Map()
 function stop(id){
  const v=voices.get(id)
  if(v){v.source.stop();v.source.disconnect();v.pan.disconnect();v.gain.disconnect();voices.delete(id)}
 }
 function frame(items,pos,right){
  const now=ctx.currentTime
  for(const id of voices.keys())if(!items.some(p=>p.id===id))stop(id)
  for(const {id,kind,x,z,moving} of items){
   const motor=kind==='car'||kind==='bike'
   const {d,pan,level}=spatial(x-pos.x,z-pos.z,right.x,right.z,motor?16:10)
   let v=voices.get(id)
   if(!level){stop(id);continue}
   if(!v){
    if(!motor&&(d>7||now<cooldown.get(kind)))continue
    if(!buffers.has(kind)){
     const data=samples(kind),buffer=ctx.createBuffer(1,data.length,22050)
     buffer.getChannelData(0).set(data);buffers.set(kind,buffer)
    }
    const source=ctx.createBufferSource(),gain=ctx.createGain(),p=ctx.createStereoPanner()
    source.buffer=buffers.get(kind);source.loop=motor
    source.connect(gain);gain.connect(p);p.connect(ctx.destination)
    gain.gain.value=0;p.pan.value=pan
    v={source,gain,pan:p,d,now};voices.set(id,v)
    if(!motor){
     cooldown.set(kind,now+5+Math.random()*6)
     source.onended=()=>{if(voices.get(id)===v)voices.delete(id)}
    }
    source.start()
   }
   v.gain.gain.setTargetAtTime(level*(motor?(moving?.32:.14):.48),now,.045)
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
