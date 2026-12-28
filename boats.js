export const distance=75
export function launch(s,now,game=s.game||'boat'){
 s.game=game
 s.balls=[]
 s.turn=0
 s.start=s.players.length===s.n?now+3500:0
 s.end=s.start+60000
 s.players.forEach(p=>Object.assign(p,{d:0,v:0,t:s.start,last:s.start-200,finish:0}))
}
export function practiceBoats(n,name,game='boat'){
 const s={local:true,n,seat:0,players:Array.from({length:n},(_,i)=>({name:i?'CPU '+i:name.trim()||'You',pos:[0,0]}))}
 launch(s,Date.now(),game)
 return s
}
// Integrate linear drag exactly, including a finish between network updates.
export function glide(p,now){
 if(now<=p.t||p.finish||p.left)return
 const dt=Math.min((now-p.t)/1000,p.v/9)
 const next=p.d+dt*(p.v-4.5*dt)
 if(next>=distance){
  p.finish=p.t+1000*(p.v-Math.sqrt(Math.max(0,p.v*p.v-18*(distance-p.d))))/9
  p.d=distance;p.v=0
 }else{p.d=next;p.v=Math.max(0,p.v-9*dt)}
 p.t=now
}
export function pushBoat(p,t){
 if(p.left||p.finish||t<p.t||t-p.last<120)return
 glide(p,t)
 if(!p.finish){p.v=Math.min(6,p.v+2.4);p.last=t}
}
export function standings(s,now){
 const players=s.players.map((p,i)=>{
  const b={...p,i}
  if(s.local&&i)for(let t=s.start+220+i*41;t<=Math.min(now,s.end);t+=212+(i*31%40))pushBoat(b,t)
  glide(b,Math.min(now,s.end))
  return b
 })
 return players.filter(p=>!p.left).sort((a,b)=>b.d-a.d||a.finish-b.finish)
}
export function race(s,seat,taps,serial,now){
 if(!s.start||s.turn<0)return
 if(Array.isArray(taps)&&serial===s.start){
  for(const t of taps.slice(0,16)){
   if(Number.isFinite(t)&&t>=Math.max(s.start,now-2000)&&t<=Math.min(now,s.end))pushBoat(s.players[seat],t)
  }
 }
 const top=standings(s,now)[0]
 if(top?.finish)s.end=Math.min(s.end,top.finish+1600)
 if(now>=s.end||s.players.filter(p=>!p.left).length<2){
  s.end=Math.min(s.end,now);s.turn=-1
 }
}
