import test from 'node:test'
import assert from 'node:assert/strict'
import {match,step} from './fight.js'

function duel(){
 const g=match(1)
 g.people[1].z=.7;g.people[1].delay=10
 return g
}
function tick(g,n,input={}){
 for(let i=0;i<n;i++)step(g,{...input},1/60,()=>.7)
}
test('strikes cost stamina and only land once within reach',()=>{
 const g=duel()
 tick(g,1,{attack:'punch'})
 assert.equal(g.people[0].energy,91)
 assert.equal(g.people[1].hp,100)
 g.people[1].delay=.2
 tick(g,13)
 assert.equal(g.people[1].hp,91)
 tick(g,9)
 assert.equal(g.people[1].hp,91)
 const far=match(1)
 tick(far,20,{attack:'kick'})
 assert.equal(far.people[1].hp,100)
})
test('held block reduces damage and dodge avoids impact',()=>{
 for(const [input,hp] of [[{block:true},98],[{attack:'dodge'},100],[{},91]]){
  const g=duel();g.people[1].delay=0
  tick(g,12,input)
  assert.equal(g.people[0].hp,hp)
 }
})
test('only a whole team being out ends play',()=>{
 const g=match(5)
 g.people[0].hp=0
 tick(g,1)
 assert.equal(g.winner,null)
 for(const p of g.people)if(!p.team)p.hp=0
 tick(g,1)
 assert.equal(g.winner,1)
})
test('follow regroups allies and focus selects the captains rival',()=>{
 const g=match(3)
 g.order='Follow';tick(g,4)
 assert.ok(Math.abs(g.people[1].x)<1.65)
 g.order='Focus';tick(g,1)
 assert.equal(g.people[1].target,g.people[0].target)
})

test('grab pins both players until three escape presses',()=>{
 const g=duel(),[a,b]=g.people
 const seats={0:{attack:'grab'},1:{}}
 tick(g,16,{seats})
 assert.equal(a.holding,1)
 assert.equal(b.heldBy,0)
 for(let k=0;k<3;k++){
  seats[1].attack='escape'
  tick(g,1,{seats})
 }
 assert.equal(a.holding,-1)
 assert.equal(b.heldBy,-1)
 assert.equal(b.hp,100)
})
test('grab timeout releases and applies one damage event',()=>{
 const g=duel()
 tick(g,140,{seats:{0:{attack:'grab'},1:{}}})
 assert.equal(g.people[1].heldBy,-1)
 assert.equal(g.people[1].hp,91)
})
test('remote human controls are independent of CPU and host movement',()=>{
 const g=match(2)
 tick(g,10,{seats:{0:{x:1},2:{x:-1}}})
 assert.ok(g.people[0].x>0&&g.people[2].x<0)
})

test('two taps in one frame chain once even with a held guard',()=>{
 for(const [keys,move] of [[['punch','punch'],'power'],[['kick','kick'],'spin'],[['punch','kick'],'leap']]){
  const g=duel(),seats={0:{attacks:keys,block:true},1:{}}
  tick(g,1,{seats})
  assert.equal(g.people[0].action,keys[0])
  tick(g,keys[0]==='kick'?37:24,{seats})
  assert.equal(g.people[0].action,move)
  tick(g,55,{seats})
  assert.ok(g.people[0].block)
  assert.equal(g.people[0].buffer.length,0)
  assert.equal(g.people[1].hp,100-(keys[0]==='kick'?16:9)-({power:19,spin:20,leap:17})[move])
 }
})
test('three simultaneous escape taps free a pinned player',()=>{
 const g=duel(),seats={0:{attack:'grab'},1:{}}
 tick(g,16,{seats})
 seats[1].attacks=['escape','escape','escape']
 tick(g,1,{seats})
 assert.equal(g.people[1].heldBy,-1)
})
test('one tap combos play both moves, charge both costs and cannot bypass stamina',()=>{
 for(const [key,first,cost] of [['power','punch',31],['spin','kick',42],['leap','punch',30]]){
  const g=duel(),seats={0:{attacks:[key]},1:{}}
  tick(g,1,{seats})
  assert.equal(g.people[0].action,first)
  tick(g,36,{seats})
  assert.equal(g.people[0].action,key)
  assert.equal(g.people[0].energy,100-cost)
  const tired=duel()
  tired.people[0].energy=cost-1
  tick(tired,1,{attack:key})
  assert.equal(tired.people[0].action,'')
 }
})
test('slower mobile taps still chain after half a second of recovery',()=>{
 const g=duel(),seats={0:{attack:'punch'},1:{}}
 tick(g,51,{seats})
 seats[0].attack='kick'
 tick(g,1,{seats})
 assert.equal(g.people[0].action,'leap')
})
