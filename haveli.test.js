import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {haunt} from './haveli.js'
import {buildTown,canStep} from './mohalla.js'
import {evening} from './melaEvening.js'

test('Bhoot Bangla gate and passage are clear in both directions, walls block movement',()=>{
 const {walls}=buildTown(false)
 for(let x=46;x<=69;x+=.1)assert.ok(canStep(walls,x,-38,.08),String(x))
 for(const z of [-34,-42])assert.equal(canStep(walls,64.5,z,.08),false)
 assert.equal(haunt(59,-38).inside,false)
 assert.equal(haunt(65,-38).inside,true)
})
test('local midnight darkens progressively and restores daylight and fog at Chowk',()=>{
 const scene=new T.Scene(),sun=new T.DirectionalLight(),sky=new T.HemisphereLight()
 scene.background=new T.Color(0xffe2b4);scene.fog=new T.FogExp2(0xffdeb1,.0095)
 const env=evening(scene,sun,sky,false)
 function read(x,z=-38){
  env.draw(0,{x,y:0,z})
  return [sky.intensity,sun.intensity,scene.background.getHex(),scene.fog.density,sky.groundColor.getHex()]
 }
 const day=read(0,9),dusk=read(50),gate=read(58),hall=read(66)
 assert.ok(day[0]>dusk[0]&&dusk[0]>gate[0]&&gate[0]>hall[0]&&hall[0]>0)
 assert.ok(hall[3]>gate[3]&&gate[3]>day[3])
 assert.deepEqual(read(0,9),day)
 env.dispose()
})

test('only Patang lane extends the world and accepts multiplayer positions',async()=>{
 const {packet}=await import('./api/world.js')
 const player={name:'Guest',look:4,token:crypto.randomUUID(),a:0,j:0}
 for(const x of [46,50,58,65,69])assert.equal(packet({...player,x,z:-38}).p.x,x)
 for(const [x,z] of [[52,0],[71,-38],[60,-28],[-51,-38]])assert.throws(()=>packet({...player,x,z}))
 for(const [x,z] of [[-46,32],[-34,0],[34,-34],[44,-38]])assert.equal(haunt(x,z).night,0)
})
