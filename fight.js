export const moves={
 punch:{cost:9,hit:.16,total:.46,range:1.03,damage:12},
 kick:{cost:18,hit:.31,total:.79,range:1.38,damage:21},
 dodge:{cost:14,hit:0,total:.44,range:0,damage:0}
}
export function match(size){
 const people=Array.from({length:2*size},(_,i)=>{
  const team=i>=size?1:0
  return {i,team,x:Math.ceil((i%size)/2)*(i%2?-1:1)*1.65,z:team?-1.55:1.55,
   hp:100,energy:100,yaw:team?0:Math.PI,action:'',age:0,stun:0,fall:0,
   block:false,delay:.6+i*.12,stride:0,walk:0,target:(i+size)%(2*size)}
 })
 return {people,time:0,winner:null,order:'Auto',impact:0}
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const clamp=(x,r)=>Math.min(r,Math.max(-r,x))
function move(p,x,z){
 p.x=clamp(p.x+x,4.5);p.z=clamp(p.z+z,7)
}
export function step(g,input,dt,random=Math.random){
 if(g.winner!==null)return
 const all=g.people,hero=all[0]
 g.time+=dt;g.impact=Math.max(0,g.impact-dt)
 const hits=[]
 for(const p of all){
  if(!p.hp)continue
  const enemies=all.filter(q=>q.team!==p.team&&q.hp)
  if(!enemies.length)continue
  const closest=enemies.reduce((a,b)=>dist(p,a)<dist(p,b)?a:b)
  let target=closest
  const ally=p.i&&p.team===0&&hero.hp
  if(ally&&g.order==='Focus'&&all[hero.target]?.hp)target=all[hero.target]
  if(ally&&g.order==='Guard')target=enemies.reduce((a,b)=>dist(hero,a)<dist(hero,b)?a:b)
  p.target=target.i
  const d=dist(p,target)
  p.stun=Math.max(0,p.stun-dt);p.delay-=dt;p.block=false;p.walk=0
  if(p.stun>0)continue
  let cmd='',dx=0,dz=0
  if(!p.action){
   p.yaw=Math.atan2(target.x-p.x,target.z-p.z)
   if(!p.i){
    cmd=input.attack||'';input.attack=''
    dx=input.x||0;dz=input.z||0
    p.block=!!input.block&&p.energy>1
   }else{
    const follow=ally&&g.order==='Follow'
    const regroup=follow||ally&&g.order==='Guard'&&dist(hero,target)>2.4
    const goal=regroup?hero:target
    const range=dist(p,goal)
    if(range>(regroup?1.25:.87)){
     dx=(goal.x-p.x)/range*.64;dz=(goal.z-p.z)/range*.64
    }
    if(!follow&&d<1.25&&p.delay<=0){
     p.delay=.88+random()*.88
     cmd=random()<.44?'kick':'punch'
    }
    if(!cmd&&target.action&&target.age>.11&&p.energy>15&&p.delay>.58&&d<1.5)p.block=true
   }
   const m=moves[cmd]
   if(m&&p.energy>=m.cost&&!p.block){
    p.action=cmd;p.age=0;p.energy-=m.cost
    const len=Math.hypot(dx,dz)
    p.evade=len?[dx/len,dz/len]:[-Math.sin(p.yaw),-Math.cos(p.yaw)]
   }else{
    const speed=(p.block?1:2.75)/Math.max(1,Math.hypot(dx,dz))
    move(p,dx*speed*dt,dz*speed*dt)
    p.walk=Math.min(1,Math.hypot(dx,dz)*1.5);p.stride+=dt*speed*4*p.walk
    p.energy=Math.max(0,Math.min(100,p.energy+(p.block?-5:19)*dt))
   }
  }
  if(p.action){
   const m=moves[p.action]
   const before=p.age;p.age+=dt
   if(p.action==='dodge')move(p,p.evade[0]*dt*2.65,p.evade[1]*dt*2.65)
   else if(before<m.hit&&p.age>=m.hit&&d<m.range&&
     (target.x-p.x)*Math.sin(p.yaw)+(target.z-p.z)*Math.cos(p.yaw)>.3*d)hits.push([p,target,m])
   if(p.age>=m.total)p.action=''
  }
 }
 for(const [p,q,m] of hits){
  if(q.action==='dodge'||!q.hp)continue
  const guard=q.block&&q.energy>=5
  q.hp=Math.max(0,q.hp-(guard?2:m.damage))
  if(guard)q.energy-=5
  else {q.stun=.19;q.action=''}
  move(q,Math.sin(p.yaw)*.14,Math.cos(p.yaw)*.14)
  if(!p.i||!q.i)g.impact=.09
 }
 for(const p of all)for(const q of all){
  if(!p.hp||!q.hp||p.i>=q.i)continue
  const d=dist(p,q)
  if(d<.68){
   const k=(.68-d)/2,x=d?(q.x-p.x)*k/d:k,z=d?(q.z-p.z)*k/d:0
   move(q,x,z);move(p,-x,-z)
  }
 }
 const alive=[0,1].map(t=>all.some(p=>p.team===t&&p.hp))
 if(!alive[0]||!alive[1])g.winner=alive[0]?0:alive[1]?1:2
}
