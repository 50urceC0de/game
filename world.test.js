import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {packet,localWorld} from './api/world.js'
const user=(i)=>({token:randomUUID(),name:'Guest '+i,look:4+i%10,x:0,z:0,a:0,j:0})
test('101 players, group isolation, capacity reuse and reconnect',()=>{
 const sync=localWorld(),p=Array.from({length:101},(_,i)=>packet(user(i)))
 const result=p.map(x=>sync(x,0))
 assert.equal(result[99].count,100)
 assert.equal(result[100].world,2)
 assert.deepEqual(result[100].peers,[])
 assert.equal(sync(p[0],1000).id,result[0].id)
 sync({...p[1],leaving:true},2000)
 assert.equal(sync(packet(user(101)),2001).world,1)
 assert.equal(sync(p[0],22000).count,1)
})
test('peer movement, jump, identity privacy and visibility',()=>{
 const sync=localWorld(),a=user(0),b=user(1)
 sync(packet(a));sync(packet({...b,j:1.2,x:8}))
 const [other]=sync(packet(a)).peers
 assert.equal(other.j,1.2);assert.equal(other.x,8)
 assert.equal(other.token,undefined);assert.equal(other.k,undefined)
 sync(packet({...b,x:48}))
 assert.equal(sync(packet(a)).peers.length,0)
 assert.equal(sync(packet(a)).count,2)
})
test('invalid inputs rejected',()=>{
 for(const invalid of [{x:60},{j:Infinity},{look:14},{look:0},{look:3},{token:''},{name:' '}])
  assert.throws(()=>packet({...user(0),...invalid}))
})
