import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {walker,cpuVisitors,visitors,atmosphere,evening} from './melaEvening.js'
import {buildTown,canStep,floorAt} from './mohalla.js'
import {ambience} from './melaAudio.js'

test('Mela fades to daylight and silence outside the fair',()=>{
 assert.deepEqual(atmosphere(0,10),{volume:0,dusk:0})
 for(const key of ['volume','dusk']){
  assert.ok(atmosphere(0,-31)[key]>atmosphere(0,-8)[key])
  assert.ok(atmosphere(0,-8)[key]>0)
 }
})
test('all visitors walk clear of stalls, gate and rides in both directions',()=>{
 const {walls}=buildTown()
 for(let i=0;i<visitors;i++)for(let t=0;t<40;t+=.05){
  const {x,z}=walker(i,t)
  assert.ok(canStep(walls,x,z,floorAt(x,z)),[i,x,z].join())
 }
})
test('both render paths animate within allocated instance buffers',()=>{
 for(const webgl of [true,false]){
  const scene=new T.Scene()
  scene.background=new T.Color();scene.fog=new T.FogExp2()
  const festival=evening(scene,new T.DirectionalLight(),new T.HemisphereLight(),webgl)
  const group=scene.children[0],pos=new T.Vector3(0,0,-32)
  festival.draw(1810000000,pos)
  const before=group.children.map(m=>m.instanceMatrix.array.slice())
  festival.draw(1810000001,pos)
  group.children.forEach((m,i)=>{
   assert.ok(m.count>0&&m.count<=m.instanceMatrix.count)
   assert.ok(m.instanceMatrix.array.every(Number.isFinite))
   assert.notDeepEqual(m.instanceMatrix.array,before[i])
  })
  festival.draw(0,new T.Vector3(0,0,20))
  assert.equal(group.visible,false);festival.dispose()
 }
})
test('audio responds to mute, tab visibility and exit',async()=>{
 let volume,stopped=false
 globalThis.document=new EventTarget()
 globalThis.localStorage={}
 globalThis.window={AudioContext:class {
  state='running'
  createGain(){return {connect(){},gain:{setTargetAtTime(v){volume=v}}}}
  decodeAudioData(){return {}}
  createBufferSource(){return {start(){},connect(){},stop(){stopped=true}}}
  close(){}
 }}
 globalThis.fetch=async()=>({arrayBuffer(){return new ArrayBuffer(1)}})
 const audio=ambience()
 audio.volume(.4)
 await new Promise(r=>setImmediate(r))
 assert.equal(volume,.4)
 audio.toggle();assert.equal(volume,0)
 audio.toggle();assert.equal(volume,.4)
 document.hidden=true;document.dispatchEvent(new Event('visibilitychange'))
 assert.equal(volume,0)
 audio.close();assert.ok(stopped)
})

test('fair walkers make space for arrivals and return on departure',()=>{
 assert.deepEqual([0,1,4,2,0,20].map(cpuVisitors),[24,22,16,20,24,0])
})
