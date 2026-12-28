import {round,shoot} from './engine.js'
import {placeStarters} from './positioning.js'
import {startGilli,playGilli,resolveGilli} from './gilli.js'
import {launchKites,advance,fly} from './kite.js'
import {launch,glide,pushBoat,race} from './boats.js'
import {match,step} from './fight.js'
import {controls,zoneAt} from './venues.js'

import {resolveLook} from "./gear.js"
const bot=i=>({name:'CPU '+(i+1),look:resolveLook(null,i),cpu:true})
function fresh(game,now,queue=[]){
 const seats=[queue.shift()||bot(0),queue.shift()||bot(1)]
 const start=now+(seats[0].cpu?1000:4500)
 const s={n:2,turn:0,players:seats.map((p,i)=>({name:p.name,cpu:!!p.cpu,wallet:0,nextMove:30+i*5}))}
 if(game==='kancha'){Object.assign(s,{...round(2),players:s.players});placeStarters(s)}
 if(game==='kite'){launchKites(s);s.clock=start}
 if(game==='gilli')startGilli(s)
 if(game==='boat'||game==='cycle'){
  launch(s,start-3500,game)
  s.players.forEach(p=>{p.cadence=210+Math.floor(Math.random()*47);p.pushAt=start})
 }
 if(game==='fight')s.bout=match(1)
 return {game,s,seats,queue,start,last:start,deadline:start+45000,next:start+800}
}
function replace(a,i,p){
 a.seats[i]=p
 if(p.cpu&&a.s.players[i].pushAt)a.s.players[i].pushAt=Math.max(a.last,a.s.players[i].pushAt)
 Object.assign(a.s.players[i],{cpu:!!p.cpu,name:p.name})
}
function points(a){
 const {s,game}=a
 return s.players.map((p,i)=>game==='fight'?s.bout.people[i].hp:game==='kite'?p.lives:
  game==='boat'||game==='cycle'?Math.floor(p.d):p.wallet)
}
function finish(a,now){
 const scores=points(a),[p,q]=a.s.players
 let winner=Math.sign(scores[0]-scores[1])
 if(!p.finish&&!q.finish&&a.game.match(/^(boat|cycle)$/))winner=Math.sign(p.d-q.d)
 if(p.finish||q.finish)winner=Math.sign((q.finish||Infinity)-(p.finish||Infinity))
 a.result=winner===0?'Draw':a.seats[winner>0?0:1].name+' wins'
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
   await shoot(s,active,auto?(Math.random()-.5)*.6:aim*.64,auto?.65+Math.random()*.34:power)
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
   const f=s.flight,j=1-i
   if(!f.runs[j]&&(a.seats[j].cpu?now>f.start+650:seat===j&&op==='catch')){
    const offset=a.seats[j].cpu?(Math.random()-.5)*6:0
    act(j,'catch',f.x+offset,f.z)
   }
  }else if(s.toss){
   if(botTurn?now-s.toss.start>=840:seat===i&&op==='hit')
    act(i,'hit',botTurn?Math.random()*1.6-.8:aim,now-s.toss.start)
  }else if(now>=a.next&&(botTurn||seat===i&&op==='lift'))act(i,'lift')
 }else if(game==='kite'){
  advance(s,now)
  if(seat>=0&&op&&s.turn>=0&&!s.players[seat].out)fly(s,seat,0,0,op)
 }else if(game==='fight'){
  const g=s.bout
  if(seat>=0&&op){
   const p=g.people[seat]
   if(op==='block')p.guard=now+850
   else p.pending=op
  }
  const total=Math.min(1400,now-a.last)
  for(let ms=0;ms<total;ms+=25){
   const seats={}
   a.seats.forEach((user,i)=>{
    if(user.cpu)return
    const p=g.people[i],q=g.people[1-i],d=Math.hypot(q.x-p.x,q.z-p.z)
    const attack=p.pending
    const ready=p.heldBy>=0||d<1.01
    seats[i]={x:d>1?(q.x-p.x)/d:0,z:d>1?(q.z-p.z)/d:0,block:p.guard>now,attack:ready?attack:''}
   })
   step(g,{seats},Math.min(25,total-ms)/1000)
   for(const [i,c] of Object.entries(seats))if(!c.attack&&(g.people[i].heldBy>=0||g.people[i].action))delete g.people[i].pending
  }
  if(g.winner!==null)s.turn=-1
 }else{
  s.players.forEach((p,i)=>{
   if(p.cpu){
    while(p.pushAt<=now&&p.pushAt<=s.end&&!p.finish){
     pushBoat(p,p.pushAt)
     p.pushAt+=p.cadence+Math.floor(Math.random()*45)
    }
   }else if(seat===i&&op==='push'&&now<=s.end)pushBoat(p,now)
   glide(p,Math.min(now,s.end))
  })
  race(s,0,null,null,now)
 }
 a.last=now
 if(s.turn<0||now>=a.deadline)finish(a,now)
}
export async function advanceArena(a,game,user,command,now){
 if(!a||now-(a.updated||0)>60000)a=fresh(game,now)
 const {id,name,look}=user
 const entry={id,name,look,seen:now}
 const expired=p=>p.id&&now-p.seen>12000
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
 if(cmd?.op==='join'&&seat<0&&!waiting){
  if(!a.end&&a.seats.every(p=>p.cpu)&&!a.queue.length)a=fresh(game,now,[entry])
  else if(now<a.start&&a.seats.some(p=>p.cpu)&&!a.queue.length)replace(a,a.seats.findIndex(p=>p.cpu),entry)
  else a.queue.push(entry)
 }
 if(a.end&&now>=a.end)a=fresh(game,now,a.queue)
 if(!a.end&&now>=a.start){
  const valid=seat>=0&&cmd&&cmd.round===a.start&&Object.hasOwn(controls[game],cmd.op)&&Number.isSafeInteger(cmd.seq)&&cmd.seq!==a.seats[seat].seq
  if(valid)a.seats[seat].seq=cmd.seq
  await play(a,now,seat,valid?cmd:null)
 }
 a.updated=now
 return a
}
function snapshot(a,id,now){
 const seat=a.seats.findIndex(p=>p.id===id)
 const {game,s,start,result,deadline,next,replay}=a
 const seats=a.seats.map(({name,look,cpu})=>({name,look,cpu}))
 const state={...s}
 if(game==='kancha')state.balls=s.balls
 return {game,s:state,start,now,result,next,deadline,seat,seats,scores:points(a),
  replay:replay&&now<next?replay:null,queue:a.queue.findIndex(p=>p.id===id)+1}
}
const local=new Map()
export async function syncArena(db,session,profile,command){
 const game=zoneAt(profile.x,profile.z)
 if(!game)return null
 const code='arena:'+session.world+':'+game
 const id=session.id
 for(let attempt=0;attempt<5;attempt++){
  let row
  if(db){
   const {data,error}=await db.from('nostalgia_rooms').select('revision,state').eq('code',code).maybeSingle()
   if(error)throw error
   row=data
  }else row=local.get(code)
  const now=Date.now(),old=row?.state
  const member=old&&[...old.seats,...old.queue].find(p=>p.id===id)
  if(old&&!command&&now-old.updated<150&&(!member||now-member.seen<3000))return snapshot(old,id,now)
  const state=await advanceArena(structuredClone(old),game,{...profile,id},command,now)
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
  return snapshot(state,id,now)
 }
 throw Error('Arena busy')
}
