import {validateGear} from "./gear.js"
import {randomBytes,createHmac} from 'node:crypto'
const id=()=>randomBytes(12).toString('hex')
export function ice(){
 const servers=[{urls:'stun:stun.l.google.com:19302'}]
 const {TURN_URL,TURN_SECRET}=process.env
 if(TURN_URL&&TURN_SECRET){
  const username=Math.floor(Date.now()/1000+3600)+':'+id()
  servers.push({urls:TURN_URL.split(','),username,credential:createHmac('sha1',TURN_SECRET).update(username).digest('base64')})
 }
 return servers
}
export async function fightRoom(b,key,code,load,save){
 const {op,n,invite,name,to,kind,description}=b
 const create=op==='fightCreate'
 if(create&&(!Number.isInteger(n)||n<1||n>5))throw Error('Choose 1–5 per side')
 const s=create?{game:'fight',n,rev:0,slots:Array(n*2).fill(null),plans:[{},{}],links:[id(),id()],mail:{},round:0,expires:Date.now()+3600000}:await load(code)
 if(!s||s.game!=='fight'||s.expires<Date.now())throw Error('Fight room expired')
 let seat=s.slots.findIndex(p=>p?.key===key)
 let write=false
 if(seat<0&&(create||op==='fightJoin')){
  const team=create?0:s.links.indexOf(invite)
  if(team<0||s.round)throw Error('Use your private team link before the match starts')
  seat=s.slots.findIndex((p,i)=>!p&&Math.floor(i/s.n)===team)
  if(seat<0)throw Error('Team full')
  if(typeof name!=='string'||!name.trim())throw Error('Enter your name')
  s.slots[seat]={key,name:name.trim().slice(0,18),session:id()}
  write=true
 }
 if(seat<0)throw Error('Join your team first')
 const team=Math.floor(seat/s.n)
 if(op==='fightJoin'&&!write){s.slots[seat].session=id();write=true}
 if(!create&&op!=='fightJoin'&&s.slots[seat].session!==b.session)throw Error('Session replaced')
 const captain=s.slots.findIndex((p,i)=>p&&Math.floor(i/s.n)===team)
 if(op==='fightPlan'){
  if(seat!==captain||s.round)throw Error('Captain only before start')
  const {index,x,z,order}=b
  if(!Number.isInteger(index)||Math.floor(index/s.n)!==team||!Number.isFinite(x)||!Number.isFinite(z)||
    Math.abs(x)>4||z<1||z>5||!['Auto','Focus','Follow','Guard'].includes(order))throw Error('Invalid plan')
  s.plans[team][index]={x,z,order};write=true
 }
 if(op==='fightRelay'){
  if(!s.round||s.round!==b.round)return {}
  // Separate per-seat mailboxes avoid competing writes to the room revision.
  const row=i=>'duel-'+code+'-'+i
  const packet=b.packet
  if(!packet||JSON.stringify(packet).length>(seat?800:16000))throw Error('Invalid packet')
  const old=await load(row(seat))
  await save(row(seat),{rev:old?.rev||0,session:b.session,round:s.round,packet,at:Date.now()},!old)
  const ids=seat?[0]:s.slots.flatMap((p,i)=>p&&i&&b.ids?.includes(i)?[i]:[])
  const packets={}
  await Promise.all(ids.map(async i=>{
   const v=await load(row(i))
   if(v&&v.round===s.round&&v.session===s.slots[i]?.session&&Date.now()-v.at<3000)packets[i]=v.packet
  }))
  return {packets}
 }
 if(op==='fightReady'){
  if(s.round)throw Error('Match already started')
  validateGear(b.asset,0,'fight')
  Object.assign(s.slots[seat],{asset:b.asset,confirmed:b.confirmed===true})
  write=true
 }
 if(op==='fightStart'){
  if(seat!==0||b.round!==s.round||!s.slots.slice(s.n).some(Boolean))throw Error('Host only')
  if(!s.round&&s.slots.some(p=>!p?.confirmed))throw Error('Waiting for players')
  s.round++;write=true
 }
 if(op==='fightSignal'){
  if(!Number.isInteger(to)||!s.slots[to]||to===seat||s.slots[to].session!==b.peer)throw Error('Peer unavailable')
  if(kind==='voice'){
   if(Math.floor(to/s.n)!==team)throw Error('Teammates only')
  }else if(kind!=='play'||(seat!==0&&to!==0))throw Error('Invalid channel')
  if(!description||description.type!==(seat<to?'offer':'answer')||typeof description.sdp!=='string'||description.sdp.length>16000)throw Error('Invalid session')
  s.mail[kind+':'+seat+':'+to]={from:seat,to,kind,peer:b.peer,session:b.session,id:id(),description:{type:description.type,sdp:description.sdp}}
  write=true
 }
 if(op==='fightLeave'){
  if(!seat)s.expires=0
  s.slots[seat]=null;write=true
 }
 if(write)await save(code,s,create)
 if(op==='fightLeave'||op==='fightSignal')return {ok:true}
 return {code,seat,captain,plan:s.plans[team],setup:!seat&&s.round?Object.assign({},...s.plans):undefined,n:s.n,round:s.round,rev:s.rev,slots:s.slots.map(p=>p&&({name:p.name,session:p.session,asset:p.asset,confirmed:!!p.confirmed})),
  links:seat===0?s.links:undefined,ice:create||op==='fightJoin'?ice():undefined,
  mail:Object.values(s.mail).filter(m=>m.to===seat&&m.peer===s.slots[seat].session&&m.session===s.slots[m.from]?.session&&!b.seen?.includes(m.id))}
}
