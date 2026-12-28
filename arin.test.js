import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Box3} from 'three'
import {randomUUID} from 'node:crypto'
import {avatar,looks} from './residents.js'
import {arinId,characterOrder,fighters,validateGear} from './gear.js'
import {packet} from './api/world.js'
import {seatedAvatar} from './fairRiders.js'
import {fitFighter} from './arin.js'

test('Arin leads both rosters while existing selections keep their IDs',()=>{
 assert.deepEqual(characterOrder.map(i=>looks[i][0]),['Arin','Veer','Meera','Arjun','Tara'])
 assert.equal(fighters[characterOrder[0]],'Arin')
 validateGear(arinId,0,'fight')
 assert.throws(()=>validateGear(5,0,'fight'))
 assert.equal(packet({token:randomUUID(),name:'Test',look:arinId,x:0,z:0,a:0,j:0}).p.look,arinId)
})
test('Arin has a grounded mesh, walking limbs and a seated pose',()=>{
 const {player,pose}=avatar(arinId)
 const bounds=new Box3().setFromObject(player)
 assert.ok(Math.abs(bounds.min.y)<.01&&bounds.max.y>1.8)
 pose(Math.PI/2,4)
 assert.ok(player.children[2].rotation.x>0&&player.children[4].rotation.x<0)
 assert.ok(seatedAvatar(arinId).children[2].rotation.x>1)
})
test('fight rig keeps separate hand, foot, knee and elbow geometry',()=>{
 const chest=new Group(),head=new Group()
 const limbs=[-1,1].map(side=>({side,arm:new Group(),fore:new Group(),thigh:new Group(),shin:new Group()}))
 fitFighter(chest,head,limbs)
 for(const joint of [chest,head,...limbs.flatMap(l=>[l.arm,l.fore,l.thigh,l.shin])]){
  const g=joint.children[0].geometry
  assert.ok(g.index.count>0&&g.index.array.every(i=>i<g.attributes.position.count))
  assert.ok(g.attributes.normal.array.every(Number.isFinite))
 }
})
