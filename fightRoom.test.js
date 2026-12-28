import test from 'node:test'
import assert from 'node:assert/strict'
import {action} from './api/room.js'

test('private invites, voice isolation, host authority and game relay',async()=>{
 const person=i=>({name:'P'+i,token:'fight-test-guest-00000000'+i})
 const host=await action({...person(0),op:'fightCreate',n:2})
 const {code,links}=host
 const join=(i,invite)=>action({...person(i),code,invite,op:'fightJoin'})
 await assert.rejects(join(5,'invalid'),/private team/)
 const a=await join(1,links[0]),b=await join(2,links[1])
 assert.equal(a.links,undefined)
 assert.equal(b.seat,2)
 assert.equal(a.slots[0].key,undefined)
 await assert.rejects(action({...person(1),code,op:'sync'}),/Room not found/)
 const send=(i,op,body={})=>action({...person(i),code,session:[host,a,b][i].slots[i].session,op,...body})
 await send(2,"fightPlan",{index:3,x:2,z:4,order:"Guard"})
 assert.equal((await send(0,"fightPoll")).plan[3],undefined)
 assert.equal((await send(2,"fightPoll")).plan[3].order,"Guard")
 const signal=to=>send(0,'fightSignal',{to,peer:b.slots[to].session,kind:'voice',description:{type:'offer',sdp:'test'}})
 await assert.rejects(signal(2),/Teammates/)
 await signal(1)
 assert.equal((await send(1,'fightPoll')).mail.length,1)
 assert.equal((await send(2,'fightPoll')).mail.length,0)
 await assert.rejects(send(2,'fightStart',{round:0}),/Host/)
 await send(0,'fightStart',{round:0})
 await assert.rejects(join(3,links[1]),/before the match/)
 await send(2,'fightRelay',{round:1,packet:{attack:'kick'}})
 const data=await send(0,'fightRelay',{round:1,packet:{state:1},ids:[2]})
 assert.equal(data.packets[2].attack,'kick')
 await send(0,'fightLeave')
 await assert.rejects(send(1,'fightPoll'),/expired/)
})
