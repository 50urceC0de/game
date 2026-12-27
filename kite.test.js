import test from 'node:test'
import assert from 'node:assert/strict'
import {action} from './api/room.js'
import {fly,advance,launchKites} from './kite.js'
test('either seat can steer repeatedly on the same revision',async()=>{
 const token='a'.repeat(32),guest='b'.repeat(32)
 const {code}=await action({op:'create',game:'kite',n:2,token,name:'Host'})
 const {rev}=await action({op:'join',code,token:guest,name:'Guest'})
 const move={code,rev,op:'shoot',token,x:910,y:340}
 await action({...move,token:guest,mode:'pull'})
 await action({...move,token:guest,mode:'send'})
 const s=await action(move)
 assert.ok(s.players[0].vx>0&&s.players[1].vy<0)
 assert.equal(s.players[1].key,undefined)
})
test('idle kites fly continuously and sweep across strings',()=>{
 const s=launchKites({n:2,players:[{wallet:0},{wallet:0}]})
 advance(s,s.clock+500)
 assert.ok(s.players[0].xy[0]>280&&s.players[1].xy[0]<720)
 Object.assign(s.players[0],{xy:[497,300],vx:210,safe:0})
 Object.assign(s.players[1],{xy:[406,143],safe:0,lives:1})
 advance(s,s.clock+200)
 assert.equal(s.turn,-1)
 assert.equal(s.players[0].wallet,1)
})
