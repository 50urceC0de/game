export const combos={power:['punch','punch'],spin:['kick','kick'],leap:['punch','kick']}
const buttons=['punch','kick','dodge','grab','escape',...Object.keys(combos)]
export function strikes(list){
 return Array.isArray(list)?list.slice(0,5).filter(k=>buttons.includes(k)):[]
}
export function enqueue(p,list){
 const fresh=strikes(list).filter(k=>p.heldBy>=0?k==='escape':k!=='escape')
 if(!fresh.length)return
 p.buffer=[...(p.buffer||[]),...fresh].slice(0,4)
}
export const moves={
 power:{cost:22,hit:.23,total:.59,range:1.3,damage:19},
 spin:{cost:24,hit:.34,total:.71,range:1.68,damage:20},
 leap:{cost:21,hit:.27,total:.6,range:1.53,damage:17},
 grab:{cost:17,hit:.23,total:.68,range:.92,damage:0},
 punch:{cost:9,hit:.16,total:.35,range:1.03,damage:9},
 kick:{cost:18,hit:.31,total:.57,range:1.38,damage:16},
 dodge:{cost:14,hit:0,total:.44,range:0,damage:0}
}
export function match(size){
 const people=Array.from({length:2*size},(_,i)=>{
  const team=i>=size?1:0
  return {i,team,x:Math.ceil((i%size)/2)*(i%2?-1:1)*1.65,z:team?-1.55:1.55,
   heldBy:-1,holding:-1,grip:0,escapes:0,hp:100,energy:100,yaw:team?0:Math.PI,action:'',age:0,stun:0,fall:0,
   block:false,delay:.6+i*.12,stride:0,walk:0,target:(i+size)%(2*size)}
 })
 return {people,time:0,winner:null,order:'Auto',impact:0}
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const clamp=(x,r)=>Math.min(r,Math.max(-r,x))
function move(p,x,z){
 p.x=clamp(p.x+x,4.5);p.z=clamp(p.z+z,7)
}
function release(all,holder){
 const held=all[holder.holding]
 if(held){held.heldBy=-1;held.escapes=0}
 holder.holding=-1;holder.grip=0
}
export function step(g,input,dt,random=Math.random){
 if(g.winner!==null)return
 const all=g.people
 const controls=input.seats||{0:input}
 for(const p of all){
  const c=controls[p.i]
  if(!c)continue
  enqueue(p,c.attacks?.length?c.attacks:[c.attack])
  c.attacks=[];c.attack=''
  if(!p.hp||p.holding>=0)p.buffer=[]
  if(p.heldBy<0&&p.buffer?.[0]==='escape')p.buffer=[]
 }
 for(const h of all){
  if(h.holding<0)continue
  const q=all[h.holding],control=controls[q.i]
  h.grip-=dt
  if(!control)q.escapes+=dt*q.resolve
  else if(q.buffer?.length){q.escapes+=q.buffer.length;q.buffer=[]}
  if(q.escapes>=3||!h.hp||!q.hp||h.stun>0){release(all,h);h.stun=.32}
  else if(h.grip<=0){
   release(all,h);q.hp=Math.max(0,q.hp-9);q.stun=.27
   move(q,.48*Math.sin(h.yaw),.48*Math.cos(h.yaw))
  }
 }
 g.time+=dt;g.impact=Math.max(0,g.impact-dt)
 const hits=[]
 for(const p of all){
  if(!p.hp||p.holding>=0||p.heldBy>=0)continue
  const control=controls[p.i]
  const hero=all.find(a=>a.team===p.team&&controls[a.i]&&a.hp)
  const order=hero?controls[hero.i].order||p.plan||g.order:'Auto'
  const enemies=all.filter(q=>q.team!==p.team&&q.hp)
  if(!enemies.length)continue
  const closest=enemies.reduce((a,b)=>dist(p,a)<dist(p,b)?a:b)
  let target=closest
  const ally=!control&&hero
  if(ally&&order==='Focus'&&all[hero.target]?.hp)target=all[hero.target]
  if(ally&&order==='Guard')target=enemies.reduce((a,b)=>dist(hero,a)<dist(hero,b)?a:b)
  p.target=target.i
  const d=dist(p,target)
  p.stun=Math.max(0,p.stun-dt);p.delay-=dt;p.block=false;p.walk=0
  if(p.stun>0)continue
  let cmd='',dx=0,dz=0
  if(!p.action){
   p.yaw=Math.atan2(target.x-p.x,target.z-p.z)
   if(control){
    cmd=p.buffer?.shift()||''
    // Shortcuts still play and pay for both moves. Reuse a matching opener.
    if(combos[cmd]){
     const [first,second]=combos[cmd]
     if(p.chainUntil>g.time&&p.lastKey===first)cmd=second
     else if(p.energy>=moves[first].cost+moves[cmd].cost){
      p.buffer.unshift(second)
      p.chainUntil=0
      cmd=first
     }else cmd=''
    }
    if(cmd&&p.chainUntil>g.time){
     if(cmd==='punch'&&p.lastKey==='punch')cmd='power'
     if(cmd==='kick')cmd=p.lastKey==='kick'?'spin':'leap'
    }
    dx=control.x||0;dz=control.z||0
    p.block=!cmd&&!!control.block&&p.energy>1
   }else{
    const follow=ally&&order==='Follow'
    const regroup=follow||ally&&order==='Guard'&&dist(hero,target)>2.4
    const goal=regroup?hero:target
    const range=dist(p,goal)
    if(range>(regroup?1.25:.87)){
     dx=(goal.x-p.x)/range*.64;dz=(goal.z-p.z)/range*.64
    }
    if(!follow&&d<1.25&&p.delay<=0){
     p.delay=.88+random()*.88
     cmd=d<.9&&random()<.18?'grab':random()<.44?'kick':'punch'
    }
    if(!cmd&&target.action&&target.age>.11&&p.energy>15&&p.delay>.58&&d<1.5)p.block=true
   }
   if(!control&&cmd==="kick"&&random()<.28)cmd="spin"
   const m=moves[cmd]
   if(m&&p.energy>=m.cost&&!p.block){
    p.chainUntil=['punch','kick'].includes(cmd)?g.time+m.total+.65:0
    p.lastKey=cmd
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
   if(before<m.hit&&p.action!=='dodge'&&p.action!=='grab'&&d>.8){
    const advance=Math.min(d-.8,dt*(p.action==='leap'?2.6:1.05))
    move(p,advance*Math.sin(p.yaw),advance*Math.cos(p.yaw))
   }
   if(p.age>=m.total)p.action=''
  }
 }
 for(const [p,q,m] of hits){
  if(q.action==='dodge'||!q.hp||!p.hp||p.heldBy>=0)continue
  if(m===moves.grab){
   if(q.heldBy>=0||q.holding>=0)continue
   p.holding=q.i;p.grip=1.85;q.heldBy=p.i;q.escapes=0;q.resolve=1.15+random()*1.6
   p.buffer=[];q.buffer=[];p.chainUntil=q.chainUntil=0;p.action=q.action='';p.walk=q.walk=0;q.block=false;q.yaw=p.yaw+Math.PI
   continue
  }
  if(q.holding>=0)release(all,q)
  const guard=q.block&&q.energy>=5
  q.hp=Math.max(0,q.hp-(guard?2:m.damage))
  if(guard)q.energy-=5
  else {q.stun=m.damage>=17?.31:.19;q.action='';q.chainUntil=0}
  if(q.heldBy>=0&&!q.hp)release(all,all[q.heldBy])
  if(q.heldBy<0)move(q,Math.sin(p.yaw)*(guard?.06:m.damage>=17?.55:.14),Math.cos(p.yaw)*(guard?.06:m.damage>=17?.55:.14))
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
