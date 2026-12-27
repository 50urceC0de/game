export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const roof=(i,n)=>[90+820*i/(n-1),457]
export function launchKites(s){
  s.game='kite'
  s.balls=[]
  s.wind=24
  s.flight=null
  s.turn=0
  s.note='Sweep your kite across a rival string'
  s.players.forEach((p,i)=>Object.assign(p,{xy:[280+440*i/(s.n-1),155+65*(i%3)],lives:3}))
  return s
}
export function destination(s,i,x,y){
  const [u,v]=s.players[i].xy
  const scale=Math.min(1,545/(Math.hypot(x-u,y-v)||1))
  return [clamp(u+(x-u)*scale+s.wind,55,945),clamp(v+(y-v)*scale,85,396)]
}
function crossing([a,b],[x,y],[c,d],[u,v]){
  const det=(x-a)*(v-d)-(y-b)*(u-c)
  if(!det)return Infinity
  const t=((c-a)*(v-d)-(d-b)*(u-c))/det
  const k=((c-a)*(y-b)-(d-b)*(x-a))/det
  return t>0 && t<=1 && k>=0 && k<=1?t:Infinity
}
export function fly(s,i,x,y){
  if(s.game!=='kite'||i!==s.turn||s.players.length!==s.n||![x,y].every(v=>Number.isFinite(v)&&Math.abs(v)<=5000))throw Error('Invalid kite move')
  const p=s.players[i],from=p.xy,to=destination(s,i,x,y)
  let hit=-1,first=Infinity
  s.players.forEach((q,j)=>{
    if(j===i||q.out)return
    const t=crossing(from,to,q.xy,roof(j,s.n))
    if(t<first){first=t;hit=j}
  })
  p.xy=to
  s.flight={i,from,to,hit,first:hit<0?1:first}
  s.note=p.name+' caught the breeze'
  if(hit>=0){
    const q=s.players[hit]
    p.wallet++
    q.out=--q.lives===0
    s.note=p.name+' cut '+q.name+' · '+(q.out?'Kai po che!':q.lives+' left')
  }
  s.wind=Math.round(42*Math.sin((s.rev+3)*2.31))
  if(s.players.filter(q=>!q.out).length===1)s.turn=-1
  else do{s.turn=(s.turn+1)%s.n}while(s.players[s.turn].out)
}
