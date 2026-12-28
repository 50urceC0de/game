import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Box3} from 'three'
import {randomUUID} from 'node:crypto'
import {avatar,looks} from './residents.js'
import {arinId,varsityId,vihaanId,modelIds,characterOrder,fighters,validateGear} from './gear.js'
import {packet} from './api/world.js'
import {seatedAvatar} from './fairRiders.js'
import {fitFighter} from './arin.js'

test('Carry leads both rosters while existing selections keep their IDs',()=>{
 assert.deepEqual(characterOrder.map(i=>looks[i][0]),['Carry','Bhuvan','Mithpad','Mr Indian Hacker', 'Sourav Joshi', 'Ashish Chanchlani', 'Technical Guruji', 'Techno Gamerz','Ajju Bhai','Samay Raina'])
 assert.equal(fighters[characterOrder[0]],'Carry')
 validateGear(arinId,0,'fight')
 assert.throws(()=>validateGear(14,0,'fight'))
 assert.equal(packet({token:randomUUID(),name:'Test',look:arinId,x:0,z:0,a:0,j:0}).p.look,arinId)
})
test('Carry has a grounded mesh, walking limbs and a seated pose',()=>{
 const {player,pose}=avatar(arinId)
 const bounds=new Box3().setFromObject(player)
 assert.ok(Math.abs(bounds.min.y)<.01&&bounds.max.y>1.8)
 pose(Math.PI/2,4)
 assert.ok(player.children[2].rotation.x>0&&player.children[4].rotation.x<0)
 assert.ok(seatedAvatar(arinId).children[2].rotation.x>1)
})
for(const id of modelIds)test(fighters[id]+' fight rig keeps separate hand, foot, knee and elbow geometry',()=>{
 const chest=new Group(),head=new Group()
 const limbs=[-1,1].map(side=>({side,arm:new Group(),fore:new Group(),thigh:new Group(),shin:new Group()}))
 fitFighter(chest,head,limbs,id)
 for(const joint of [chest,head,...limbs.flatMap(l=>[l.arm,l.fore,l.thigh,l.shin])]){
  const g=joint.children[0].geometry
  assert.ok(g.index.count>0&&g.index.array.every(i=>i<g.attributes.position.count))
  assert.ok(g.attributes.normal.array.every(Number.isFinite))
 }
})
test('Bhuvan uses its own mesh in the second slot, online and on rides',()=>{
 assert.equal(fighters[characterOrder[1]],'Bhuvan')
 validateGear(varsityId,0,'fight')
 assert.equal(packet({token:randomUUID(),name:'Test',look:varsityId,x:0,z:0,a:0,j:0}).p.look,varsityId)
 const {player,pose}=avatar(varsityId)
 assert.notEqual(player.children[1].geometry.index.count,avatar(arinId).player.children[1].geometry.index.count)
 const bounds=new Box3().setFromObject(player)
 assert.ok(Math.abs(bounds.min.y)<.01&&bounds.max.y>1.8)
 pose(Math.PI/2,4)
 assert.ok(player.children[2].rotation.x>0&&player.children[4].rotation.x<0)
 assert.ok(seatedAvatar(varsityId).children[2].rotation.x>1)
})
test('Mithpad is third, with texture coordinates, walking and ride poses',()=>{
 assert.equal(fighters[characterOrder[2]],'Mithpad')
 validateGear(vihaanId,0,'fight')
 assert.equal(packet({token:randomUUID(),name:'Test',look:vihaanId,x:0,z:0,a:0,j:0}).p.look,vihaanId)
 const {player,pose}=avatar(vihaanId)
 for(const {geometry:g} of player.children){
  assert.equal(g.attributes.uv.count,g.attributes.position.count)
  assert.ok(g.attributes.uv.array.every(Number.isFinite))
 }
 pose(Math.PI/2,4)
 assert.ok(player.children[2].rotation.x>0&&player.children[4].rotation.x<0)
 assert.ok(seatedAvatar(vihaanId).children[2].rotation.x>1)
})
for(const id of modelIds.slice(3))test(fighters[id]+' is free in both rosters and has a working rig',()=>{
 assert.equal(looks[id][0],fighters[id])
 validateGear(id,0,'fight')
 assert.equal(packet({token:randomUUID(),name:'Test',look:id,x:0,z:0,a:0,j:0}).p.look,id)
 const {player,pose}=avatar(id)
 for(const {geometry:g} of player.children){
  assert.equal(g.attributes.uv.count,g.attributes.position.count)
  assert.ok(g.attributes.uv.array.every(Number.isFinite))
 }
 for(const leg of [player.children[2],player.children[4]]){
  const box=new Box3().setFromObject(leg)
  assert.ok(box.min.y<.04&&box.max.y>.75)
 }
 pose(Math.PI/2,4)
 assert.ok(player.children[2].rotation.x>0&&player.children[4].rotation.x<0)
 assert.ok(seatedAvatar(id).children[2].rotation.x>1)
})
test('only ten playable models remain and retired choices fall back to Carry',async()=>{
 const {resolveLook,dress}=await import('./gear.js')
 assert.equal(characterOrder.length,10)
 assert.equal(Object.keys(fighters).length,10)
 for(let id=0;id<4;id++){
  assert.equal(resolveLook(id),4)
  assert.throws(()=>validateGear(id,0,'fight'))
 }
 const s=dress({players:modelIds.map(()=>({}))},3)
 assert.deepEqual(s.players.map(p=>p.look),modelIds)
})
