import {matchAudio} from './matchAudio.js'
import {round,shoot} from './engine.js'
import {placeStarters} from './positioning.js'
import {startGilli,playGilli,resolveGilli} from './gilli.js'
import {launchKites,advance,fly} from './kite.js'
import {launch,glide,pushBoat,race} from './boats.js'
import {match,step,enqueue} from './fight.js'
import {controls,zoneAt,canJoin} from './venues.js'

import {resolveLook} from "./gear.js"
const bot=i=>({name:'CPU '+(i+1),look:resolveLook(null,i),cpu:true})
const capacity=10
function fresh(game,now,queue=[]){
 const seats=queue.splice(0,capacity)
 while(seats.length<2)seats.push(bot(seats.length))
 const n=seats.length
 const start=now+(seats[0].cpu?1000:4500)
 const s={game,n,turn:0,players:seats.map((p,i)=>({name:p.name,look:p.look,cpu:!!p.cpu,wallet:0,nextMove:30+i*5}))}
 if(game==='kancha'){Object.assign(s,{...round(n),players:s.players});placeStarters(s)}
 if(game==='kite'){launchKites(s);s.clock=start
  const roofs=Array.from({length:capacity},(_,i)=>i)
  for(const p of s.players)p.roof=roofs.splice(Math.floor(Math.random()*roofs.length),1)[0]}
 if(game==='gilli')startGilli(s)
 if(game==='boat'||game==='cycle'){
  launch(s,start-3500,game)
  s.players.forEach(p=>{p.cadence=210+Math.floor(Math.random()*47);p.pushAt=start})
 }
 if(game==='fight'){
  const size=Math.ceil(n/2)
  s.bout=match(size)
  s.bout.people=seats.map((_,i)=>{
   const team=i%2,p=s.bout.people[team*size+Math.floor(i/2)]
   return {...p,i,target:team?0:1}
  })
 }
 return {game,s,seats,queue,demo:!!seats[0].cpu,start,last:start,deadline:start+(seats[0].cpu?45000:game==='gilli'?300000:game==='kancha'?180000:60000),next:start+800}
}
function replace(a,i,p){
 a.seats[i]=p
 if(a.s.bout)Object.assign(a.s.bout.people[i],{buffer:[],input:null,guard:0,chainUntil:0})
 if(p.cpu&&a.s.players[i].pushAt)a.s.players[i].pushAt=Math.max(a.last,a.s.players[i].pushAt)
 Object.assign(a.s.players[i],{cpu:!!p.cpu,name:p.name,look:p.look})
}
// Grow or compact a live round without resetting the remaining players.
function resize(a,indices,extra,now){
 const {game,s}=a
 const seats=indices.map(i=>a.seats[i]).concat(extra)
 const n=seats.length
 const seed=fresh(game,a.start-4500,seats.slice()).s
 const kept=indices.map(i=>s.players[i])
 const added=seed.players.slice(kept.length)
 if(game==='kite'){
  const free=Array.from({length:capacity},(_,i)=>i).filter(r=>!kept.some(p=>p.roof===r))
  for(const p of added){
   p.roof=free.splice(Math.floor(Math.random()*free.length),1)[0]
   p.safe=s.tick+80
  }
  s.contacts={};s.cut=null
 }
 if(game==='cycle'||game==='boat'){
  for(const p of added){p.t=Math.max(a.start,now);p.last=p.t-200}
 }
 const turn=indices.indexOf(s.turn)
 if(game==='kancha'||game==='gilli'){
  if(turn<0){
   s.turn=indices.findIndex(i=>i>s.turn)
   if(s.turn<0)s.turn=0
   a.next=Math.max(a.start,now)+600
   if(game==='gilli'){s.flight=null;s.toss=null;s.shots=0;s.serial++}
  }else s.turn=turn
 }
 if(game==='gilli'&&s.flight){
  const runs={}
  indices.forEach((old,i)=>{if(s.flight.runs[old])runs[i]=s.flight.runs[old]})
  s.flight.runs=runs
 }
 if(game==='kancha'){
  if(now<a.start){s.r=seed.r;s.balls=seed.balls}
  s.shooter=indices.indexOf(s.shooter)
  if(s.shooter<0)delete a.replay
 }
 if(game==='fight'){
  const old=s.bout.people
  s.bout.people=seed.bout.people.map((base,i)=>{
   const p=old[indices[i]]
   return p?{...p,i,team:base.team,target:base.target,heldBy:-1,holding:-1,grip:0}:base
  })
 }
 s.players=kept.concat(added);s.n=n;a.seats=seats
 if(game==='kancha'&&s.players[s.turn]?.out){
  s.turn=s.players.findIndex(p=>!p.out)
  if(s.turn<0)finish(a,now)
 }
 if(game==='kancha'&&(now<a.start||added.length)){
  const original=kept.map(p=>p.pos)
  placeStarters(s)
  if(now>=a.start)kept.forEach((p,i)=>{p.pos=original[i]})
 }
 delete s.audioMark
}
function reconcile(a,now){
 if(a.end)return now>=a.end?fresh(a.game,now,a.queue):a
 const humans=a.seats.filter(p=>!p.cpu).length
 if(!humans){
  if(a.queue.length||!a.demo)return fresh(a.game,now,a.queue)
  return a
 }
 // Consume vacated seats first, including the solo player's CPU opponent.
 for(let i=0;i<a.seats.length&&a.queue.length;i++){
  if(a.seats[i].cpu&&!a.s.players[i].out&&!a.s.players[i].finish&&(!a.s.bout||a.s.bout.people[i].hp>0))
   replace(a,i,a.queue.shift())
 }
 const keep=a.seats.flatMap((p,i)=>p.cpu?[]:[i])
 const extra=a.queue.splice(0,capacity-keep.length)
 if(keep.length===1&&!extra.length)keep.push(a.seats.findIndex(p=>p.cpu))
 if(keep.length!==a.seats.length||extra.length)resize(a,keep,extra,now)
 return a
}
function points(a){
 const {s,game}=a
 return s.players.map((p,i)=>game==='fight'?s.bout.people[i].hp:game==='kite'?p.lives:
  game==='boat'||game==='cycle'?Math.floor(p.d):p.wallet)
}
function finish(a,now){
 const scores=points(a),{s,game}=a
 if(game==='fight'){
  const total=team=>s.bout.people.reduce((v,p)=>v+(p.team===team?p.hp:0),0)
  const diff=total(0)-total(1)
  a.result=diff===0?'Draw':'Team '+(diff>0?1:2)+' wins'
 }else{
  const values=s.players.map((p,i)=>game==='boat'||game==='cycle'?p.finish?1e12-(p.finish-a.start):p.d:scores[i])
  const best=Math.max(...values)
  a.result=values.filter(v=>v===best).length>1?'Draw':a.seats[values.indexOf(best)].name+' wins'
 }
 a.end=now+3500
}
async function play(a,now,seat,cmd){
 const {s,game}=a
 const active=s.turn,auto=a.seats[active]?.cpu||now-a.next>7500
 const aim=Number.isFinite(cmd?.aim)?Math.max(-1,Math.min(1,cmd.aim)):0
 const op=cmd?.op
 if(game==='kancha'){
  if(now>=a.next&&(auto||seat===active&&op==='shoot')){
   const power=Number.isFinite(cmd?.power)?Math.max(.1,Math.min(1,cmd.power)):.8
   await shoot(s,active,auto?(Math.random()-.5)*.6:Number.isFinite(cmd.angle)?Math.max(-1.5,Math.min(1.5,cmd.angle)):aim*.64,auto?.65+Math.random()*.34:power)
   // Sample the physics replay; cap the JSON row and animate for every viewer.
   const frames=s.frames.filter((_,i)=>i%4===0).map(frame=>frame.map(pair=>pair.map(v=>Math.round(v*100)/100)))
   a.replay={at:now,frames};delete s.frames
   a.next=now+Math.min(3000,frames.length*160)+500
  }
 }else if(game==='gilli'){
  if(resolveGilli(s,now))a.next=now+850
  if(s.turn<0){finish(a,now);return}
  const i=s.turn,botTurn=a.seats[i].cpu||now-a.next>7500
  const act=(who,mode,x=0,y=0)=>playGilli(s,who,{mode,x,y,serial:s.serial},now)
  if(s.flight){
   const f=s.flight
   a.seats.forEach(({cpu},j)=>{
    if(i===j||f.runs[j])return
    if(cpu&&now>f.start+650)act(j,'catch',f.x+(Math.random()-.5)*8,f.z)
    else if(seat===j&&op==='catch'&&[cmd.x,cmd.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=60))act(j,'catch',cmd.x,cmd.y)
   })
  }else if(s.toss){
   if(botTurn?now-s.toss.start>=840:seat===i&&op==='hit')
    act(i,'hit',botTurn?Math.random()*1.6-.8:aim,botTurn?now-s.toss.start:cmd.y)
  }else if(now>=a.next&&(botTurn||seat===i&&op==='lift'))act(i,'lift')
 }else if(game==='kite'){
  advance(s,now)
  if(seat>=0&&op&&s.turn>=0&&!s.players[seat].out){
   const turns=Array.isArray(cmd.turns)&&['left','right'].includes(op)?cmd.turns.slice(0,12).filter(k=>k==='left'||k==='right'):[op]
   for(const mode of turns)fly(s,seat,0,0,mode)
  }
 }else if(game==='fight'){
  const g=s.bout
  if(seat>=0&&op){
   const p=g.people[seat]
   if([cmd.x,cmd.z].every(Number.isFinite))p.input={x:Math.max(-1,Math.min(1,cmd.x)),z:Math.max(-1,Math.min(1,cmd.z)),until:now+450}
   p.guard=op==='block'||cmd.block===true?now+550:0

  }
  const total=Math.min(1400,now-a.last)
  const accept=()=>{if(seat>=0&&op)enqueue(g.people[seat],Array.isArray(cmd.attacks)?cmd.attacks:[op])}
  if(total<=0)accept()
  for(let ms=0;ms<total;ms+=25){
   if(ms+25>=total)accept()
   const seats={}
   a.seats.forEach((user,i)=>{
    if(user.cpu)return
    const p=g.people[i]
    seats[i]={x:p.input?.until>now?p.input.x:0,z:p.input?.until>now?p.input.z:0,block:p.guard>now}
   })
   step(g,{seats},Math.min(25,total-ms)/1000)
  }
  if(g.winner!==null)s.turn=-1
 }else{
  if(op==='push'&&Array.isArray(cmd.taps))race(s,seat,cmd.taps,s.start,now)
  s.players.forEach((p,i)=>{
   if(p.cpu){
    while(p.pushAt<=now&&p.pushAt<=s.end&&!p.finish){
     pushBoat(p,p.pushAt)
     p.pushAt+=p.cadence+Math.floor(Math.random()*45)
    }
   }else if(seat===i&&op==='push'&&!cmd.taps&&now<=s.end)pushBoat(p,now)
   // Human inputs arrive in batches. Preserve the last accepted stroke time
   // so spectator polling cannot invalidate taps still travelling to the server.
   if(p.cpu)glide(p,Math.min(now,s.end))
  })
  race(s,0,null,null,now)
  if(s.turn<0||now>=a.deadline)s.players.forEach(p=>glide(p,Math.min(now,s.end)))
 }
 a.last=now
 if(s.turn<0||now>=a.deadline)finish(a,now)
}
export async function advanceArena(a,game,user,command,now){
 if(!a||now-(a.updated||0)>60000||!a.s.game)a=fresh(game,now)
 const {id,name,look}=user
 const entry={id,name,look,seen:now}
 const expired=p=>p.id&&p.id!==id&&now-p.seen>12000
 a.queue=a.queue.filter(p=>!expired(p))
 a.seats.forEach((p,i)=>{if(expired(p))replace(a,i,bot(i))})
 let seat=a.seats.findIndex(p=>p.id===id)
 const waiting=a.queue.find(p=>p.id===id)
 if(waiting)waiting.seen=now
 if(seat>=0)a.seats[seat].seen=now
 const cmd=command?.game===game&&command?.round===a.start?command:null
 if(cmd?.op==='leave'){
  if(seat>=0)replace(a,seat,bot(seat))
  a.queue=a.queue.filter(p=>p.id!==id)
  seat=-1
 }
 if(command?.game===game&&command.op==='join'&&seat<0&&!waiting)a.queue.push(entry)
 a=reconcile(a,now)
 seat=a.seats.findIndex(p=>p.id===id)
 if(!a.end&&now>=a.start){
  const valid=seat>=0&&cmd&&cmd.round===a.start&&(game!=='gilli'||cmd.serial==null||cmd.serial===a.s.serial)&&Object.hasOwn(controls[game],cmd.op)&&Number.isSafeInteger(cmd.seq)&&cmd.seq>(a.seats[seat].seq??-1)
  if(valid)a.seats[seat].seq=cmd.seq
  await play(a,now,seat,valid?cmd:null)
 }
 matchAudio(a.s,now,!!a.end,420)
 a.updated=now
 return a
}
function snapshot(a,id,now){
 const seat=a.seats.findIndex(p=>p.id===id)
 const {game,s,start,result,deadline,next,replay}=a
 const seats=a.seats.map(({name,look,cpu})=>({name,look,cpu}))
 const state={...s}
 if((game==='boat'||game==='cycle')&&seat>=0)state.strokeBase={...s.players[seat]}
 if(game==='boat'||game==='cycle')state.players=s.players.map(p=>{
  const copy={...p}
  glide(copy,Math.min(now,s.end))
  return copy
 })
 return {ack:a.seats[seat]?.seq,open:!a.end&&a.seats.filter(p=>!p.cpu).length<capacity&&!a.queue.length,game,s:state,start,now,result,next,deadline,seat,seats,scores:points({...a,s:state}),
  replay:replay&&now<next?replay:null,queue:a.queue.findIndex(p=>p.id===id)+1}
}
const local=new Map()
// Requests hitting one worker for the same venue can share a read and a
// revision-checked write. Other workers still arbitrate through the database.
const batches=new WeakMap()
export async function syncArena(db,session,profile,command){
 const game=zoneAt(profile.x,profile.z)
 if(!game)return null
 if(command?.op==='join'&&!canJoin(game,profile.x,profile.z))command=null
 const code='arena:'+session.world+':'+game
 const item={id:session.id,profile,command}
 if(!db)return (await processBatch(null,code,game,[item]))[0]
 if(!batches.has(db))batches.set(db,new Map())
 const rooms=batches.get(db)
 return new Promise((resolve,reject)=>{
  if(!rooms.has(code)){
   rooms.set(code,[])
   setTimeout(async()=>{
    while(rooms.get(code).length){
     const items=rooms.get(code).splice(0,100)
     try{
      const results=await processBatch(db,code,game,items)
      items.forEach((r,i)=>r.resolve(results[i]))
     }catch(e){items.forEach(r=>r.reject(e))}
    }
    rooms.delete(code)
   },5)
  }
  rooms.get(code).push({...item,resolve,reject})
 })
}
async function processBatch(db,code,game,items){
 for(let attempt=0;attempt<12;attempt++){
  let row
  if(db){
   const {data,error}=await db.from('nostalgia_rooms').select('revision,state').eq('code',code).maybeSingle()
   if(error)throw error
   row=data
  }else row=local.get(code)
  const old=row?.state,now=Math.max(Date.now(),old?.updated||0)
  const reply=a=>items.map(({id})=>snapshot(a,id,now))
  const members=old?[...old.seats,...old.queue]:[]
  const work=items.filter(({id,command})=>command||members.some(p=>p.id===id&&now-p.seen>=3000))
  if(!work.length){
   if(old&&now-old.updated<(game==='fight'?75:150))return reply(old)
   work.push(items[0])
  }
  let state=structuredClone(old)
  for(const {id,profile,command} of work)
   state=await advanceArena(state,game,{...profile,id},command,now)
  const record={code,state,revision:(row?.revision||0)+1}
  if(db){
   const table=db.from('nostalgia_rooms')
   const {data,error}=await (row?table.update(record).eq('code',code).eq('revision',row.revision):table.insert(record)).select('revision')
   if(error&&error.code!=='23505')throw error
   if(!data?.length)continue
  }else{
   if(local.get(code)!==row)continue
   local.set(code,record)
  }
  return reply(state)
 }
 throw Error('Arena busy')
}
