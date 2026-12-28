import {venues} from './venues.js'
import {rides,inFair} from './rides.js'
import {clips} from './reactionClips.js'

// Both the eater and nearby peers can reconstruct the same reaction from
// the public player id and the eating animation, without another room write.
function snack(id,food,now){
 const key=id+':'+food.bite
 let seed=0
 for(const c of key)seed=(Math.imul(31,seed)+c.charCodeAt(0))>>>0
 return {id:key,event:'snack',name:clips.snack[seed%clips.snack.length],at:now+850-food.age}
}
export function nearby(state,pos,watch=false,magic=false){
 const {arena:a,fair,id,world}=state
 if(magic||!world)return null
 const distance=p=>Math.hypot(pos.x-p.x,pos.z-p.z)
 if(a?.seat>=0||!inFair(pos)&&a){
  const [x,z]=venues[a.game]
  if(a.seat<0&&!watch&&distance({x,z})>15)return null
  return {zone:world+':'+a.game+':'+a.start,line:a.s.dialogue,now:a.now}
 }
 if(!fair||!inFair(pos))return null
 const riding=fair.seats.find(r=>r.id===id)?.ride
 const candidates=[]
 for(const r of fair.seats){
  const d=distance(rides[r.ride])
  if(r.line&&(riding?r.ride===riding:d<=7)&&r.line.at>=fair.now-3700)
   candidates.push({zone:world+':ride:'+r.ride,line:r.line,now:fair.now,d})
 }
 if(!riding)for(const p of [{...pos,id},...state.peers]){
  const d=distance(p)
  if(p.food?.phase!=='eat'||p.food.bite==null||d>6||!inFair(p))continue
  candidates.push({zone:world+':food:'+p.id,line:snack(p.id,p.food,fair.now),now:fair.now,d})
 }
 return candidates.sort((a,b)=>a.d-b.d||a.zone.localeCompare(b.zone))[0]||null
}
