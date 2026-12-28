import {startRoom} from './roomFixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {action} from './api/room.js'
import {playGilli,resolveGilli,gilliPractice,practiceHit,practiceStep,leaveGilli} from './gilli.js'

test('all nine fielders may chase the same online hit, only one gets the catch',async()=>{
 const tokens=Array.from({length:10},(_,i)=>String(i).repeat(32))
 const {code}=await action({op:'create',game:'gilli',n:10,name:'A',token:tokens[0]})
 let s
 for(let i=1;i<10;i++)s=await action({op:'join',token:tokens[i],code,name:'P'+i})
 s=await startRoom(code,tokens)
 const shot={op:'shoot',mode:'hit',serial:s.serial,x:0,code,rev:s.rev}
 await assert.rejects(action({...shot,token:tokens[1]}),/unavailable/)
 await action({...shot,mode:'lift',token:tokens[0]})
 await new Promise(r=>setTimeout(r,600))
 const hit=await action({...shot,token:tokens[0]})
 const attempt={...shot,mode:'catch',x:hit.flight.x,y:hit.flight.z}
 await assert.rejects(action({...attempt,token:tokens[0]}),/unavailable/)
 for(const token of tokens.slice(1))s=await action({...attempt,token})
 assert.equal(Object.keys(s.flight.runs).length,9)
 await assert.rejects(action({...attempt,token:tokens[2]}),/unavailable/)
 assert.ok(resolveGilli(s,s.flight.end))
 assert.equal(s.players.reduce((a,p)=>a+p.catches,0),1)
 assert.equal(s.turn,1)
 assert.equal(s.players[0].wallet,0)
 assert.throws(()=>playGilli(s,1,shot,Date.now()),/current shot/)
})
test('three uncaught hits per player, no late catches, then end the round',()=>{
 const s=gilliPractice(2,'')
 for(let i=0;i<6;i++){
   playGilli(s,s.turn,{mode:'lift',serial:s.serial},0)
   playGilli(s,s.turn,{mode:'hit',serial:s.serial,x:0},960)
   const end=s.flight.end
   assert.throws(()=>playGilli(s,1-s.turn,{mode:'catch',serial:s.serial,x:0,y:-12},end))
   assert.equal(resolveGilli(s,end-1),false)
   resolveGilli(s,end)
 }
 assert.equal(s.turn,-1)
 assert.deepEqual(s.players.map(p=>p.wallet),[60,60])
})
test('practice bots field, a departed player cannot take a catch',()=>{
 const toss=practiceHit(gilliPractice(4,'You'),{mode:'lift'},100)
 const s=practiceHit(toss,{mode:'hit',x:0},1060)
 assert.equal(Object.keys(s.flight.runs).length,3)
 leaveGilli(s,1)
 const next=practiceStep(s,s.flight.end)
 assert.equal(next.players[1].catches,0)
 assert.notEqual(next.turn,1)
})
test('arrival time decides between eligible fielders, not submission order',()=>{
 const s=gilliPractice(3,'')
 playGilli(s,0,{mode:'lift',serial:s.serial},0)
 playGilli(s,0,{mode:'hit',serial:s.serial,x:.9},525)
 const {x,z,start,end}=s.flight
 for(const i of [1,2])playGilli(s,i,{mode:'catch',serial:s.serial,x,y:z},start+i*30)
 resolveGilli(s,end)
 assert.equal(s.players[2].catches,1)
})
test('lift is required, tap direction selects the side and timing sets distance',()=>{
 const s=gilliPractice(2,'')
 assert.throws(()=>practiceHit(s,{mode:'hit',x:0},0))
 const up=practiceHit(s,{mode:'lift'},100)
 assert.equal(up.flight,null)
 const left=practiceHit(up,{mode:'hit',x:-.6},1060)
 const right=practiceHit(up,{mode:'hit',x:.6},1060)
 const early=practiceHit(up,{mode:'hit',x:0},550)
 assert.equal(left.flight.x,-right.flight.x)
 assert.ok(left.flight.x<0&&right.flight.distance>early.flight.distance)
 assert.equal(early.flight.x,0)
})
test('early, late and missing second taps each cost one attempt',()=>{
 let s=gilliPractice(2,'')
 for(const elapsed of [100,1700,1900]){
  s=practiceHit(s,{mode:'lift'},0)
  s=elapsed>1740?practiceStep(s,elapsed):practiceHit(s,{mode:'hit',x:.2},elapsed)
  assert.equal(s.flight,null)
  assert.equal(s.toss,null)
 }
 assert.equal(s.turn,1)
 assert.equal(s.players[0].wallet,0)
 const up=practiceStep(s,2000)
 assert.ok(up.toss)
 assert.ok(practiceStep(up,up.toss.strike).flight)
})
