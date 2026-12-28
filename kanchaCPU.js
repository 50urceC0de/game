import {round, shoot} from './engine.js'
import {placeStarters,range} from './positioning.js'

export function practiceRound(n,ground,name=''){
  if(!Number.isInteger(n)||n<2||n>10)throw Error('Select 2–10 players')
  const s=round(n)
  s.players=Array.from({length:n},(_,i)=>({
    name:i?'CPU '+i:name.trim()||'You',wallet:0,out:false,cpu:i!==0
  }))
  placeStarters(s)
  return {...s,local:true,seat:0,game:'kancha',ground,note:''}
}

// Prefer exposed edge marbles. A slightly off-centre hit lets the shooter
// keep some speed instead of stopping immediately behind the target.
export function planShot(s,random=Math.random){
  const p=s.players[s.turn]
  if(!p?.cpu||!s.balls.length)throw Error('No CPU turn')
  const [x,z]=p.pos
  const candidates=s.balls.map(([u,v])=>{
    const dx=u-x,dz=v-z,d=Math.hypot(dx,dz)
    return {d,heading:Math.atan2(dx,dz),score:d-.38*Math.hypot(u,v)+random()*.16}
  })
  const {d,heading}=candidates.reduce((a,b)=>a.score<b.score?a:b)
  const offset=(random()<.5?-1:1)*(.018+.036*random())
  const turn=heading-Math.atan2(-x,-z)+Math.atan2(offset,d)
  let power=.4+random()*.32
  while(power<1&&range(power)<d+s.r*.85)power=Math.min(1,power+.045)
  return {angle:Math.atan2(Math.sin(turn),Math.cos(turn)),power}
}

export async function takeShot(s,shot){
  const {angle,power}=s.players[s.turn].cpu?planShot(s):shot
  const next={...s,players:s.players.map(p=>({...p})),frames:null}
  await shoot(next,s.turn,angle,power)
  return next
}
