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

import {kiteInput,turnAngle} from './kite.js'
import {shapeThread,cutMotion} from './kiteThread.js'
import {Vector3,Scene} from 'three'
test('rapid taps on either half steer by exactly ten degrees without pulling',()=>{
 const s=game(),p=s.players[0]
 for(const [x,steps] of [[10,-1],[22,-2],[380,-1],[399,0],[270,1]]){
  fly(s,0,x,2,kiteInput(1,0,110,x,400))
  assert.ok(Math.abs(p.heading-(1+steps*Math.PI/18))<1e-10)
  assert.equal(p.power,0)
 }
 advance(s,s.clock+200)
 assert.ok(Math.abs(p.heading-1-turnAngle)<1e-9)
 assert.equal(kiteInput(0,-60,180,1,400),'send')
 assert.equal(kiteInput(1,45,90,388,400),'pull')
 assert.equal(kiteInput(1,2,650,388,400),'jerk')
})
test('dheel bows the waving strand while keeping both ends attached',()=>{
 const a=new Vector3(2,1,0),b=new Vector3(-4,12,-30)
 const coords=t=>{const out=new Float32Array(99);shapeThread(out,a,b,t,.8);return out}
 const taut=new Float32Array(99);shapeThread(taut,a,b,0,0)
 const loose=coords(0)
 assert.deepEqual([...loose.slice(0,3)],a.toArray())
 assert.deepEqual([...loose.slice(-3)],b.toArray())
 assert.ok(loose[49]<taut[49]-1)
 assert.notDeepEqual(loose,coords(.35))
})
test('severed strands fall and disappear even on a frozen final tick',()=>{
 const scene=new Scene(),motion=cutMotion(scene),cut={at:45,index:0}
 const draw=t=>motion(cut,t,45).draw(new Vector3(),new Vector3(1,8,-20),new Vector3(3,11,-35))
 draw(1)
 const end=()=>scene.children[0].geometry.attributes.position.getY(32)
 const y=end()
 draw(2)
 assert.ok(end()<y)
 assert.equal(motion(cut,3.5,45),null)
 assert.ok(scene.children.every(l=>!l.visible))
})

test('individual online room accepts successive left and right commands',async()=>{
 const token='c'.repeat(32),guest='d'.repeat(32)
 const {code}=await action({op:'create',game:'kite',n:2,token,name:'Host'})
 await action({op:'join',code,token:guest,name:'Guest'})
 const {rev}=await startRoom(code,[token,guest])
 const input={code,rev,op:'shoot',token,x:1,y:1}
 const left=await action({...input,mode:'left'})
 const right=await action({...input,mode:'right'})
 assert.ok(Math.abs(right.players[0].heading-left.players[0].heading-turnAngle)<1e-9)
 assert.equal(right.players[0].action,'turn')
})
test('world spectators see both cut ends and intact kite without invalid vertices',async()=>{
 const {liveScene}=await import('./liveScene.js')
 const scene=new Scene(),view=liveScene(scene),s=game()
 s.players.forEach((p,i)=>Object.assign(p,{safe:0,xy:[i?320:680,i?96:150]}))
 fly(s,1,0,0,'send');advance(s,s.clock+500)
 assert.equal(s.cut.crossing.length,3)
 view.sync({game:'kite',start:1,now:s.clock,s,seats:[{look:4},{look:5}]})
 view.draw(performance.now(),.016)
 let count=0
 scene.traverseVisible(m=>{
  if(!m.isLine)return
  assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
  count++
 })
 assert.equal(count,3)
 view.sync(null)
 assert.equal(scene.children.length,0)
})

import {rotateToward,tension,predictKite} from './kite.js'
for(const [mode,sign] of [['left',-1],['right',1]]){
 test(mode+' full revolution stays directional at boundaries and across slow taps',()=>{
  const s=game(),p=s.players[0]
  p.safe=9999;p.xy=[44,70]
  for(let i=1;i<=36;i++){
   fly(s,0,0,0,mode)
   advance(s,s.clock+350)
   assert.ok(Math.abs(p.heading-(1+sign*i*turnAngle))<1e-8)
  }
  for(const fps of [30,60,120]){
   let angle=1
   for(let frame=0;frame<fps*3;frame++){
    const next=rotateToward(angle,p.heading,1/fps)
    assert.ok(sign*(next-angle)>=0&&Math.abs(next-angle)<=4.8/fps+1e-8)
    angle=next
   }
   assert.equal(angle,p.heading)
  }
 })
}
test('pull takes up all slack, holds tension then lets wind return',()=>{
 const s=game(),p=s.players[0]
 fly(s,0,0,0,'send')
 fly(s,0,0,0,'pull')
 assert.equal(p.slack,0)
 const a=new Vector3(0,0,0),b=new Vector3(4,10,-30),out=new Float32Array(99)
 shapeThread(out,a,b,.2,0,0,1,tension(p,s.tick+10))
 assert.deepEqual([...out.slice(48,51)],[2,5,-15])
 assert.equal(tension(p,s.tick+35),0)
 fly(s,0,0,0,'send')
 assert.equal(tension(p,s.tick),0)
})
test('online snapshots do not rewind or double count rapid turns',()=>{
 const s={...game(),seat:0},pending=Array.from({length:36},(_,i)=>({count:i+1,mode:'left',lives:3,at:100}))
 for(const n of [0,7,13,29,36]){
  const copy=structuredClone(s)
  for(let i=0;i<n;i++)fly(copy,0,0,0,'left')
  assert.equal(predictKite(copy,pending,200).length,36-n)
  assert.ok(Math.abs(copy.players[0].heading-(1-2*Math.PI))<1e-8)
 }
})
