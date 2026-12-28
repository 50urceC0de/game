import {modelIds} from '../gear.js'
import {checkFood} from '../streetFood.js'
import {syncFair} from '../fairServer.js'
import {inFair} from '../rides.js'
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
   while(counts[world]>=100)world++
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
export function packet(b){
 if(typeof b?.token!=='string'||!/^[a-f0-9-]{36}$/.test(b.token))throw Error()
 const k=createHash('sha256').update(b.token).digest('hex')
 if(b.leave===true)return {k,p:{},leaving:true}
 const {name,look,x,z,a,j}=b
 if(typeof name!=='string'||!name.trim()||name.length>18||!modelIds.includes(look)||
  ![x,z,a,j].every(Number.isFinite)||Math.max(Math.abs(x),Math.abs(z))>50||Math.abs(a)>7||j<0||j>2)throw Error()
 const food=checkFood(b.food,x,z)
 return {k,p:{name:name.trim(),look,x,z,a,j,...(food?{food}:{})},leaving:false}
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 if(req.method!=='POST')return res.status(405).json({})
 let params,body
 try{body=typeof req.body==='string'?JSON.parse(req.body):req.body;params=packet(body)}
 catch{return res.status(400).json({error:'Invalid player'})}
 try{
  const {data,error}=!db&&!VERCEL?{data:memory(params)}:await db.rpc('mohalla_sync',params)
  if(error||!data)throw Error()
  if(!params.leaving){
   try{data.fair=await syncFair(db,data,params.p,body.command)}
   catch{data.fairError=true}
   try{if(!inFair(params.p))data.arena=await syncArena(db,{world:data.world,id:params.k},params.p,body.command)}
   catch(e){console.error('Arena',e.message);data.arenaError=true}
  }
  return res.json(data)
 }catch{return res.status(503).json({error:'World temporarily unavailable'})}
}
