import {test} from 'node:test'
import assert from 'node:assert/strict'
import {resumePractice} from './reload.js'
import {practiceBoats,pushBoat} from './boats.js'
import {practiceRound} from './kanchaCPU.js'
import {practiceMatch} from './kite.js'
import {gilliPractice} from './gilli.js'
import {match} from './fight.js'

test('race reload preserves stroke positions and elapsed time',()=>{
 for(const game of ['boat','cycle']){
  const s=practiceBoats(3,'R',game)
  pushBoat(s.players[0],s.start+90)
  const record={kind:'practice:'+game,time:s.start+100,data:s}
  const now=record.time+2000
  const r=resumePractice(game,record,now)
  assert.equal(r.end-now,s.end-record.time)
  assert.equal(r.players[0].strokes[0],now-10)
  assert.equal(r.players[0].v,s.players[0].v)
  assert.equal(r.players[0].t,s.players[0].t+2000)
 }
})
test('practice saves do not cross games and Gilli timers move with reload',()=>{
 for(const [game,s] of [['kancha',practiceRound(3,0)],['kite',practiceMatch(3)],['gilli',gilliPractice(3,'R')]]){
  if(game==='gilli')s.toss={start:950,end:1600}
  const record={kind:'practice:'+game,time:1000,data:s}
  assert.equal(resumePractice('cycle',record,1100),null)
  const r=resumePractice(game,record,1100)
  assert.deepEqual(r.players,s.players)
  if(s.toss)assert.deepEqual(r.toss,{start:1050,end:1700})
 }
})
test('refresh restores host round only for a matching URL and explicit cleanup clears it',async t=>{
 const data=new Map(),bus=new EventTarget()
 const original=performance
 Object.assign(globalThis,{window:bus,document:bus,sessionStorage:{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k),removeItem:k=>data.delete(k)},location:{href:'http://localhost/?game=fight&mode=cpu'},performance:{getEntriesByType:()=>[{type:'reload'}]}})
 t.after(()=>{globalThis.performance=original;for(const k of ['window','document','sessionStorage','location'])delete globalThis[k]})
 const {checkpoint}=await import('./reload.js?start')
 const game=match(2)
 const remove=checkpoint('fight',()=>({round:1,size:2,game}))
 game.people[0].hp=47
 bus.dispatchEvent(new Event('pagehide'))
 const saved=await import('./reload.js?restored')
 assert.equal(saved.restored('fight').game.people[0].hp,47)
 bus.dispatchEvent(new Event('pagehide'))
 location.href='http://localhost/'
 assert.equal((await import('./reload.js?other')).restored('fight'),null)
 remove()
 assert.equal(data.size,0)
})

test('both online seats resume after start in all six games',async()=>{
 const {action}=await import('./api/room.js')
 for(const game of ['kancha','kite','gilli','boat','cycle','fight']){
  const fight=game==='fight'
  const players=['A','B'].map(name=>({token:name.repeat(32),name}))
  const host=await action({...players[0],game,op:fight?'fightCreate':'create',n:fight?1:2})
  const send=(i,op,data={})=>action({...players[i],code:host.code,op,...data})
  const guest=await send(1,fight?'fightJoin':'join',{invite:host.links?.[1]})
  const session=i=>[host,guest][i].slots?.[i]?.session
  for(const i of [0,1])await send(i,fight?'fightReady':'ready',{look:4+i,asset:fight?4+i:1,ground:0,confirmed:true,session:session(i)})
  const started=await send(0,fight?'fightStart':'start',{round:0,session:session(0)})
  for(const i of [0,1]){
   const back=await send(i,fight?'fightJoin':'resume')
   assert.equal(back.seat,i)
   assert.equal(back.code,host.code)
   if(fight)assert.equal(back.round,started.round)
   else assert.equal(back.lobby,false)
  }
 }
})
