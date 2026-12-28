import test from 'node:test'
import assert from 'node:assert/strict'
import {action} from './api/room.js'
for(const game of ['kancha','boat','cycle','gilli','kite']){
 test(game+' requires confirmed assets and explicit host start',async()=>{
  const host='h'.repeat(32),guest='g'.repeat(32)
  const {code}=await action({op:'create',game,name:'Host',token:host,n:2})
  const send=(token,op,data={})=>action({token,code,op,...data})
  const ready=(token,asset,ground,confirmed=true)=>send(token,'ready',{asset,ground,confirmed,look:token===host?13:8})
  await assert.rejects(send(host,'ready',{asset:1,ground:0,look:2}),/character/)
  await ready(host,5,6)
  await assert.rejects(send(host,'start'),/Waiting/)
  assert.equal((await send(guest,'join',{name:'Guest'})).lobby,true)
  await assert.rejects(send(host,'shoot'),/host/)
  await assert.rejects(ready(guest,6,0),/gear/)
  await ready(guest,2,1)
  await assert.rejects(send(guest,'start'),/Host/)
  await ready(guest,2,1,false)
  await assert.rejects(send(host,'start'),/Waiting/)
  await ready(guest,3,2)
  const match=await send(host,'start')
  assert.deepEqual(match.players.map(p=>p.look),[13,8])
  assert.equal(match.lobby,false)
  assert.equal(match.game||'kancha',game)
  assert.deepEqual(match.players.map(p=>[p.asset,p.soil]),[[5,6],[3,2]])
  await assert.rejects(ready(guest,0,0),/already started/)
 })
}
