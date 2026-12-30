import test from 'node:test'
import assert from 'node:assert/strict'
import {grid,handoff,blend} from './beatMix.js'
test('similar tempos overlap on the beat and stay within six percent',()=>{
 const a={...grid('background-music-62s'),at:4.4,end:64.38,rate:1}
 const name='kali-kali-song-44s',b=handoff(a,name,60,42)
 const phase=(b.at+grid(name).cue/b.rate-a.at-a.cue)*a.bpm/60
 assert.ok(Math.abs(phase-Math.round(phase))<1e-6)
 assert.ok(Math.abs(b.rate-1)<.06&&b.at+b.fade<=a.end&&b.at>=60)
 assert.equal(b.fade,4*60/a.bpm)
})
test('unrelated tempos use a short crossfade without stretching',()=>{
 const a={...grid('background-music-59s'),at:0,end:59,rate:1}
 const b=handoff(a,'background-music-62s',55,60)
 assert.equal(b.rate,1)
 assert.ok(b.fade>0&&b.fade<=.72&&b.at+b.fade<=a.end)
})
test('equal-power crossfade keeps both decks from dipping out together',()=>{
 function points(start){
  const values=[]
  const save=v=>values.push(v)
  blend({setValueAtTime:save,linearRampToValueAtTime:save},8,2,start)
  return values
 }
 const a=points(false),b=points(true)
 assert.equal(a.length,25)
 a.forEach((x,i)=>assert.ok(Math.abs(x*x+b[i]*b[i]-1)<1e-6))
})
