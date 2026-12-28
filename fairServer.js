import {dialogue} from './matchAudio.js'
import {rides,inFair,canSeeFair} from './rides.js'
const memory=new Map()
export function seating(previous,id,p,cmd,now){
 const seats=previous.filter(r=>now-r.seen<15000)
 let changed=seats.length!==previous.length
 let mine=seats.find(r=>r.id===id),error=''
 if(mine&&(cmd?.op==='stand'||!inFair(p))){
  seats.splice(seats.indexOf(mine),1);mine=null;changed=true
 }
 if(cmd?.op==='sit'){
  const {ride,seat}=cmd
  if(!inFair(p))error='Walk inside the Mela gate first.'
  else if(!Object.hasOwn(rides,ride)||!Number.isInteger(seat)||seat<0||seat>=rides[ride].capacity)error='Invalid seat.'
  else if(mine){
   if(mine.ride!==ride||mine.seat!==seat)error='Leave your ride first.'
  }else if(seats.some(r=>r.ride===ride&&r.seat===seat))error='Seat just taken. Choose another.'
  else{
   const recent=seats.find(r=>r.ride===ride&&r.line?.at>now-4000)
   const line=recent?.line||dialogue('ride',null,now+550)
   seats.push({id,name:p.name,look:p.look,ride,seat,seen:now,line})
   changed=true
  }
 }
 if(mine&&now-mine.seen>=4000){mine.seen=now;changed=true}
 return {seats,error,changed}
}
// All five rides share one revision per world, preventing double bookings
// even if concurrent requests arrive on separate serverless instances.
export async function syncFair(db,session,p,cmd){
 if(!canSeeFair(p)&&!['sit','stand'].includes(cmd?.op))return null
 const code='mela:'+session.world
 for(let attempt=0;attempt<6;attempt++){
  let row
  if(db){
   const {data,error}=await db.from('nostalgia_rooms').select('revision,state').eq('code',code).maybeSingle()
   if(error)throw error
   row=data
  }else row=memory.get(code)
  const {seats,error,changed}=seating(structuredClone(row?.state||[]),session.id,p,cmd,Date.now())
  if(changed){
   const record={code,state:seats,revision:(row?.revision||0)+1}
   if(db){
    const table=db.from('nostalgia_rooms')
    const result=await (row?table.update(record).eq('code',code).eq('revision',row.revision):table.insert(record)).select('revision')
    if(result.error&&result.error.code!=='23505')throw result.error
    if(!result.data?.length)continue
   }else memory.set(code,record)
  }
  return {seats:seats.map(({seen,...publicSeat})=>publicSeat),error,now:Date.now()}
 }
 throw Error('Please retry')
}
