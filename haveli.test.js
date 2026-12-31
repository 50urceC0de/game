import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {haunt} from './haveli.js'
import {buildTown,canStep} from './mohalla.js'
import {evening} from './melaEvening.js'

test('Bhoot Bangla gate and passage are clear in both directions, walls block movement',()=>{
 const {walls}=buildTown(false)
 for(let x=-36;x>=-49;x-=.1)assert.ok(canStep(walls,x,32,.08),String(x))
 for(const z of [28,36])assert.equal(canStep(walls,-44.5,z,.08),false)
 assert.equal(haunt(-39,32).inside,false)
 assert.equal(haunt(-45,32).inside,true)
})
test('local midnight darkens progressively and restores daylight and fog at Chowk',()=>{
 const scene=new T.Scene(),sun=new T.DirectionalLight(),sky=new T.HemisphereLight()
 scene.background=new T.Color(0xffe2b4);scene.fog=new T.FogExp2(0xffdeb1,.0095)
 const env=evening(scene,sun,sky,false)
 function read(x,z=32){
  env.draw(0,{x,y:0,z})
  return [sky.intensity,sun.intensity,scene.background.getHex(),scene.fog.density,sky.groundColor.getHex()]
 }
 const day=read(0,9),dusk=read(-26),gate=read(-38),hall=read(-46)
 assert.ok(day[0]>dusk[0]&&dusk[0]>gate[0]&&gate[0]>hall[0]&&hall[0]>0)
 assert.ok(hall[3]>gate[3]&&gate[3]>day[3])
 assert.deepEqual(read(0,9),day)
 env.dispose()
})
