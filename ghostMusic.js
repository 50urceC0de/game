// The dance and lights follow one playback clock, even when the asset loads late.
export function ghostMusic(period){
 let buffer,source,bus,start=null,loading=false,retry=0,closed=false
 function stop(){
  if(source){source.stop();source.disconnect();source=null}
 }
 function reset(){stop();start=null}
 return {
  frame(inside,ctx,silent){
   if(!inside||closed){reset();return null}
   const now=performance.now()/1000
   if(start===null)start=now
   const phase=(now-start)%period
   if(!ctx||silent||ctx.state!=='running'){stop();return phase}
   if(!buffer&&!loading&&now>=retry){
    loading=true
    fetch('/assets/haveli-dance.mp3').then(r=>{
     if(!r.ok)throw Error()
     return r.arrayBuffer()
    }).then(bytes=>ctx.decodeAudioData(bytes)).then(decoded=>{if(!closed)buffer=decoded})
     .catch(()=>{retry=performance.now()/1000+5}).finally(()=>{loading=false})
   }
   if(buffer&&!source){
    if(!bus){bus=ctx.createGain();bus.gain.value=.53;bus.connect(ctx.destination)}
    source=ctx.createBufferSource()
    source.buffer=buffer;source.loop=true;source.loopEnd=period
    source.connect(bus);source.start(0,phase)
   }
   return phase
  },
  stop,
  close(){closed=true;reset();bus?.disconnect();buffer=null}
 }
}
