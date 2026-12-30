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
  assert.ok(a.seats.some(p=>p.id==='id10'))
  assert.ok(a.seats.every(p=>!p.cpu))
  assert.equal(a.queue.length,0)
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

for(const game of Object.keys(venues)){
 test(game+' solo uses one CPU, live join and leave resize without restarting',async()=>{
  let a,t=Date.now()
  async function send(i,op,ms=20){
   t+=ms
   a=await advanceArena(a,game,user(i),op?{game,op,round:a?.start}:null,t)
   assert.equal(a.seats.length,a.s.n)
   assert.equal(a.s.players.length,a.s.n)
   if(game==='fight')assert.equal(a.s.bout.people.length,a.s.n)
   if(game==='kite')assert.equal(new Set(a.s.players.map(p=>p.roof)).size,a.s.n)
  }
  await send(0,'join')
  const start=a.start
  assert.equal(a.seats.length,2)
  assert.equal(a.seats.filter(p=>p.cpu).length,1)
  await send(0,null,4800)
  for(let i=1;i<10;i++){
   await send(i,'join')
   assert.equal(a.seats.length,i+1)
   assert.ok(a.seats.every(p=>!p.cpu))
   assert.equal(a.start,start)
  }
  for(let i=0;i<9;i++){
   await send(i,'leave')
   assert.equal(a.seats.filter(p=>p.cpu).length,i===8?1:0)
   assert.equal(a.seats.length,Math.max(2,9-i))
   assert.equal(a.start,start)
  }
  await send(10,'join')
  assert.deepEqual(a.seats.map(p=>p.id).sort(),['id10','id9'])
 })
}
test('expired visitors do not leave CPU fillers in multiplayer',async()=>{
 let a
 const join={game:'cycle',op:'join'}
 for(let i=0;i<4;i++)a=await advanceArena(a,'cycle',user(i),join,1000+i)
 a=await advanceArena(a,'cycle',user(2),null,9000)
 a=await advanceArena(a,'cycle',user(3),null,14000)
 assert.deepEqual(a.seats.map(p=>p.id),['id2','id3'])
 a=await advanceArena(a,'cycle',user(3),null,23000)
 assert.equal(a.seats.filter(p=>p.cpu).length,1)
})

test('world fighter retains two taps through a same-time poll and ignores replay',async()=>{
 let a,t=100000
 const run=async(i,op,seq,attacks)=>{a=await advanceArena(a,'fight',user(i),{game:'fight',round:a?.start,op,seq,attacks},t)}
 await run(0,'join',1);await run(1,'join',2)
 t=a.start
 await run(0,'punch',3,['punch','kick'])
 await run(0,'punch',3,['punch','kick'])
 assert.deepEqual(a.s.bout.people[0].buffer,['punch','kick'])
 t+=400
 await run(1,'block',4)
 assert.equal(a.s.bout.people[0].action,'leap')
 assert.equal(a.s.bout.people[0].buffer.length,0)
})

test('world Patang applies a batch of directional taps only once',async()=>{
 let a=await advanceArena(null,'kite',user(0),{game:'kite',op:'join'},100)
 const cmd={game:'kite',round:a.start,op:'left',turns:['left','left','right'],seq:5}
 for(let i=0;i<2;i++)a=await advanceArena(a,'kite',user(0),cmd,a.start)
 assert.ok(Math.abs(a.s.players[0].heading-(1-Math.PI/18))<1e-9)
})

test('world accepts one-touch combos once per sequence',async()=>{
 for(const key of ['power','spin','leap']){
  let a=await advanceArena(null,'fight',user(0),{game:'fight',op:'join'},1000)
  a=await advanceArena(a,'fight',user(1),{game:'fight',op:'join'},1010)
  const cmd={game:'fight',round:a.start,op:key,seq:3,attacks:[key]}
  for(let i=0;i<2;i++)a=await advanceArena(a,'fight',user(0),cmd,a.start)
  a=await advanceArena(a,'fight',user(1),null,a.start+625)
  assert.equal(a.s.bout.people[0].action,key)
  assert.deepEqual(a.s.bout.people[0].buffer,[])
 }
})
