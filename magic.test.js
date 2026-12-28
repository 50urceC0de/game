import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {magician,audience,stage,shuffleActs} from './magic.js'
import {canStep,buildTown} from './mohalla.js'
test('show starts on approach, holds at the edge and resets on leaving',()=>{
 const visit=audience()
 assert.equal(visit(0,0,9),null)
 assert.equal(visit(100,9,-14),0)
 assert.equal(visit(3100,9,-12),3)
 assert.equal(visit(3200,9,-10),null)
 assert.equal(visit(4000,9,-14),0)
 assert.equal(visit(4100,9,-14,false),null)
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
test('road act cues speech twice per trick and stops once when leaving',()=>{
 const lines=[],scene=new Scene(),draw=magician(scene,line=>lines.push(line))
 for(let i=0;i<4;i++)for(const t of [0,100,4200,6100,11200]){
  assert.ok(draw(12000*i+t,{x:9,z:-14}))
  scene.updateMatrixWorld()
  scene.traverseVisible(m=>assert.ok(m.matrixWorld.elements.every(Number.isFinite)))
 }
 assert.equal(lines.length,8)
 assert.equal(new Set(lines).size,8)
 for(let i=0;i<2;i++)assert.equal(draw(48000+i,{x:0,z:9}),false)
 assert.equal(lines.length,9)
 assert.equal(lines.at(-1),null)
})
test('Hindi voice respects mute, exit and visibility',async()=>{
 const {ambience}=await import('./melaAudio.js')
 const events=[]
 globalThis.document=new EventTarget()
 globalThis.localStorage={}
 globalThis.window={
  SpeechSynthesisUtterance:class{constructor(text){this.text=text}},
  speechSynthesis:{getVoices:()=>[],speak:u=>events.push([u.lang,u.text]),cancel:()=>events.push(null)}
 }
 const sound=ambience()
 sound.speak('एक')
 sound.toggle()
 sound.speak('दो')
 sound.toggle()
 document.hidden=true;document.dispatchEvent(new Event('visibilitychange'))
 sound.speak('तीन')
 document.hidden=false
 sound.speak('चार');sound.speak(null);sound.close()
 assert.deepEqual(events,[['hi-IN','एक'],null,['hi-IN','दो'],null,['hi-IN','चार'],null])
})
