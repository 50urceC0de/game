import {pushBoat,standings} from './boats.js'

// A world snapshot includes projected positions for spectators. Reapply local
// strokes from the last actual stroke, before the server projected the boat.
export function projectedRace(s,pending,now){
 if(s.local){
  const rows=standings(s,now)
  return rows[0].finish?standings(s,rows[0].finish+.001):rows
 }
 const players=s.players.slice()
 const base=s.strokeBase||players[s.seat]
 const me=players[s.seat]={...base,strokes:base.strokes?.slice()}
 for(const t of pending)if(t<=now&&t>me.last)pushBoat(me,t)
 return standings({...s,players},now)
}

// Two low-pass stages round the impulse and coast through packet boundaries.
// Only presentation uses this distance. Rankings, finish and taps use simulation time.
export function raceMotion(){
 const lanes=new Map()
 return (rows,elapsed)=>{
  const dt=Math.max(0,Math.min(.05,elapsed))
  const k=1-Math.exp(-dt*14)
  return rows.map(row=>{
   let lane=lanes.get(row.i)
   if(!lane||elapsed>1){
    lane={goal:row.d,d:row.d,v:row.v}
    lanes.set(row.i,lane)
   }
   if(dt>0){
    lane.goal+=(row.d-lane.goal)*k
    const delta=Math.min(10*dt,Math.max(0,(lane.goal-lane.d)*k))
    lane.d+=delta
    lane.v+=(delta/dt-lane.v)*k
    if(row.d>=lane.d&&row.d-lane.d<.0005)lane.d=row.d
   }
   return {...row,d:lane.d,v:lane.v}
  })
 }
}
