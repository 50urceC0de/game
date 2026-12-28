import test from 'node:test'
import assert from 'node:assert/strict'
import {places,buildTown,canStep,floorAt} from './mohalla.js'
const {town,walls,animate}=buildTown()
test('town has finite geometry and moving fair rides',()=>{
 const matrices=()=>{town.updateMatrixWorld();return town.children.map(c=>c.matrixWorld.toArray())}
 const before=matrices()
 animate(4)
 assert.notDeepEqual(matrices(),before)
 town.traverse(m=>{
  if(!m.isInstancedMesh)return
  assert.ok(m.instanceMatrix.array.every(Number.isFinite))
  assert.ok(m.instanceColor.array.every(Number.isFinite))
 })
})
test('all destinations reachable from the square on foot',()=>{
 const queue=[[0,9]],seen=new Set(['0,9'])
 for(const [x,z] of queue){
  for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
   const key=[x+dx,z+dz].join()
   if(seen.has(key))continue
   let y=floorAt(x,z),ok=true
   for(let i=1;i<=4;i++){
    const a=x+dx*i/4,b=z+dz*i/4
    if(!canStep(walls,a,b,y)){ok=false;break}
    y=floorAt(a,b)
   }
   if(ok){seen.add(key);queue.push([x+dx,z+dz])}
  }
 }
 for(const [name,,, ,x,z] of places)assert.ok(seen.has([x,z].join()),name)
})
test('canal, bridge, roofs and boundary',()=>{
 assert.equal(canStep(walls,34,40,0),false)
 assert.equal(canStep(walls,34,34,0),true)
 assert.equal(canStep(walls,34,-34,0),false)
 assert.equal(canStep(walls,51,0,0),false)
 assert.equal(canStep(walls,0,0,0),false)
})
