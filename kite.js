export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
// Stable seat locations in metres [east, terrace elevation, south].
const terraces=[
 [-5,0,0],[5,.28,-.8],[.6,.95,-4.2],[-10.6,1.75,-8],
 [10,1.32,-6.6],[-3.7,2.1,-9],[4.8,1.8,-9.3],
 [-7.2,.8,-4.2],[6.8,.74,3],[-.95,.23,1.6]
]
export const terrace=i=>terraces[i]
const roof=i=>[500+terrace(i)[0]/.06,320]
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
  s.players.forEach((p,i)=>Object.assign(p,{heading:null,inputCount:0,ready:0,xy:[280+440*i/(s.n-1),155+65*(i%3)],lives:3,vx:i%2?-75:75,vy:-18,safe:80}))
  return s
}
function rig(p,i){
 if(p.heading!=null)return
 Object.assign(p,{heading:i%2?-1:1,side:i%2?1:-1,depth:280,slack:0,
  power:0,manual:false,inputCount:0,chain:0,lastTap:-100,lastPull:-100,until:0,action:'glide',spin:0})
}
export const turnAngle=Math.PI/18
// Heading is unwrapped. A backlog of 36 taps must travel through a whole
// revolution, even if several network updates arrive in a single frame.
export function rotateToward(angle,target,dt){
 const delta=target-angle,remaining=Math.abs(delta)
 if(remaining<1e-6)return target
 const step=Math.min(remaining*(1-Math.exp(-dt*13)),dt*4.8)
 return angle+Math.sign(delta)*step
}
export function tension(p,tick){
 const age=tick-p.lastPull
 if(!Number.isFinite(age)||age<0||p.slack>.01)return 0
 return clamp((32-age)/15,0,1)
}
export function kiteInput(dx,dy,ms,localX,width){
 const mode=gesture(dx,dy,ms)
 if(mode!=='move')return mode
 return localX<width/2?'left':'right'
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
 if(!p.cpu)p.inputCount=(p.inputCount||0)+1
 if(mode==='move'){
   if(t-p.lastTap<8)mode='pull'
   p.lastTap=t
 }
 if(mode==='left'||mode==='right'){
   p.side=mode==='left'?-1:1
   p.heading+=turnAngle*p.side
   p.spin=0
   p.chain=0
   p.manual=true
   mode='turn'
 }else if(mode==='move'){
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
   p.slack=0
 }else if(mode==='send'){
   if(p.chain>=3&&t-p.lastPull<28&&t>=(p.ready||0)){
     mode='release'
     p.ready=t+60
   }
   p.chain=0
   p.power=0
   p.lastPull=-100
   p.slack=mode==='release'?1:.65
   p.spin=p.manual?0:p.side*(mode==='release'?.012:.055)
   p.vy-=30
 }else throw Error('Unknown control')
 p.action=mode
 p.until=t+({turn:10,move:16,pull:23,send:32,release:34,jerk:20}[mode])
}
// World units are metres. Compare strings at common depth, even when
// the camera makes two widely separated strands look crossed.
export function cord(p,i,n){
 const [x,y,z]=terrace(p.roof??i)
 const a=[x,y+1.24,z-.4]
 const b=[(p.xy[0]-500)*.06,(405-p.xy[1])*.055,-(p.depth||280)*.11]
 const mid=a.map((v,k)=>(v+b[k])/2)
 mid[1]-=2.4*(p.slack||0)
 return [a,mid,b]
}
function atZ(a,b,z){
 const t=(z-a[2])/(b[2]-a[2])
 return a.map((v,i)=>v+(b[i]-v)*t)
}
export function contact(a,b,crossing=null){
 for(let i=1;i<3;i++)for(let j=1;j<3;j++){
   const start=Math.min(-1,a[i-1][2],b[j-1][2]),end=Math.max(a[i][2],b[j][2])
   if(start<=end)continue
   const gap=z=>{
    const p=atZ(a[i-1],a[i],z),q=atZ(b[j-1],b[j],z)
    return [p[0]-q[0],p[1]-q[1]]
   }
   const [x,y]=gap(start),[u,v]=gap(end),dx=u-x,dy=v-y
   const t=clamp(-(x*dx+y*dy)/(dx*dx+dy*dy||1),0,1)
   if(Math.hypot(x+t*dx,y+t*dy)<.56){
     const point=atZ(a[i-1],a[i],start+(end-start)*t)
     if(crossing)crossing.push(...point)
     const [wx,wy]=point
     return [wx/.06+500,405-wy/.055]
   }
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
export function practiceMatch(n){
 const names=['You',...Array.from({length:9},(_,i)=>'CPU '+(i+1))]
 if(!Number.isInteger(n)||n<2||n>names.length)throw Error('Choose 2–10 players')
 const players=names.slice(0,n).map((name,i)=>({name,wallet:0,cpu:i!==0,nextMove:30+i*5}))
 return launchKites({n,players,seat:0,rev:0})
}
function steerCPU(s,p,i){
 const [x,y]=p.xy
 let nearest=Infinity,dx=0,dy=0
 for(const other of s.players){
   if(other===p||other.out)continue
   const u=other.xy[0]-x,v=other.xy[1]-y
   const d=Math.hypot(u,v)
   if(d<nearest){nearest=d;dx=u;dy=v}
 }
 const alignment=(Math.sin(p.heading)*dx-Math.cos(p.heading)*dy)/(nearest||1)
 const mode=nearest<90?'jerk':p.depth<200?'send':alignment>.55?'pull':p.spin||s.tick%3?'move':'send'
 fly(s,i,x,y,mode)
 p.nextMove=s.tick+23+(i*11+s.tick*7)%21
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
   if(p.cpu&&s.tick>=p.nextMove)steerCPU(s,p,i)
   const [x,y]=p.xy
   if(s.tick>=p.until)p.action='glide'
   if(!p.manual)p.heading+=p.spin+.013*Math.sin(time*2+i)
   p.spin*=.96
   p.power*=.935
   p.slack*=.965
   p.depth=clamp(p.depth+.025*(210*p.slack-.6*p.power+(280-p.depth)*.18),100,520)
   const speed=62+p.power+55*p.slack
   const ax=Math.sin(p.heading)*speed+s.wind+(500-x)*.13
   const ay=-Math.cos(p.heading)*speed+45*p.slack+(212-y)*.35+16*Math.sin(time+i)
   p.vx+=(ax-p.vx)*.14
   p.vy+=(ay-p.vy)*.14
   // At the boundary wind pushes a manually steered kite inward without turning it.
   if(x<115||x>885||y<100||y>325){
     if(p.manual){
      p.vx+=clamp(115-x,0,73)*.34-clamp(x-885,0,73)*.34
      p.vy+=clamp(100-y,0,34)*.64-clamp(y-325,0,39)*.64
     }else{
      const target=Math.atan2(500-x,y-212)-p.heading
      p.heading+=Math.atan2(Math.sin(target),Math.cos(target))*.12
     }
   }
   p.xy=[clamp(x+p.vx*.025,42,958),clamp(y+p.vy*.025,66,364)]
  }
  const lines=s.players.map((p,i)=>cord(p,i,s.n))
  const contacts={}
  for(let i=0;i<s.n;i++)for(let j=i+1;j<s.n;j++){
   const a=s.players[i],b=s.players[j],key=i+'-'+j
   if(a.out||b.out||s.turn<0)continue
   const crossing=[]
   const hit=contact(lines[i],lines[j],crossing)
   if(!hit)continue
   contacts[key]=true
   if(s.tick<a.safe||s.tick<b.safe||s.contacts?.[key])continue
   const diff=strength(a,b,hit)-strength(b,a,hit)
   const [p,q]=diff>0||(diff===0&&s.tick%2)?[a,b]:[b,a]
   p.wallet++
   q.out=--q.lives===0
   q.safe=s.tick+120
   p.safe=s.tick+25
   s.cut={crossing,origin:lines[q===a?i:j][0],world:lines[q===a?i:j][2],hit,xy:q.xy,at:s.tick,index:q===a?i:j}
   s.note=p.name+' cut '+q.name+' · Kai po che!'
   s.notice=s.tick+75
   if(!q.out){
     const k=s.cut.index
     q.xy=[roof(q.roof??k)[0],320]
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

// Preserve local input while an older online snapshot is in flight. Server
// confirmation retires each command once. Never replay across a lost life.
export function predictKite(model,pending,now){
 const p=model.players[model.seat],ack=p.inputCount||0
 if(p.out||model.turn<0)return []
 const waiting=pending.filter(item=>item.count>ack&&item.lives===p.lives&&now-item.at<1800)
 for(const item of waiting)fly(model,model.seat,0,0,item.mode)
 return waiting
}
