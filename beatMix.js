// Estimated pulse, cue (seconds), RMS grid confidence and optional lead-in trim for the trimmed uploads.
const grids={
 'background-music-62s':[142.6,.001,.214,true,1.15],
 'background-music-59s':[83.4,.692,.414,true],
 'background-music-15s-b':[148.4,.29,.162,false,.12],
 'leather-jacket-dance-floor-song':[135.2,.217,.204,true,.15],
 'garmi-aanewali-thand-punjabi-song':[91.7,.079,.247,false],
 'kali-kali-song-44s':[147.8,.081,.185,true],
 'shady-aftermath-gunit-rap':[97.1,.11,.301,true],
 'touch-it-bring-it-babe-song':[152.5,.131,.08,true,.47],
 'yabadaba-chant-song':[150.1,.365,.311,true,.30],
 'unclear-hindi-song-9s':[147.5,.373,.286,false,1.25]
}
export function grid(name){
 const [bpm,first,rms,steady,offset=0]=grids[name]||[120,0,.25,false]
 const cue=((first-offset)%(60/bpm)+60/bpm)%(60/bpm)
 return {bpm,cue,offset,steady,level:Math.min(1.6,.2/rms)}
}

// Keep the next deck close to natural pitch. Use a short handoff when the
// recordings differ too much in tempo or their beat estimates are unreliable.
export function handoff(old,name,now,duration,speed=1){
 const next=grid(name)
 if(!old)return {at:now,fade:.22,rate:speed}
 const bpm=old.bpm*old.rate,beat=60/bpm
 const available=Math.min(old.end-now,duration/2)
 const rate=bpm/next.bpm
 if(old.steady&&next.steady&&Math.abs(rate/speed-1)<=.06&&available>3*beat){
  const fade=4*beat<=available-.04?4*beat:2*beat
  const origin=old.at+old.cue/old.rate-next.cue/rate
  const at=origin+Math.floor((old.end-fade-origin)/beat)*beat
  if(at>=now+.015)return {at,fade,rate}
 }
 const fade=Math.max(.015,Math.min(beat*1.25,available-.02,.72))
 return {at:Math.max(now,old.end-fade-.01),fade,rate:speed}
}

// Approximate cosine/sine envelopes with cancellable Web Audio ramps.
export function blend(param,at,duration,incoming){
 param.setValueAtTime(incoming?0:1,at)
 for(let i=1;i<=24;i++){
  const phase=i/24
  param.linearRampToValueAtTime(Math.sin((incoming?phase:1-phase)*Math.PI/2),at+duration*phase)
 }
}
