export function startGilli(s){
 Object.assign(s,{game:'gilli',turn:0,balls:[],toss:null,flight:null,note:'',shots:0,serial:(s.serial||0)+1})
 for(const p of s.players) Object.assign(p,{wallet:0,catches:0})
 return s
}
export function gilliPractice(n,name){
 if(!Number.isInteger(n)||n<2||n>10)throw Error('Choose 2–10 players')
 return startGilli({local:true,n,seat:0,rev:0,players:Array.from({length:n},(_,i)=>({
   name:i?'CPU '+i:name.trim()||'You',cpu:i!==0
 }))})
}
export function station(s,i){
 if(i===s.turn)return [0,8]
 const k=(i-s.turn+s.n-1)%s.n
 const a=s.n===2?0:(k/(s.n-2)-.5)*2.18
 const d=s.n===2?13:k%2?11:17
 return [Math.sin(a)*d,8-Math.cos(a)*d]
}
function next(s){
 do{s.turn++}while(s.turn<s.n&&s.players[s.turn].left)
 if(s.turn>=s.n||s.players.filter(p=>!p.left).length<2)s.turn=-1
 s.shots=0
}
export function leaveGilli(s,i){
 s.players[i].left=true
 if(s.turn===i||s.players.filter(p=>!p.left).length<2){
   s.flight=null;s.toss=null;next(s);s.serial++
 }
}
// Shared by the server, the renderer and the CPU. The tip meets the danda
// after the short downward stroke. Times are milliseconds since the first tap.
export const impact=180, apex=960, drop=1740
export function tossHeight(ms){
 const u=(ms-apex)/(apex-impact)
 return .14+1.86*Math.max(0,1-u*u)
}
function miss(s){
 s.note=s.players[s.turn].name+' missed · 0 runs'
 s.toss=null;s.serial++
 if(++s.shots===3)next(s)
}
export function playGilli(s,i,{mode,x,y,serial},now){
 if(s.turn<0||s.players.length!==s.n||!s.players[i]||s.players[i].left||serial!==s.serial)throw Error('Wait for current shot')
 if(mode==='lift'&&i===s.turn&&!s.flight&&!s.toss){
   s.toss={start:now,end:now+drop}
   s.note=''
   return
 }
 if(mode==='hit'&&i===s.turn&&!s.flight&&s.toss){
   if(!Number.isFinite(x)||Math.abs(x)>1)throw Error('Invalid direction')
   const elapsed=now-s.toss.start
   // Allow for transit time while bounding the correction on the server.
   const ms=Number.isFinite(y)?Math.min(elapsed,Math.max(elapsed-300,y)):elapsed
   if(elapsed>=drop||ms<impact+115||ms>drop-100)return miss(s)
   const power=1-Math.abs(ms-apex)/(apex-impact)
   const distance=7+13*power,angle=x*1.03
   const start=now+120
   s.flight={start,end:start+3100+600*power,x:distance*Math.sin(angle),z:8-distance*Math.cos(angle),distance,runs:{},height:tossHeight(ms),ms}
   s.toss=null
   return
 }
 if(mode!=='catch')throw Error('Shot unavailable')
 if(![x,y].every(Number.isFinite)||Math.abs(x)>60||Math.abs(y)>60)throw Error('Invalid aim')
 const f=s.flight
 if(mode!=='catch'||i===s.turn||!f||now>=f.end||f.runs[i])throw Error('Catch unavailable')
 const [a,b]=station(s,i)
 const start=Math.max(now,f.start)
 const arrival=start+Math.hypot(x-a,y-b)*1000/5.9
 f.runs[i]={x,z:y,start,arrival}
}
export function resolveGilli(s,now){
 if(s.toss&&now>=s.toss.end){miss(s);return true}
 const f=s.flight
 if(!f||now<f.end)return false
 const batter=s.players[s.turn]
 let winner=null,best=Infinity
 for(const [i,r] of Object.entries(f.runs)){
   if(s.players[i].left||r.arrival>f.end||Math.hypot(r.x-f.x,r.z-f.z)>1.65)continue
   if(r.arrival<best){best=r.arrival;winner=s.players[i]}
 }
 s.shots++
 if(winner){
   winner.catches++
   s.note=winner.name+' caught '+batter.name+' · OUT'
 }else{
   const score=Math.round(f.distance)
   batter.wallet+=score
   s.note=batter.name+' +'+score+' runs'
 }
 if(winner||s.shots===3)next(s)
 s.flight=null
 s.serial++
 return true
}
export function practiceHit(s,shot,now){
 const next=structuredClone(s)
 playGilli(next,s.seat,{...shot,serial:s.serial},now)
 if(shot.mode==='hit'&&next.flight)sendBots(next)
 return next
}
function sendBots(s){
 const f=s.flight
 for(let i=1;i<s.n;i++){
   if(i===s.turn)continue
   const angle=Math.random()*Math.PI*2,error=Math.random()*3.9
   playGilli(s,i,{mode:'catch',serial:s.serial,x:f.x+Math.sin(angle)*error,y:f.z+Math.cos(angle)*error},f.start+550+Math.random()*1150)
 }
}
export function practiceStep(s,now){
 const next=structuredClone(s)
 if(next.flight||next.toss&&next.turn===0)resolveGilli(next,now)
 else if(next.turn>0){
   if(!next.toss){
     playGilli(next,next.turn,{mode:'lift',serial:s.serial},now)
     next.toss.strike=now+apex+Math.round((Math.random()-.5)*1100)
   }else{
     playGilli(next,next.turn,{mode:'hit',serial:s.serial,x:Math.random()*1.7-.85},next.toss.strike)
     if(next.flight)sendBots(next)
   }
 }
 return next
}
