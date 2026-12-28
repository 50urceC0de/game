import test from 'node:test'
import assert from 'node:assert/strict'
import {rides} from './rides.js'
import {seating,syncFair} from './fairServer.js'
import {buildTown} from './mohalla.js'
import {fairRiders} from './fairRiders.js'
import {Vector3} from 'three'

const p={x:0,z:-25,name:'Guest',look:5}
const sit={op:'sit',ride:'wheel',seat:2}
const send=(id,cmd,world=1)=>syncFair(null,{id,world},p,cmd)
test('same seat only once, world isolation and immediate release',async()=>{
 const [a,b]=await Promise.all([send('a',sit),send('b',sit)])
 assert.equal(a.seats.length,1);assert.match(b.error,/taken/)
 assert.equal((await send('b',sit,2)).error,'')
 assert.equal((await send('a',sit)).seats.length,1)
 assert.equal((await send('a',{op:'stand'})).seats.length,0)
 assert.equal((await send('b',sit)).error,'')
})
test('out of range, invalid ride or seat and double rides rejected',()=>{
 for(const bad of [{ride:'__proto__'},{seat:-1},{seat:12},{seat:2.5}])
  assert.ok(seating([],'x',p,{...sit,...bad},1).error)
 assert.ok(seating([],'x',{...p,z:2},sit,1).error)
 const row=seating([],'x',p,sit,1)
 assert.ok(seating(row.seats,'x',p,{...sit,ride:'train'},2).error)
 assert.equal(seating(row.seats,'x',{...p,z:-19},null,3).seats.length,0)
})
test('reconnect preserves the seat within lease, expiry frees it',()=>{
 const row=seating([],'x',p,sit,0)
 const refreshed=seating(row.seats,'x',p,null,12000)
 assert.equal(refreshed.seats[0].seen,12000)
 assert.ok(seating(refreshed.seats,'y',p,sit,26000).error)
 assert.equal(seating(refreshed.seats,'y',p,sit,27000).seats[0].id,'y')
})
test('five rides share deterministic moving anchors and attach all 38 riders',()=>{
 const {anchors,animate}=buildTown(),r=fairRiders(anchors)
 const seats=Object.keys(rides).flatMap(ride=>Array.from({length:rides[ride].capacity},(_,seat)=>({ride,seat,id:ride+seat,look:4+seat%10})))
 assert.equal(seats.length,38)
 r.sync({id:'train0',fair:{seats,now:Date.now(),lag:0}})
 assert.ok(r.seated)
 const positions=t=>{
  animate(t)
  return seats.map(p=>{
   const anchor=anchors[p.ride][p.seat]
   assert.equal(anchor.children.length,1)
   return anchor.getWorldPosition(new Vector3())
  })
 }
 const initial=positions(3),later=positions(4)
 assert.deepEqual(positions(3),initial)
 initial.forEach((v,i)=>assert.ok(v.distanceTo(later[i])>.01))
 r.sync({id:'train0',fair:{seats:[],now:Date.now(),lag:0}})
 assert.equal(r.seated,false)
 assert.ok(Object.values(anchors).flat().every(g=>g.children.length===0))
})
