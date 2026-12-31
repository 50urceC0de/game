import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {danceCue,duration,ghostDance} from './ghostDance.js'
import {ghostMusic} from './ghostMusic.js'
import {exposure} from './ghostLight.js'

test('haveli cues and transforms across one dance loop',t=>{
 assert.equal(exposure.length,664)
 assert.equal(danceCue(14.5).midnight,true)
 assert.equal(danceCue(15.5).fireworks,true)
 assert.equal(danceCue(duration).frame,0)
 t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture())
 const scene=new T.Scene(),show=ghostDance(scene)
 for(let i=0;i<664;i++){
  show(i/30)
  scene.updateMatrixWorld(true)
  scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
 }
 assert.ok(scene.children[0].visible)
 show(null)
 assert.ok(!scene.children[0].visible)
})

test('dance audio loads inside and stops on mute and exit',async t=>{
 const fetchMock=t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}))
 let playing=0
 const ctx={state:'running',decodeAudioData:async()=>({}),createGain:()=>({gain:{},connect(){},disconnect(){}}),
 createBufferSource:()=>({connect(){},start(){playing++},stop(){playing--},disconnect(){}})}
 const music=ghostMusic(duration)
 assert.equal(music.frame(false,ctx,false),null)
 assert.equal(fetchMock.mock.callCount(),0)
 music.frame(true,ctx,false)
 await new Promise(r=>setImmediate(r))
 for(const [inside,mute,count] of [[true,false,1],[true,false,1],[true,true,0],[true,false,1],[false,false,0]]){
  music.frame(inside,ctx,mute)
  assert.equal(playing,count)
 }
 music.close()
})
