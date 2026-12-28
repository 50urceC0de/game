import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {magician,audience,stage} from './magic.js'
import {canStep,buildTown} from './mohalla.js'
test('show starts on approach, holds at the edge and resets on leaving',()=>{
 const visit=audience()
 assert.equal(visit(0,0,9),null)
 assert.equal(visit(100,9,-19),0)
 assert.equal(visit(3100,9,-17),3)
 assert.equal(visit(3200,9,-15),null)
 assert.equal(visit(4000,9,-19),0)
 assert.equal(visit(4100,9,-19,false),null)
 assert.equal(canStep(buildTown().walls,...stage,0),false)
})
test('stage cycles through levitation and rabbit reveal, then returns to idle',()=>{
 const scene=new Scene(),draw=magician(scene),pos={x:9,z:-19}
 const frame=t=>{
  assert.ok(draw(t,pos));scene.updateMatrixWorld()
  const values=[]
  scene.traverseVisible(m=>values.push(...m.matrixWorld.elements))
  assert.ok(values.every(Number.isFinite))
  return values
 }
 const first=frame(0),floating=frame(6300),rabbit=frame(16000)
 assert.notDeepEqual(first,floating)
 assert.ok(rabbit.length>first.length)
 assert.equal(frame(26000).length,first.length)
 assert.equal(draw(27000,{x:0,z:9}),false)
})
