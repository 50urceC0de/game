import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {Scene,Vector3} from 'three'
import {avatar} from './residents.js'
import {buildFoodMarket} from './foodModels.js'
import {stalls,foods,counterAt,order,advanceFood,foodPacket,handoff,duration} from './streetFood.js'
import {localWorld,packet} from './api/world.js'
const player=(x)=>({x,z:-25,a:0,j:0,look:0,name:'Guest',token:randomUUID()})
test('all four menus are reachable only in front of the matching cart',()=>{
 assert.equal(counterAt(0,-25),-1)
 assert.equal(counterAt(5,-29),-1)
 assert.equal(counterAt(5,-11),-1)
 assert.equal(order('samosa',5,-25,0),null)
 assert.deepEqual(stalls.flatMap(s=>s.menu).sort(),Object.keys(foods).sort())
})
test('all 11 dishes transition through handoff, carrying and eating or sipping',()=>{
 const scene=new Scene(),market=buildFoodMarket(scene),{player:body}=avatar(2)
 const original=scene.children.length
 for(const s of stalls)for(const item of s.menu){
  body.position.set(s.x,.08,-25)
  let m=order(item,s.x,-25,0)
  assert.equal(advanceFood(m,400,true).phase,'receive')
  market.draw('a',body,foodPacket(m,420))
  m=advanceFood(m,handoff)
  assert.equal(advanceFood(m,90000).phase,'hold')
  market.draw('a',body,foodPacket(m,90000))
  const mesh=scene.children.at(-1).children[0]
  const start=mesh.getWorldPosition(new Vector3())
  m=advanceFood(m,90000,true)
  for(const ms of [750,2250,3750]){
   market.draw('a',body,foodPacket(m,90000+ms))
   assert.ok(mesh.getWorldPosition(new Vector3()).y>start.y)
   if(foods[item][3])assert.ok(mesh.rotation.x>.8)
  }
  assert.equal(advanceFood(m,90000+duration),null)
  market.draw('a',body,null)
  assert.equal(scene.children.length,original)
 }
})
test('nearby guests receive food actions and see the item removed after eating',()=>{
 const sync=localWorld(),a=player(-5),b=player(-4)
 const meal=order('golgappe',a.x,a.z,0)
 for(const m of [meal,advanceFood(meal,2000),{...meal,phase:'eat'},null]){
  const food=foodPacket(m,500)
  sync(packet({...a,food}))
  assert.deepEqual(sync(packet(b)).peers[0].food,food)
 }
})
test('reject spoofed counters, bad items and invalid times',()=>{
 const guest=player(5),food=foodPacket(order('kulfi',5,-25,0),100)
 for(const bad of [{age:-1},{item:'__proto__'},{age:2000},{stall:1},{phase:'bad'}])
  assert.throws(()=>packet({...guest,food:{...food,...bad}}))
 assert.throws(()=>packet({...guest,x:0,food}))
})
