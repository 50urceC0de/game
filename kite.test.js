import {startRoom} from './roomFixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {action} from './api/room.js'
import {fly,advance,launchKites,gesture} from './kite.js'
test('either seat can steer repeatedly on the same revision',async()=>{
 const token='a'.repeat(32),guest='b'.repeat(32)
 const {code}=await action({op:'create',game:'kite',n:2,token,name:'Host'})
 await action({op:'join',code,token:guest,name:'Guest'})
 const {rev}=await startRoom(code,[token,guest])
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
 Object.assign(s.players[0],{xy:[650,160],vx:210,safe:0})
 Object.assign(s.players[1],{xy:[406,143],safe:0,lives:1})
 fly(s,0,0,0,"jerk")
 advance(s,s.clock+200)
 assert.equal(s.turn,-1)
 assert.equal(s.players[0].wallet,1)
})
const game=()=>launchKites({n:2,players:[{wallet:0},{wallet:0}]})
test('tap ignores target, rapid taps pull, hold jerks and release has cooldown',()=>{
 const a=game(),b=structuredClone(a)
 fly(a,0,0,0);fly(b,0,900,310)
 assert.deepEqual(a,b)
 assert.equal(gesture(0,1,501),'jerk')
 assert.equal(gesture(1,-57,200),'send')
 assert.equal(gesture(1,57,200),'pull')
 fly(a,0,0,0)
 const p=a.players[0]
 assert.equal(p.action,'pull')
 for(let i=0;i<2;i++)fly(a,0,0,0,'pull')
 fly(a,0,0,0,'send')
 assert.equal(p.action,'release')
 advance(a,a.clock+400)
 assert.ok(p.depth>280)
 for(let i=0;i<3;i++)fly(a,0,0,0,'pull')
 fly(a,0,0,0,'send')
 assert.equal(p.action,'send')
})
test('contact is scored once, in favour of the active opponent',()=>{
 const s=game()
 s.players.forEach((p,i)=>Object.assign(p,{safe:0,xy:[i?320:680,i?96:150]}))
 fly(s,1,0,0,'send')
 advance(s,s.clock+500)
 assert.deepEqual(s.players.map(p=>p.wallet),[0,1])
 assert.equal(s.players[0].lives,2)
})
test('screen crossing without depth contact does not cut a kite',async()=>{
 const {cord,contact}=await import('./kite.js')
 const a=cord({xy:[680,150],depth:280},0,2)
 const b=cord({xy:[320,150],depth:280},1,2)
 assert.ok(contact(a,b))
 const far=cord({xy:[320,150],depth:470},1,2)
 assert.equal(contact(a,far),undefined)
})
test('practice uses the chosen field size and every active bot takes independent actions',async()=>{
 const {practiceMatch}=await import('./kite.js')
 for(const n of [1,2.5,11])assert.throws(()=>practiceMatch(n))
 for(let n=2;n<=10;n++){
  const s=practiceMatch(n)
  advance(s,s.clock+2000)
  assert.equal(s.players.length,n)
  assert.equal(s.players[0].action,'glide')
  assert.ok(s.players.slice(1).every(p=>p.cpu&&p.nextMove>80))
  const bot=s.players[1]
  if(n>2){
   bot.out=true
   const due=bot.nextMove
   advance(s,s.clock+3000)
   assert.equal(bot.nextMove,due)
  }
 }
})
test('each pilot has a separate terrace and a matching string origin',async()=>{
 const {terrace,cord,practiceMatch}=await import('./kite.js')
 const s=practiceMatch(10)
 for(const [i,p] of s.players.entries()){
   const [x,y,z]=terrace(i)
   assert.deepEqual(cord(p,i,s.n)[0],[x,y+1.24,z-.4])
   for(let j=0;j<i;j++){
     const [a,,b]=terrace(j)
     const halfWidths=3.45+.125*(i%3+j%3)+.17
     const halfDepths=3.05+.15*(i%2+j%2)+.17
     assert.ok(Math.abs(x-a)>halfWidths||Math.abs(z-b)>halfDepths,'overlap '+i+' '+j)
   }
 }
})
