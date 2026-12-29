import test from 'node:test'
import assert from 'node:assert/strict'
import {practiceBoats,standings,race,launch,pushBoat} from './boats.js'

test('each tap propels a boat and friction brings it to rest even during a long pause',()=>{
 const s=practiceBoats(2,'Me'),t=s.start
 assert.equal(standings(s,t+100)[0].d,0)
 race(s,0,[t,t,t+80],t,t+100)
 const me=at=>standings(s,t+at).find(p=>p.i===0)
 assert.ok(me(100).v>0)
 assert.equal(me(1000).v,0)
 assert.equal(me(10000).d,me(1000).d)
 assert.ok(Math.abs(me(1000).d-4.1**2/18)<1e-6)
 assert.equal(standings(s,t+60000)[0].d,75)
})
test('online race ignores invalid strokes, finishes, and resets for rematch',()=>{
 const s=practiceBoats(2,'Me'),t=s.start
 s.local=false
 race(s,0,[t-1,t+10000,NaN],t,t)
 assert.equal(s.players[0].v,0)
 for(let i=0;i<120&&s.turn>=0;i++){
  const now=t+i*160
  race(s,1,[now],t,now)
 }
 assert.equal(s.turn,-1)
 assert.equal(standings(s,s.end)[0].i,1)
 assert.equal(standings(s,s.end)[0].d,75)
 launch(s,t+25000)
 race(s,1,[s.start],t,s.start)
 assert.equal(s.players[1].v,0)
 assert.equal(s.turn,0)
})
test('ten seats can race and an abandoned room times out',()=>{
 const s=practiceBoats(10,'Me')
 assert.equal(standings(s,s.start+1000).length,10)
 s.local=false
 race(s,0,null,null,s.end)
 assert.equal(s.turn,-1)
})
test('Kainchi cycling retains the race type through finish and rematch',()=>{
 const s=practiceBoats(4,'Rohit','cycle')
 s.seed=0
 assert.equal(s.game,'cycle')
 const start=s.start
 for(let i=0;i<110;i++)race(s,0,[start+i*160],start,start+i*160)
 assert.equal(s.turn,-1)
 assert.equal(standings(s,s.end)[0].i,0)
 launch(s,start+20000)
 assert.equal(s.game,'cycle')
 assert.equal(s.players[0].d,0)
})
for(const game of ['boat','cycle']){
 test(game+' bots slow down for a trailing player without jumping back',()=>{
  const s=practiceBoats(4,'Me',game)
  s.seed=483
  const cpu=(ms)=>standings(s,s.start+ms).find(p=>p.i===1)
  const past=cpu(2400).d
  const idle=cpu(10000).d
  for(let t=s.start+2500;t<s.end;t+=333)pushBoat(s.players[0],t)
  assert.equal(cpu(2400).d,past)
  assert.ok(cpu(10000).d>idle)
  assert.equal(standings(s,s.end)[0].i,0)
  const first=cpu(9000).d
  assert.equal(cpu(9000).d,first)
  s.seed=123456789
  assert.notEqual(cpu(9000).d,first)
 })
}
test('a practice rival can chase, pass and lose the lead again',()=>{
 const s=practiceBoats(4,'Me','cycle')
 s.seed=0
 for(let elapsed=0;elapsed<=12600;elapsed+=300){
  const t=s.start+elapsed
  pushBoat(s.players[0],t)
  const rows=standings(s,t)
  if(elapsed===1800)assert.ok(rows[0].i===0&&rows[0].d-rows[1].d>3)
  if(elapsed===11700)assert.notEqual(rows[0].i,0)
  if(elapsed===12600)assert.equal(rows[0].i,0)
 }
})

import {raceMotion,projectedRace} from './raceMotion.js'
import {glide} from './boats.js'
for(const game of ['boat','cycle']){
 test(game+' preserves pending strokes through spectator projections and acknowledgements',()=>{
  const s=practiceBoats(2,'Me',game),t=s.start
  s.local=false
  const base=s.strokeBase={...s.players[0],strokes:undefined}
  glide(s.players[0],t+470)
  const taps=[t+10,t+225,t+440]
  const me=()=>projectedRace(s,taps,t+550).find(p=>p.i===0)
  const predicted=me()
  assert.ok(predicted.d>1)
  assert.equal(base.d,0)
  for(const stamp of taps)pushBoat(base,stamp)
  assert.equal(me().d,predicted.d)
  assert.equal(me().v,predicted.v)
 })
 test(game+' coasts between normal taps and stops smoothly at 30, 60 and 120 fps',()=>{
  for(const hz of [30,60,120]){
   const draw=raceMotion(),p={i:0,t:0,d:0,last:-200,v:0}
   let last=0
   for(let i=0;i<=hz*4;i++){
    const t=i*1000/hz
    if(i%Math.round(hz/3)===0&&t<2500)pushBoat(p,t)
    const target={...p};glide(target,t)
    const [row]=draw([target],1/hz)
    assert.ok(row.d>=last&&row.d<=target.d&&row.d-last<=6/hz+1e-6)
    if(t>400&&t<2500)assert.ok(row.d>last)
    last=row.d
   }
   glide(p,4000)
   assert.ok(Math.abs(last-p.d)<.001)
  }
 })
}
test('late corrections cannot teleport or reverse a racer',()=>{
 const draw=raceMotion(),at=d=>draw([{i:0,d,v:4}],1/60)[0].d
 assert.equal(at(10),10)
 assert.equal(at(9),10)
 assert.ok(at(14)<10.17)
})
