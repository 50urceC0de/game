export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const roof=(i,n)=>[406+188*i/(n-1),457]
export function launchKites(s){
  s.game='kite'
  s.balls=[]
  s.wind=24
  s.flight=null
  s.turn=0
  s.clock=Date.now()
  s.tick=0
  s.note=''
  s.players.forEach((p,i)=>Object.assign(p,{xy:[280+440*i/(s.n-1),155+65*(i%3)],lives:3,vx:i%2?-75:75,vy:-18,safe:80}))
  return s
}
function crossing([a,b],[x,y],[c,d],[u,v]){
  const det=(x-a)*(v-d)-(y-b)*(u-c)
  if(!det)return Infinity
  const t=((c-a)*(v-d)-(d-b)*(u-c))/det
  const k=((c-a)*(y-b)-(d-b)*(x-a))/det
  return t>0 && t<=1 && k>=0 && k<=1?t:Infinity
}
export function fly(s,i,x,y,mode='move'){
  const p=s.players[i]
  if(s.turn<0||!p||p.out||s.players.length!==s.n||![x,y].every(Number.isFinite))throw Error('Invalid kite move')
  if(mode==='move'){
    const dx=clamp(x,40,960)-p.xy[0],dy=clamp(y,70,390)-p.xy[1]
    const speed=176/(Math.hypot(dx,dy)||1)
    p.vx=dx*speed
    p.vy=dy*speed
  }else if(mode==='pull'||mode==='send'){
    const sign=mode==='pull'?1:-1
    p.vx=clamp(p.vx+sign*(roof(i,s.n)[0]-p.xy[0])*.21,-210,210)
    p.vy=sign*149
  }else throw Error('Unknown control')
}
// Fixed steps keep the flight and string contacts reproducible between inputs.
export function advance(s,now){
 if(s.turn<0||s.players.length!==s.n)return
 if(!s.clock)launchKites(s)
 if(now-s.clock>15000)s.clock=now-15000
 while(s.clock+25<=now&&s.turn>=0){
  s.clock+=25
  const time=++s.tick/40
  s.wind=Math.round(30*Math.sin(time*.87)+14*Math.cos(time*1.63))
  for(const [i,p] of s.players.entries()){
   if(p.out)continue
   const [x,y]=p.xy
   let u=x+(p.vx+s.wind)*.025,v=y+(p.vy+22*Math.sin(time*2+i))*.025
   if(u<42||u>958)p.vx=u<42?100:-100
   if(v<78||v>385)p.vy=v<78?62:-62
   p.vx+=(Math.sign(p.vx||1)*90-p.vx)*.009
   p.vy+=(Math.sign(p.vy||1)*37-p.vy)*.013
   p.xy=[clamp(u,42,958),clamp(v,78,385)]
   if(s.tick<p.safe)continue
   for(const [j,q] of s.players.entries()){
    if(i===j||q.out||s.tick<q.safe)continue
    if(!Number.isFinite(crossing([x,y],p.xy,q.xy,roof(j,s.n))))continue
    p.wallet++
    q.out=--q.lives===0
    q.safe=s.tick+120
    p.safe=s.tick+25
    s.note=p.name+' cut '+q.name+' · Kai po che!'
    s.notice=s.tick+75
    if(s.players.filter(v=>!v.out).length===1)s.turn=-1
    break
   }
  }
 }
}
