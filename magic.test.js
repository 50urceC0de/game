import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {magician,audience,stage,shuffleActs} from './magic.js'
import {canStep,buildTown} from './mohalla.js'
test('show starts on approach, holds at the edge and resets on leaving',()=>{
 const visit=audience()
 assert.equal(visit(0,0,9),null)
 assert.equal(visit(100,17,-30),0)
 assert.equal(visit(3100,17,-28),3)
 assert.equal(visit(3200,17,-26),null)
 assert.equal(visit(4000,17,-30),0)
 assert.equal(visit(4100,17,-30,false),null)
 assert.equal(canStep(buildTown().walls,...stage,0),false)
})
test('shuffled sets contain four different tricks without adjacent repeats',()=>{
 for(const r of [0,.3,.7,.999]){
  const next=shuffleActs(()=>r)
  let previous=-1
  for(let i=0;i<6;i++){
   const set=Array.from({length:4},next)
   assert.notEqual(set[0],previous)
   assert.equal(new Set(set).size,4)
   previous=set[3]
  }
 }
})
test('road act cues speech once per trick and stops once when leaving',()=>{
 const lines=[],scene=new Scene(),draw=magician(scene,line=>lines.push(line))
 for(let i=0;i<4;i++)for(const t of [0,100,4200,6100,11200]){
  assert.ok(draw(12000*i+t,{x:17,z:-30}))
  scene.updateMatrixWorld()
  scene.traverseVisible(m=>assert.ok(m.matrixWorld.elements.every(Number.isFinite)))
 }
 assert.equal(lines.length,4)
 assert.equal(new Set(lines).size,4)
 for(let i=0;i<2;i++)assert.equal(draw(48000+i,{x:0,z:9}),false)
 assert.equal(lines.length,5)
 assert.equal(lines.at(-1),null)
})
test('edited voice track seeks to current act and respects mute and exit',async()=>{
 const {ambience}=await import('./melaAudio.js')
 const events=[]
 globalThis.document=new EventTarget()
 globalThis.localStorage={}
 globalThis.window={AudioContext:class{
  state='running'
  createGain(){return {gain:{setTargetAtTime(){}},connect(){}}}
  createBufferSource(){return {connect(){},disconnect(){},start(_,at,d){events.push([at,d])},stop(){events.push(null)}}}
  decodeAudioData(){return {}}
  close(){}
 }}
 globalThis.fetch=async url=>{assert.equal(url,'/assets/jaadu.mp3');return {arrayBuffer:()=>new ArrayBuffer(1)}}
 const sound=ambience()
 sound.speak(1,2)
 await new Promise(r=>setImmediate(r))
 assert.ok(events[0][0]>=13&&events[0][0]<14)
 assert.ok(events[0][1]<9)
 sound.toggle();sound.speak(2);assert.equal(events.length,2)
 sound.toggle();assert.ok(events[2][0]>=22)
 sound.speak(null);assert.equal(events.at(-1),null)
 sound.close()
})
test('spectators walk in, face the mat, then leave a clear central view',async()=>{
 const {spectator}=await import('./melaEvening.js')
 const {walls}=buildTown()
 for(let i=0;i<4;i++){
  const at=t=>spectator(i,t+24-i*6,true)
  assert.ok(at(0).z>at(7).z&&at(23).z>at(12).z)
  for(let t=0;t<24;t+=.25){
   const p=at(t)
   assert.ok(Math.abs(p.x-stage[0])>1.6)
   assert.ok(canStep(walls,p.x,p.z,0))
  }
 }
})
test('voice slot follows the same clock as the trick even on a late frame',()=>{
 const cues=[],draw=magician(new Scene(),(...args)=>cues.push(args),()=>.999)
 for(const now of [0,12400,24000,36000])draw(now,{x:17,z:-30})
 assert.deepEqual(cues.map(c=>c[0]),[3,2,1,0])
 assert.ok(Math.abs(cues[1][1]-.4)<.001)
})
