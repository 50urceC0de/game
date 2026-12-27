export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const roof=(i,n)=>[260+480*i/(n-1),367+12*(i%2)]
export function launchKites(s){
  s.game='kite'
  s.balls=[]
  s.wind=24
  s.flight=null
  s.turn=0
  s.clock=Date.now()
  s.tick=0
  s.contacts={}
  s.cut=null
  s.notice=0
  s.note=''
  s.players.forEach((p,i)=>Object.assign(p,{heading:null,ready:0,xy:[280+440*i/(s.n-1),155+65*(i%3)],lives:3,vx:i%2?-75:75,vy:-18,safe:80}))
  return s
}
function crossing([a,b],[x,y],[c,d],[u,v]){
  const det=(x-a)*(v-d)-(y-b)*(u-c)
  if(!det)return Infinity
  const t=((c-a)*(v-d)-(d-b)*(u-c))/det
  const k=((c-a)*(y-b)-(d-b)*(x-a))/det
  return t>0 && t<=1 && k>=0 && k<=1?t:Infinity
}
function rig(p,i){
 if(p.heading!=null)return
 Object.assign(p,{heading:i%2?-1:1,side:i%2?1:-1,depth:280,slack:0,
  power:0,chain:0,lastTap:-100,lastPull:-100,until:0,action:'glide',spin:0})
}
export function gesture(dx,dy,ms){
 if(Math.hypot(dx,dy)<15)return ms>500?'jerk':'move'
 return dy>0?'pull':dy<0?'send':'move'
}
export function fly(s,i,x,y,mode='move'){
 const p=s.players[i]
 if(s.turn<0||!p||p.out||s.players.length!==s.n||![x,y].every(Number.isFinite))throw Error('Invalid kite move')
 rig(p,i)
 const t=s.tick
 if(mode==='move'){
   if(t-p.lastTap<8)mode='pull'
   p.lastTap=t
 }
 if(mode==='move'){
   p.heading+=p.side*1.22
   p.side*=-1
   p.spin=0
   p.power=65
   p.chain=0
 }else if(mode==='pull'||mode==='jerk'){
   p.chain=mode==='jerk'?0:t-p.lastPull<34?p.chain+1:1
   p.lastPull=t
   p.spin=0
   p.power=mode==='jerk'?350:Math.min(230,p.power+108)
   p.slack*=.25
 }else if(mode==='send'){
   if(p.chain>=3&&t-p.lastPull<28&&t>=(p.ready||0)){
     mode='release'
     p.ready=t+60
   }
   p.chain=0
   p.power=0
   p.slack=mode==='release'?1:.65
   p.spin=p.side*(mode==='release'?.012:.055)
   p.vy-=30
 }else throw Error('Unknown control')
 p.action=mode
 p.until=t+({move:16,pull:23,send:32,release:34,jerk:20}[mode])
}
export function line(p,i,n){
 const [a,b]=roof(i,n)
 return [[a,b],[(a+p.xy[0])/2,(b+p.xy[1])/2+45*(p.slack||0)],p.xy]
}
function contact(a,b){
 for(let i=1;i<3;i++)for(let j=1;j<3;j++){
   const t=crossing(a[i-1],a[i],b[j-1],b[j])
   if(t<Infinity)return a[i].map((x,k)=>a[i-1][k]+t*(x-a[i-1][k]))
 }
}
// Compare the sweep across the other string, including leverage near the nose.
function strength(p,q,hit){
 const dx=q.xy[0]-hit[0],dy=q.xy[1]-hit[1]
 const sweep=Math.abs(p.vx*dy-p.vy*dx)/(Math.hypot(dx,dy)||1)
 const near=Math.hypot(p.xy[0]-hit[0],p.xy[1]-hit[1])<145
 const bonus=near&&['jerk','release'].includes(p.action)?155:0
 return sweep*.38+p.power*.58+p.slack*105+bonus+(p.action==='glide'?0:90)
}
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
   rig(p,i)
   const [x,y]=p.xy
   if(s.tick>=p.until)p.action='glide'
   p.heading+=p.spin+.013*Math.sin(time*2+i)
   p.spin*=.96
   p.power*=.935
   p.slack*=.965
   p.depth=clamp(p.depth+.025*(210*p.slack-.6*p.power+(280-p.depth)*.18),100,520)
   const speed=62+p.power+55*p.slack
   const ax=Math.sin(p.heading)*speed+s.wind+(500-x)*.13
   const ay=-Math.cos(p.heading)*speed+45*p.slack+(212-y)*.35+16*Math.sin(time+i)
   p.vx+=(ax-p.vx)*.14
   p.vy+=(ay-p.vy)*.14
   // Bank progressively back into the wind at the edges.
   if(x<115||x>885||y<100||y>325){
     const target=Math.atan2(500-x,y-212)-p.heading
     p.heading+=Math.atan2(Math.sin(target),Math.cos(target))*.12
   }
   p.xy=[clamp(x+p.vx*.025,42,958),clamp(y+p.vy*.025,66,364)]
  }
  const lines=s.players.map((p,i)=>line(p,i,s.n))
  const contacts={}
  for(let i=0;i<s.n;i++)for(let j=i+1;j<s.n;j++){
   const a=s.players[i],b=s.players[j],key=i+'-'+j
   if(a.out||b.out||s.turn<0)continue
   const hit=contact(lines[i],lines[j])
   if(!hit)continue
   contacts[key]=true
   if(s.tick<a.safe||s.tick<b.safe||s.contacts?.[key])continue
   const diff=strength(a,b,hit)-strength(b,a,hit)
   const [p,q]=diff>0||(diff===0&&s.tick%2)?[a,b]:[b,a]
   p.wallet++
   q.out=--q.lives===0
   q.safe=s.tick+120
   p.safe=s.tick+25
   s.cut={hit,xy:q.xy,at:s.tick,index:q===a?i:j}
   s.note=p.name+' cut '+q.name+' · Kai po che!'
   s.notice=s.tick+75
   if(!q.out){
     const k=s.cut.index
     q.xy=[roof(k,s.n)[0],320]
     q.heading=null
     rig(q,k)
     q.vy=-110
     q.vx=0
   }
   if(s.players.filter(v=>!v.out).length===1)s.turn=-1
  }
  s.contacts=contacts
 }
}
