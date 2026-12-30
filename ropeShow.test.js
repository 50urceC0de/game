import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {ropeShow} from './ropeShow.js'
import {buildTown,canStep} from './mohalla.js'
test('Gilli road act stays clear of the school route and drums only nearby',()=>{
 const {walls}=buildTown(),scene=new T.Scene(),hits=[]
 const draw=ropeShow(scene,walls,(bass,level)=>hits.push([bass,level]))
 assert(canStep(walls,-34,3,.08))
 assert(!canStep(walls,-39,17,.08))
 draw(0,{x:34,z:9})
 assert.equal(scene.children[0].visible,false)
 draw(1,{x:-34,z:0})
 assert.equal(hits.length,0)
 for(let i=0;i<28*60;i++){
  draw(28+i/60,{x:-34,z:15})
  for(const m of scene.children[0].children){
   assert(m.count<=m.instanceMatrix.count)
   if(i%12===0)assert(m.instanceMatrix.array.every(Number.isFinite))
  }
 }
 assert.equal(hits.length,112)
 assert(hits.every(([bass,v],i)=>bass===(i%2===0)&&v>0&&v<1))
})
