import test from 'node:test'
import assert from 'node:assert/strict'
import {advanceArena,syncArena} from './arena.js'
import {venues} from './venues.js'
const user=i=>({name:'P'+i,id:'id'+i,look:4+i%10})
for(const game of Object.keys(venues)){
 test(game+' CPU plays and ends, next players get separate seats and queue',async()=>{
  let t=Date.now(),a
  const tick=async(i,ms,op)=>{
   t+=ms
   a=await advanceArena(a,game,user(i),op?{game,round:a.start,op,seq:t}:null,t)
   a=JSON.parse(JSON.stringify(a))
  }
  await tick(0,0)
  for(let i=0;i<105&&!a.end;i++)await tick(0,500)
  assert.ok(a.end)
  assert.ok(a.result)
  await tick(1,4000)
  for(let i=0;i<11;i++)await tick(i,50,'join')
  assert.equal(a.seats.length,10)
  assert.equal(new Set(a.seats.map(p=>p.id)).size,10)
  assert.equal(a.seats[0].id,'id0')
  if(game==='kite')assert.equal(new Set(a.s.players.map(p=>p.roof)).size,10)
  assert.equal(a.queue.length,1)
  await tick(0,5500,{kancha:'shoot',kite:'jerk',fight:'kick',boat:'push',cycle:'push',gilli:'lift'}[game])
  if(game==='gilli')assert.ok(a.s.toss)
  if(game==='kancha')assert.ok(a.replay.frames.length)
  if(game==='kite')assert.equal(a.s.players[0].action,'jerk')
  if(['boat','cycle'].includes(game))assert.ok(a.s.players[0].v>0)
  if(game==='fight')assert.ok(a.s.bout.people[0].action||a.s.bout.people[0].pending)
  await tick(0,100,'leave')
  if(a.s.players[0].out){assert.ok(a.seats[0].cpu);assert.equal(a.queue[0].id,'id10')}
  else {assert.equal(a.seats[0].id,'id10');assert.equal(a.queue.length,0)}
  await tick(11,13000)
  assert.ok(a.seats.every(p=>p.cpu))
 })
}
test('different worlds isolated, spectators share match and cannot steer',async()=>{
 const profile={x:34,z:-34,name:'Host',look:5}
 const send=(world,id,command)=>syncArena(null,{world,id},profile,command)
 const initial=await send(1,'a')
 const joined=await send(1,'a',{game:'kite',round:initial.start,op:'join'})
 const other=await send(1,'b')
 assert.equal(joined.start,other.start);assert.equal(other.seat,-1)
 assert.equal(other.seats[0].name,'Host')
 assert.ok((await send(2,'b')).seats[0].cpu)
})
test('queued guests rotate into the next round in FIFO order',async()=>{
 let t=Date.now(),a
 async function tick(i,op){
  a=await advanceArena(a,'cycle',user(i),op?{game:'cycle',op,round:a.start}:null,t++)
 }
 await tick(0)
 for(let i=0;i<23;i++)await tick(i,'join')
 a.end=t
 await tick(10)
 assert.deepEqual(a.seats.map(p=>p.id),Array.from({length:10},(_,i)=>user(i+10).id))
 assert.equal(a.queue[0].id,'id20')
})
test('stale, repeated and spectator kite controls do not change the score or motion',async()=>{
 let t=Date.now(),a=await advanceArena(null,'kite',user(0),null,t)
 a=await advanceArena(a,'kite',user(0),{game:'kite',round:a.start,op:'join'},t+100)
 const cmd={game:'kite',round:a.start,op:'jerk',seq:1}
 t=a.start+200
 a=await advanceArena(a,'kite',user(1),cmd,t)
 assert.notEqual(a.s.players[0].action,'jerk')
 a=await advanceArena(a,'kite',user(0),cmd,t)
 assert.equal(a.s.players[0].action,'jerk')
 for(const change of [{seq:1},{seq:2,round:1}])a=await advanceArena(a,'kite',user(0),{...cmd,op:'pull',...change},t)
 assert.equal(a.s.players[0].action,'jerk')
})
for(const [game,[x,z]] of Object.entries(venues)){
 test(game+' simultaneous joins share a round, 11th waits, seats survive retries',async()=>{
  const send=(i,command)=>syncArena(null,{world:99,id:user(i).id},{...user(i),x,z},command)
  const first=await send(0)
  const join={game,op:'join',round:first.start}
  const rows=await Promise.all(Array.from({length:11},(_,i)=>send(i,join)))
  assert.equal(new Set(rows.map(r=>r.start)).size,1)
  assert.equal(new Set(rows.filter(r=>r.seat>=0).map(r=>r.seat)).size,10)
  assert.equal(rows.filter(r=>r.queue===1).length,1)
  assert.equal((await send(0,join)).seat,rows[0].seat)
 })
}
test('late cyclist takes over a CPU without resetting the course',async()=>{
 const now=Date.now(),join={op:'join',game:'cycle'}
 let a=await advanceArena(null,'cycle',user(0),join,now)
 const start=a.start
 a=await advanceArena(a,'cycle',user(0),null,start+2000)
 const d=a.s.players[1].d
 a=await advanceArena(a,'cycle',user(1),join,start+2100)
 assert.equal(a.start,start)
 assert.ok(d>0&&a.s.players[1].d>=d)
 assert.equal(a.seats[1].id,'id1')
})
test('spectator polling does not discard batched race taps',async()=>{
 const t=Date.now()
 let a=await advanceArena(null,'boat',user(0),{op:'join',game:'boat'},t)
 const start=a.start
 a=await advanceArena(a,'boat',user(8),null,start+550)
 a=await advanceArena(a,'boat',user(0),{game:'boat',op:'push',seq:5,round:start,taps:[start+100,start+250,start+400]},start+600)
 assert.equal(a.s.players[0].last,start+400)
 assert.ok(a.s.players[0].d>0)
})
