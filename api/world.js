import {inWorld} from '../worldBounds.js'
import {nearby} from '../proximity.js'
import {ice} from '../fightRoom.js'
import {modelIds} from '../gear.js'
import {checkFood} from '../streetFood.js'
import {syncFair} from '../fairServer.js'
import {inFair} from '../rides.js'
import {zoneAt} from '../venues.js'
import {syncArena} from '../arena.js'
import {createClient} from '@supabase/supabase-js'
import {createHash,randomUUID} from 'node:crypto'
const {SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,VERCEL}=process.env
const db=SUPABASE_URL&&SUPABASE_SERVICE_ROLE_KEY?
 createClient(SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}}):null

export function localWorld(){
 const sessions=new Map()
 return ({k,p,leaving},now=Date.now())=>{
  for(const [id,row] of sessions)if(row.seen<=now-18000)sessions.delete(id)
  if(leaving){sessions.delete(k);return {}}
  let me=sessions.get(k)
  if(!me){
   const counts={}
   for(const {world} of sessions.values())counts[world]=(counts[world]||0)+1
   let world=1
   while(counts[world]>=4)world++
   me={world,id:randomUUID()}
   sessions.set(k,me)
  }
  me.seen=now;me.p=p
  const group=[...sessions.values()].filter(s=>s.world===me.world)
  return {world:me.world,id:me.id,count:group.length,peers:group.filter(s=>s!==me&&
   Math.abs(s.p.x-p.x)<35&&Math.abs(s.p.z-p.z)<35).map(s=>({...s.p,id:s.id}))}
 }
}
const memory=localWorld()
// Cache only a verified, stationary participant's world assignment on this
// worker. Refresh well before the world presence lease expires.
const playing=new Map()
const uuid=v=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v)
function voicePacket(v){
 if(!uuid(v?.id))return null
 const signals=[]
 for(const m of Array.isArray(v.signals)?v.signals.slice(0,3):[]){
  if(!uuid(m?.to)||!uuid(m.target)||!uuid(m.call)||!['offer','answer'].includes(m.type)||
     typeof m.sdp!=='string'||m.sdp.length>16000||!m.sdp.startsWith('v=0')||
     !/^m=audio /m.test(m.sdp)||/^m=(?!audio )/m.test(m.sdp))continue
  signals.push({to:m.to,target:m.target,call:m.call,type:m.type,sdp:m.sdp})
 }
 return {id:v.id,at:Date.now(),signals}
}
// Never send the stored mailbox to observers. A negotiation is bound to both mic sessions.
export function routeVoice(data,p,now=Date.now()){
 const seated=new Set(data.fair?.seats?.map(s=>s.id))
 const enabled=p.voice&&!seated.has(data.id)&&!data.fairError&&!data.arenaError&&!(data.arena?.seat>=0)
 for(const peer of data.peers){
  const v=peer.voice
  delete peer.voice
  if(!enabled||!Number.isFinite(v?.at)||now-v.at>2200||seated.has(peer.id)||!nearby(p,peer))continue
  const signal=v.signals.find(m=>m.to===data.id&&m.target===p.voice.id)
  peer.voice={id:v.id,signal}
 }
}
export function packet(b){
 if(typeof b?.token!=='string'||!/^[a-f0-9-]{36}$/.test(b.token))throw Error()
 const k=createHash('sha256').update(b.token).digest('hex')
 if(b.leave===true)return {k,p:{},leaving:true}
 const {name,look,x,z,a,j}=b
 if(typeof name!=='string'||!name.trim()||name.length>18||!modelIds.includes(look)||
  ![x,z,a,j].every(Number.isFinite)||!inWorld(x,z)||Math.abs(a)>7||j<0||j>2)throw Error()
 const voice=voicePacket(b.voice)
 const food=checkFood(b.food,x,z)
 return {k,p:{name:name.trim(),look,x,z,a,j,...(voice?{voice}:{}),...(food?{food}:{})},leaving:false}
}
// Presence is idempotent per token. Only retry a transient failure here,
// before any input is processed by a game or ride.
async function presenceSync(params){
 if(!db){
  if(VERCEL)throw Error('Database unavailable')
  return {data:memory(params)}
 }
 const first=await db.rpc('mohalla_sync',params)
 if(!first.error||first.status>0&&first.status<500)return first
 return db.rpc('mohalla_sync',params)
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 if(req.method!=='POST')return res.status(405).json({})
 let params,body
 try{body=typeof req.body==='string'?JSON.parse(req.body):req.body;params=packet(body)}
 catch{return res.status(400).json({error:'Invalid player'})}
 try{
  const start=performance.now(),now=Date.now(),{k,p}=params
  const saved=playing.get(k)
  const reuse=!params.leaving&&saved&&saved.expires>now&&p.x===saved.x&&p.z===saved.z&&
    body.command?.op!=='leave'&&body.command?.op!=='join'
  const {data,error}=reuse?{data:{...saved.identity,peers:[]}}:
    await presenceSync(params)
  if(error||!data)throw Error()
  const presence=performance.now()
  if(!params.leaving){
   const {voice,...publicPlayer}=p
   const game=zoneAt(p.x,p.z)
   await Promise.all([
    !reuse&&syncFair(db,data,publicPlayer,body.command).then(v=>{data.fair=v}).catch(()=>{data.fairError=true}),
    game&&!inFair(p)&&syncArena(db,{world:data.world,id:k},publicPlayer,body.command)
     .then(v=>{data.arena=v}).catch(e=>{console.error('Arena',e.message);data.arenaError=true})
   ])
   const a=data.arena
   if(a?.seat>=0){
    data.peers=[]
    if(!reuse){
     const {world,id,count}=data
     if(playing.size>=1000)playing.delete(playing.keys().next().value)
     playing.set(k,{identity:{world,id,count},x:p.x,z:p.z,expires:now+3500})
    }
   }else if(!data.arenaError)playing.delete(k)
   routeVoice(data,p)
   if(p.voice&&body.voice.needIce)data.ice=ice()
   if(a?.replay&&a.replay.at===body.replayAt)a.replay={at:a.replay.at}
  }else playing.delete(k)
  res.setHeader('Server-Timing','presence;dur='+Math.round(presence-start)+', games;dur='+Math.round(performance.now()-presence))
  return res.json(data)
 }catch{return res.status(503).json({error:'World temporarily unavailable'})}
}
