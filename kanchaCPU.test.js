import test from 'node:test'
import assert from 'node:assert/strict'
import {practiceRound,planShot,takeShot} from './kanchaCPU.js'

test('Kanche practice respects seats, soil and initial stakes',()=>{
 for(let n=2;n<=10;n++){
  const s=practiceRound(n,4,'Rohit')
  assert.equal(s.players.filter(p=>p.cpu).length,n-1)
  assert.equal(s.ground,4)
  assert.equal(s.balls.length,n*20)
  assert.equal(s.players[0].name,'Rohit')
  assert.equal(s.turn,0)
  assert.throws(()=>planShot(s))
 }
 for(const n of [1,11,2.5])assert.throws(()=>practiceRound(n,0))
})
test('miss hands off to CPU, which uses the regular physics and preserves stakes',async()=>{
 const s=practiceRound(3,0)
 const next=await takeShot(s,{angle:0,power:.08})
 assert.equal(next.turn,1)
 assert.equal(s.turn,0)
 const after=await takeShot(next)
 assert.equal(after.shooter,1)
 assert.ok(after.frames.length>1)
 assert.equal(after.balls.length+after.players.reduce((n,p)=>n+p.wallet,0),60)
 assert.equal(after.turn,after.players[1].out||!after.players[1].wallet?2:1)
})
