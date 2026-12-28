import test from 'node:test'
import assert from 'node:assert/strict'
import {canJoin,venues,zoneAt} from './venues.js'
import {syncArena} from './arena.js'
import {places,buildTown,canStep,floorAt} from './mohalla.js'
import {pixelRatio} from './renderBudget.js'

test('the route ends inside each playable venue',()=>{
 const {walls}=buildTown()
 for(const [game,[,,title]] of Object.entries(venues)){
  const [,,,,x,z]=places.find(([name])=>name===title)
  assert.ok(canStep(walls,x,z,floorAt(x,z)),game)
  assert.equal(zoneAt(x,z),game)
  assert.ok(canJoin(game,x,z),game)
 }
})
test('spectators cannot join from just outside the marked area, even via the API',async()=>{
 for(const [game,x,z] of [['kancha',-34,-24.9],['kite',34,-25.9],['gilli',-34,6.6],['fight',38.1,0],['cycle',0,46.1],['boat',26.9,34]]){
  assert.equal(zoneAt(x,z),game)
  assert.equal(canJoin(game,x,z),false)
  const a=await syncArena(null,{world:701,id:'far'},{x,z,name:'Spectator',look:4},{game,op:'join'})
  assert.equal(a.seat,-1)
  assert.equal(a.queue,0)
 }
})
test('camera render buffer stays bounded at high pixel densities',()=>{
 assert.ok(pixelRatio(2,3840,2160,3)**2*3840*2160<2100001)
 assert.equal(pixelRatio(1.5,640,360,1),1)
})
test('one worker groups ten joins and retries a competing revision without losing seats',async()=>{
 let reads=0,writes=0,row
 const db={from:()=>({
  select(){return this},eq(){return this},
  async maybeSingle(){reads++;return {data:row}},
  insert(record){return {select(){writes++;if(writes===1)return {error:{code:'23505'}};row=record;return {data:[{}]}}}}
 })}
 const all=await Promise.all(Array.from({length:10},(_,i)=>syncArena(db,{world:7,id:'test'+i},
  {x:34,z:0,name:'P'+i,look:4+i},{game:'fight',op:'join'})))
 assert.equal(new Set(all.map(a=>a.seat)).size,10)
 assert.ok(all.every(a=>a.s.n===10))
 assert.equal(reads,2)
 assert.equal(writes,2)
})
