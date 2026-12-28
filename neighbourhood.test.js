import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {buildTown,canStep} from './mohalla.js'
import {routes,animalPath,lane,neighbourhood,familyEvent,gates} from './neighbourhood.js'

test('traffic stays on the Chowk loop and animals stay on walkable ground',()=>{
 const {walls}=buildTown()
 for(const [x,z] of gates) for(const offset of [-.75,0,.75])assert.ok(canStep(walls,x+offset,z,0))
 for(const outer of [true,false]){
  const length=104+2*Math.PI*(outer?5.25:2.75)
  for(let d=0;d<length;d+=.2){
   const {x,z}=lane(d,outer),next=lane(d+length,outer)
   assert.ok(Math.hypot(x-next.x,z-next.z)<1e-8)
   assert.ok([x,z].some(v=>Math.abs(v)>14&&Math.abs(v)<20))
   assert.ok(canStep(walls,x,z,0),[x,z].join(','))
  }
 }
 routes.forEach((route,i)=>{
  for(let t=0;t<route[5];t+=.1){
   const {x,z}=animalPath(i,t)
   assert.ok(canStep(walls,x,z,0))
  }
 })
})

test('family visits rotate gates with quiet intervals',()=>{
 const seen=new Set()
 for(let i=0;i<60;i++){
  const t=i*36
  assert.equal(familyEvent(t+33).visible,false)
  const e=familyEvent(t+12)
  assert.ok(e.visible)
  assert.notEqual(e.gate,familyEvent(t+48).gate)
  seen.add(e.gate)
 }
 assert.equal(seen.size,4)
})

test('street scene reuses bounded finite instance buffers',()=>{
 const scene=new Scene(),draw=neighbourhood(scene)
 let t=17
 for(const [x,z] of [[0,0],...gates,[-11,-18],[17,12],[0,0]]){
  draw(t,{x,z});t+=.05
  for(const m of scene.children[0].children){
   assert.ok(m.count<=m.instanceMatrix.count)
   assert.ok(m.instanceMatrix.array.subarray(0,m.count*16).every(Number.isFinite))
  }
 }
 assert.equal(scene.children.length,1)
})
