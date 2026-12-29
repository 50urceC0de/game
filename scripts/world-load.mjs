// Local-only HTTP exercise. Each scenario gets a clean in-memory server.
import {spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {setTimeout as sleep} from 'node:timers/promises'
import {venues} from '../venues.js'
import assert from 'node:assert/strict'
const games=Object.keys(venues),port=31885,url='http://127.0.0.1:'+port+'/api/world'
const quantile=(xs,q)=>xs.sort((a,b)=>a-b)[Math.ceil(xs.length*q)-1]
async function scenario(n,single){
 const child=spawn(process.execPath,['server.js'],{env:{PATH:process.env.PATH,PORT:String(port)},stdio:'ignore'})
 try{
  for(let i=0;i<60;i++){
   await sleep(50)
   assert.equal(child.exitCode,null)
   try{if((await fetch(url)).status===405)break}catch{}
  }
  const clients=Array.from({length:n},(_,i)=>{
   const game=single||games[i%6], [x,z]=venues[game]
   return {game,play:true,body:{x,z,name:'Test '+i,token:randomUUID(),a:0,j:0,look:4+i%10}}
  })
  let completed=0,errors=0,bytes=0,inputs=0,acked=0,seq=0
  const times=[],controlTimes=[]
  async function send(c,cmd,timed=false){
   const start=performance.now()
   try{
    const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...c.body,command:cmd}),signal:AbortSignal.timeout(4000)})
    const data=await r.text(),d=JSON.parse(data),a=d.arena
    if(!r.ok||d.arenaError||a?.game!==c.game||!d.world||d.count>4||(c.world&&d.world!==c.world))throw Error('wrong arena')
    if(timed){
     times.push(performance.now()-start);bytes+=data.length
     if(c.play&&a.result&&!c.finished){c.finished=true;completed++}
     if(!c.finished&&((a.seat>=0)!==c.play||a.start!==c.a.start))throw Error('seat or round lost')
     if(cmd&&(!a.result||a.ack===cmd.seq)){inputs++;controlTimes.push(performance.now()-start);if(a.ack===cmd.seq)acked++}
    }
    c.world=d.world;c.a=a
   }catch(err){if(errors++<2)console.error(c.game,err.message)}
  }
  await Promise.all(clients.map(c=>send(c)))
  await Promise.all(clients.filter(c=>c.play).map(c=>send(c,{op:'join',game:c.game,round:c.a?.start})))
  await Promise.all(clients.map(c=>send(c)))
  assert.equal(errors,0)
  const worlds=new Set(clients.map(c=>c.world)).size
  assert.equal(worlds,Math.ceil(n/4))
  for(const {world,game:g} of clients){
   const group=clients.filter(c=>c.world===world&&c.game===g&&c.play)
   assert.equal(new Set(group.map(c=>c.a.seat)).size,group.length)
   assert.ok(group.every(c=>c.a.seat>=0&&c.a.s.n===Math.max(2,group.length)))
  }
  await sleep(Math.max(0,clients[0].a.start-Date.now()+5))
  const begin=performance.now(),duration=9000
  await Promise.all(clients.map(async(c,i)=>{
   await sleep(i*190/n)
   let tick=0
   while(performance.now()-begin<duration){
    const before=performance.now(),{s,start,seat,now,next}=c.a
    const game=c.game
    let op
    if(c.play&&!c.finished){
     if(game==='fight')op=tick%14===4?'kick':tick%7===2?'block':'move'
     if(game==='kite'&&!s.players[seat].out&&tick%3===0)op='pull'
     if(game==='kancha'&&seat===s.turn&&now>=next)op='shoot'
     if(game==='gilli'&&seat===s.turn&&!s.flight&&now>=next)op=s.toss?(now-s.toss.start>=700?'hit':null):'lift'
     if((game==='boat'||game==='cycle')&&tick%2===0)op='push'
    }
    
    await send(c,op?{op,game,round:start,seq:++seq,serial:s.serial,x:0,z:seat%2?1:-1,taps:[Date.now()-210,Date.now()-10],power:.7,angle:1.32}:undefined,true)
    tick++
    await sleep(Math.max(0,200-(performance.now()-before)))
   }
  }))
  console.log(JSON.stringify({game:single||'mixed',clients:n,worlds,requests:times.length,completed,errors,inputs,acked,rps:Math.round(times.length*1000/(performance.now()-begin)),p50:Math.round(quantile(times,.5)),p95:Math.round(quantile(times,.95)),p99:Math.round(quantile(times,.99)),inputP95:Math.round(quantile(controlTimes,.95)),bytes:Math.round(bytes/times.length)}))
  if(errors||acked!==inputs||times.length<n*40)process.exitCode=1
 }finally{child.kill();await sleep(150)}
}
if(!process.argv.includes('--mixed-only'))for(const count of [2,4,10])await scenario(count,'fight')
for(const count of [6,12,30,60,100])await scenario(count)
