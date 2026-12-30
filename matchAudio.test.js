import test from 'node:test'
import assert from 'node:assert/strict'
import {matchAudio,dialogue} from './matchAudio.js'
import {listener,clips} from './reactions.js'
import {action} from './api/room.js'
import {startRoom} from './roomFixture.js'
import {advanceArena} from './arena.js'
import {randomUUID} from 'node:crypto'

for(const game of ['kancha','gilli','fight','kite','cycle','boat']){
 test(game+' shares one event, one shared clip and no duplicates on retry',()=>{
  const players=Array.from({length:10},(_,i)=>({i,team:i%2,wallet:0,lives:3,hp:100,t:100,d:0,v:0}))
  const s={game,players,turn:0,bout:{people:players,winner:null},serial:1,end:60000}
  matchAudio(s,100)
  assert.equal(s.dialogue,undefined)
  if(game==='fight')players[8].hp-=10
  if(game==='kite')players[4].lives--
  if(game==='kancha')Object.assign(s,{until:2300,shooter:1})
  if(game==='gilli')Object.assign(s,{serial:2,note:'Guest caught Host · OUT'})
  if(['boat','cycle'].includes(game))players[6].d=10
  matchAudio(s,1000)
  const line=s.dialogue
  const heard=[]
  for(let i=0;i<10;i++){
   const hear=listener((event,name,delay)=>heard.push({event,name,delay}))
   hear(line,1000+i*30)
   hear(structuredClone(line),1400)
  }
  assert.equal(heard.length,10)
  assert.equal(new Set(heard.map(p=>p.name)).size,1)
  assert.ok(heard.every((p,i)=>p.delay+1000+i*30===line.at))
  if(game==='kite')assert.ok(clips.cut.includes(heard[4].name))
  if(game==='fight')assert.ok(clips.hit.includes(heard[8].name))
  matchAudio(s,1200)
  assert.equal(s.dialogue.id,line.id)
  matchAudio(s,1500,true)
  assert.equal(s.dialogue.event,'win')
  assert.ok(clips[game==='fight'?'knockout':'win'].includes(s.dialogue.name))
 })
}
test('individual room returns identical event to shooter and remote opponent',async()=>{
 const [token,guest]=[randomUUID(),randomUUID()]
 const {code}=await action({op:'create',name:'First',n:2,token,game:'kancha'})
 await action({op:'join',name:'Second',token:guest,code})
 const start=await startRoom(code,[token,guest])
 const a=await action({op:'shoot',code,token,rev:start.rev,angle:0,power:.4})
 const b=await action({op:'sync',code,token:guest,rev:start.rev})
 assert.deepEqual(a.dialogue,b.dialogue)
 assert.ok(a.dialogue.name)
})
test('open world solo racer and CPU produce a shared race event',async()=>{
 const a=await advanceArena(null,'cycle',{id:'a',name:'A',look:4},{game:'cycle',op:'join'},1000)

 await advanceArena(a,'cycle',{id:'a'},null,a.start+5000)
 assert.equal(a.s.dialogue.event,'overtaken')
 assert.ok(a.s.dialogue.name)
})
test('expired or unknown clips are ignored and repeat draws change each seat',()=>{
 const a=dialogue('splash',null,5000,()=>0)
 const b=dialogue('splash',a,10000,()=>0)
 assert.notEqual(a.name,b.name)
 const hear=listener(()=>assert.fail())
 hear(a,7000)
 hear({...b,name:'../other'},10000)
})

import {nearby} from './worldAudio.js'
test('spectators hear their own venue, Mela hears rides and food instead',()=>{
 const line=dialogue('shot',null,1200)
 const state={id:'a',world:1,arena:{game:'cycle',s:{dialogue:line},seat:-1,now:1000},peers:[]}
 assert.equal(nearby(state,{x:0,z:34}).line,line)
 assert.equal(nearby(state,{x:34,z:34}),null)
 assert.equal(nearby(state,{x:0,z:-25}),null)
 const ride=dialogue('ride',null,1200)
 state.arena=null
 state.fair={seats:[{id:'b',ride:'wheel',line:ride}],now:1000}
 assert.equal(nearby(state,{x:-6,z:-41}).line,ride)
 assert.equal(nearby(state,{x:8,z:-41}),null)
 const p={x:5,z:-25,id:'a',food:{phase:'eat',age:75,bite:108}}
 const local=nearby(state,p)
 const guest=nearby({...state,id:'c',peers:[p]},{x:4,z:-25})
 assert.deepEqual(local.line,guest.line)
 assert.equal(nearby(state,p,false,true),null)
})

test('fight commentary matches a guard, combo and low health',()=>{
 for(const [hp,event] of [[98,'guarded'],[73,'combo'],[20,'danger']]){
  const s={game:'fight',bout:{people:[{hp:100},{hp:100}],winner:null}}
  matchAudio(s,10);s.bout.people[1].hp=hp;matchAudio(s,100)
  assert.equal(s.dialogue.event,event)
  assert.ok(clips[event].includes(s.dialogue.name))
 }
})
