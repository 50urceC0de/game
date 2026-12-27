import test from 'node:test'
import assert from 'node:assert/strict'
import {action} from './api/room.js'
import {fly,launchKites} from './kite.js'
test('Patang rooms enforce turns, sync cuts and survive refresh',async()=>{
 const token='a'.repeat(32), guest='b'.repeat(32)
 const {code}=await action({op:'create',game:'kite',n:2,token,name:'Host'})
 const {rev}=await action({op:'join',code,token:guest,name:'Guest'})
 const move={code,rev,op:'shoot',token,x:910,y:340}
 await assert.rejects(action({...move,token:guest}))
 const s=await action(move)
 assert.equal(s.players[1].lives,2)
 assert.equal(s.turn,1)
 await assert.rejects(action(move))
 const r=await action({op:'resume',token:guest,code})
 assert.equal(r.game,'kite')
 assert.equal(r.players[0].wallet,1)
 assert.equal(r.players[0].key,undefined)
})
test('last string ends the round',()=>{
 const s=launchKites({n:2,rev:2,players:[{wallet:0},{wallet:0}]})
 s.players[1].lives=1
 fly(s,0,910,340)
 assert.equal(s.turn,-1)
 assert.equal(s.players[1].out,true)
})
