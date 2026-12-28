import test from 'node:test'
import assert from 'node:assert/strict'
import {buildTown,places} from './mohalla.js'
import {navigatorFor,clear} from './navigation.js'
const {walls}=buildTown(),route=navigatorFor(walls)
test('every pair of destinations has a walkable route without moving the start',()=>{
 for(const [id,p] of places.entries())for(const source of places){
  const start=source.slice(4),path=route(start,id)
  assert.deepEqual(start,source.slice(4))
  assert.deepEqual(path[0],start)
  assert.deepEqual(path.at(-1),p.slice(4))
  for(let i=1;i<path.length;i++)assert.ok(clear(walls,path[i-1],path[i]))
 }
})
test('detours around fountain and uses ramp and canal bridge',()=>{
 assert.ok(route([0,9],1).length>2)
 const rooftop=route([23,-35],3)
 assert.ok(rooftop.some(([x,z])=>Math.abs(x-34)<2&&z>=-18))
 const canal=route([41,34],7)
 assert.ok(canal.some(([x,z])=>x<31&&Math.abs(z-34)<2))
 assert.deepEqual(route([1.32,7.7],7)[0],[1.32,7.7])
})
import {Scene} from 'three'
import {directions} from './directions.js'
test('guide reroutes from actual position, supports cancelling and clears on arrival',()=>{
 const scene=new Scene(),guide=directions(scene,walls)
 guide.select(1)
 const initial=guide.update(0,9,10)
 assert.ok(initial.metres>34)
 assert.ok(scene.children[0].count>0)
 assert.deepEqual(guide.update(-8,5,20).path[0],[-8,5])
 guide.select(-1)
 assert.equal(guide.update(-8,5,30),null)
 assert.equal(scene.children[0].count,0)
 guide.select(1)
 assert.equal(guide.update(0,-24,40).arrived,true)
 assert.equal(guide.update(0,-24,3100),null)
})
import {software} from './software.js'
import {Color,PerspectiveCamera} from 'three'
test('software display draws the shared-color trail',()=>{
 const scene=new Scene(),guide=directions(scene,walls)
 scene.background=new Color(0xffffff)
 guide.select(1);guide.update(0,9,10)
 const camera=new PerspectiveCamera(60,1,.12,240)
 camera.position.set(0,5,13);camera.lookAt(0,0,6)
 let frame
 const renderer=software({getContext:()=>({createImageData:()=>({data:new Uint8Array(160*160*4)}),putImageData:f=>frame=f})})
 renderer.setSize(160,160);renderer.render(scene,camera)
 assert.ok(frame.data.some((r,i)=>i%4===0&&r<130&&frame.data[i+1]>210))
})
