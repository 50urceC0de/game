export const distance=75
export function launch(s,now,game=s.game||'boat'){
 s.game=game
 if(s.local){
  s.seed=Math.floor(Math.random()*4294967296)
  s.players[0].strokes=[]
 }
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
 if(!p.finish){
  // A comfortable three taps per second can sustain a practice sprint.
  p.v=Math.min(6,p.v+(p.strokes?4.1-.42*p.v:2.4))
  p.last=t
  if(p.strokes)p.strokes.push(t)
 }
}
// Sample the human at past one-second boundaries. Later taps must never
// change the distance a bot has already covered, even after a dropped frame.
function checkpoints(s,until){
 const human={d:0,v:0,t:s.start,last:s.start-200,strokes:[]}
 const taps=s.players[0].strokes
 const track=[]
 let index=0
 for(let t=s.start;t<=until;t+=1000){
  while(index<taps.length&&taps[index]<=t)pushBoat(human,taps[index++])
  glide(human,t)
  track.push(human.d)
 }
 return track
}
function paceBot(b,s,track,until){
 let seed=(s.seed+Math.imul(b.i,2654435761))>>>0
 const random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 let sprintUntil=0
 const pace=2.35+random()*1.35
 for(let k=0;k<track.length;k++){
  const lead=b.d-track[k]
  const ease=Math.min(1,Math.max(0,(lead-1)/5))
  const burst=random() < .24 ? .48 : 1
  const cruise=Math.max(1.36,pace*(.8+.4*random())*burst*(1-.73*ease))
  // Use recent player speed to close a gap, then carry momentum into a pass.
  const speed=k ? track[k]-track[k-1] : 0
  const gap=-lead+.3*speed
  const chase=Math.min(1,Math.max(0,(gap-.6)/2.8))
  if(random() < .085&&gap>1.1&&speed>3.1&&k>=sprintUntil+1)sprintUntil=k+2
  const sprint=k<sprintUntil&&gap>-.7
  const pursuit=Math.min(7.2,speed+.43*gap)
  const target=sprint ? Math.min(7.6,speed+1.65) : cruise+chase*Math.max(0,pursuit-cruise)
  const t=s.start+1000*k+300,dt=Math.max(0,Math.min(1,(until-t)/1000))
  const a=target-b.v
  const step=dt*(b.v+.5*a*dt)
  if(b.d+step>=distance){
   const left=distance-b.d
   b.finish=t+2000*left/(b.v+Math.sqrt(Math.max(0,b.v*b.v+2*a*left)))
   b.d=distance;b.v=0;break
  }
  b.d+=step;b.v+=a*dt
 }
 b.t=until
}
export function standings(s,now){
 const until=Math.min(now,s.end)
 const track=s.local?checkpoints(s,until):null
 const players=s.players.map((p,i)=>{
  const b={...p,i}
  if(track&&i)paceBot(b,s,track,until)
  else glide(b,until)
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
