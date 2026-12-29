import * as T from 'three'
import {rotateToward,tension} from './kite.js'
import {thread,cutMotion} from './kiteThread.js'
import {raceMotion} from './raceMotion.js'
import {glide} from './boats.js'
import {avatar} from './residents.js'
import {venues} from './venues.js'
import {station,tossHeight} from './gilli.js'
const colors=[0x087bd5,0xff4a21,0xffbc18,0x00957b,0x9a42dc,0xff6098,0x00bddd,0x90482d,0xa1c820,0x303768]
const clamp=t=>Math.max(0,Math.min(t,1))
const PI=Math.PI
function shape(parent,x,y,z,w,h,d,color,kind='box'){
 const geo=kind==='wheel'?new T.TorusGeometry(.45,.055,5,18):kind==='ball'?new T.SphereGeometry(.5,8,6):new T.BoxGeometry()
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color}))
 m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m
}
function rod(m,x,y,z,a,b,c){
 const v=new T.Vector3(a-x,b-y,c-z)
 m.position.set((a+x)/2,(b+y)/2,(c+z)/2)
 m.scale.y=v.length()
 if(m.scale.y>.001)m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
}
function dispose(group){
 group.removeFromParent()
 group.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})
}
function build(scene,a){
 const root=new T.Group(),[cx,cz]=venues[a.game]
 root.position.set(cx,a.game==='kite'?4.03:.09,cz);scene.add(root)
 const actors=a.seats.map(({look},i)=>{
  const actor=avatar(look),body=actor.player,c=colors[i]
  root.add(body)
  if(!body.userData.articulated)body.children[0].material.color.setHex(c)
  const prop=new T.Group();root.add(prop)
  const line=a.game==='kite'?thread(root,0xffefbf):null
  if(a.game==='cycle'){
   for(const sign of [-1,1]){
    shape(prop,0,.51,sign*.82,1,1,1,0x152d34,'wheel').rotation.y=PI/2
    shape(prop,0,.83,sign*.65,.1,.91,.12,c).rotation.x=-sign*.42
   }
   shape(prop,0,1,0,.14,.15,1.37,c)
   shape(prop,0,1.44,-.65,.86,.08,.1,0x26323d)
   body.scale.setScalar(.86)
  }
  if(a.game==='boat'){
   shape(prop,0,.22,0,1.05,.33,1.95,c)
   for(const sign of [-1,1]){
    shape(prop,0,.44,sign*.75,1.04,.18,.78,c).rotation.x=-sign*.5
    shape(prop,0,.65,sign*.25,.84,.13,.83,0xffefcc).rotation.x=sign*.93
   }
  }
  if(a.game==='kite'){
   shape(prop,0,0,0,1.9,1.9,.12,c).rotation.z=PI/4
   shape(prop,0,0,0,.06,2.7,.14,0xffefbf)
   shape(prop,0,0,0,2.7,.055,.15,0xffefbf)
   shape(prop,0,-1.45,0,.48,.5,.12,c).rotation.z=PI/4
  }
  return {...actor,prop,line}
 })
 const balls=a.game==='kancha'?Array.from({length:Math.max(a.s.n*20+1,a.s.balls.length+1,a.replay?.frames[0]?.length||0)},(_,i)=>shape(root,0,.16,0,.31,.31,.31,[...colors,0xffbc18,0x00957b][i%4],'ball')):[]
 const stick=shape(root,0,.3,0,.135,1,.135,0x9b461a)
 const gilli=shape(root,0,.1,0,.14,.14,.52,0xffce54)
 stick.visible=gilli.visible=a.game==='gilli'
 const focus=new T.Vector3(cx,1,cz)
 const radius={kancha:11,kite:18,gilli:17,boat:12,cycle:20,fight:5}[a.game]
 const sever=a.game==='kite'?cutMotion(root):null
 const fallen=sever?actors[0].prop.clone():null
 if(fallen)root.add(fallen)
 const fromSky=([x,y,z])=>new T.Vector3(x/(.06*51),4+(y/.055-41)/40,z/(.11*54))
 const smoothRace=raceMotion()
 let first=true
 function frame(data,now,dt,mark){
  const {s,game,replay}=data
  const blend=first?1:1-Math.exp(-dt*11)
  first=false
  focus.set(cx,game==='kite'?9:game==='gilli'?2:1,cz)
  if(game==='kancha'){
   const points=replay?.frames[Math.max(0,Math.min(replay.frames.length-1,Math.floor((now-replay.at)/160)))]||s.balls
   balls.forEach((m,k)=>{
    m.visible=!!points[k]
    if(m.visible){
     const [x,z]=points[k]
     m.position.lerp(new T.Vector3(x*8,.17,z*8),blend)
     m.visible=Math.hypot(x,z)<1.55
    }
   })
  }
  const racers=game==='cycle'||game==='boat'?smoothRace(s.players.map((p,i)=>{
   const row={...p,i}
   glide(row,Math.min(now,s.end))
   return row
  }),dt):s.players
  const time=performance.now()/1000
  const fall=sever?.(s.cut?.crossing?s.cut:null,time,s.tick)
  if(fallen)fallen.visible=!!fall
  const progress=s.flight?clamp((now-s.flight.start)/(s.flight.end-s.flight.start)):0
  for(const [i,{player:b,pose,prop,line}] of actors.entries()){
   const p=racers[i],side=i%2?1:-1,lane=i-(s.n-1)/2
   const move=(x,y,z)=>b.position.lerp(new T.Vector3(x,y,z),blend)
   if(game==='kancha'){
    const [x,z]=p.pos
    const angle=Math.atan2(x,z)
    move(Math.sin(angle)*6.25,0,Math.cos(angle)*6.25)
    b.rotation.y=angle;b.rotation.x=s.turn===i?-.55:0
   }
   if(game==='boat'){
    move(side*4.95,0,11-Math.floor(i/2)*1.4);b.rotation.y=side*PI/2
    prop.position.lerp(new T.Vector3(lane*7/s.n,.01,12-p.d*.32),blend)
    prop.rotation.z=Math.sin(now*.006+i)*.09
    if(!i)focus.z=cz+12-Math.max(...racers.map(q=>q.d))*.32
   }
   if(game==='cycle'){
    const angle=p.d/75*2*PI,r=10+lane*3/s.n
    prop.position.lerp(new T.Vector3(Math.sin(angle)*r,0,Math.cos(angle)*r),blend)
    prop.rotation.y=angle-PI/2
    b.position.copy(prop.position);b.position.y=.63;b.rotation.y=prop.rotation.y;b.rotation.x=-.26
    pose(now*.015,p.v)
   }
   if(game==='kite'){
    move(lane*14/s.n,0,2)
    prop.position.lerp(new T.Vector3((p.xy[0]-500)/51,4+(364-p.xy[1])/40,-(p.depth||280)/54),blend)
    const grip=new T.Vector3(lane*14/s.n,1,2)
    const target=-(p.heading??(i%2?-1:1))
    prop.rotation.z=blend===1||!prop.visible?target:p.manual?rotateToward(prop.rotation.z,target,dt):prop.rotation.z+(target-prop.rotation.z)*blend
    const {x,z}=prop.position
    const dropped=fall&&s.cut.index===i
    prop.visible=!p.out&&!(dropped&&fall.age<1.25)
    line(prop.visible?grip:null,prop.position,time,p.slack||0,i,.55,tension(p,s.tick))
    if(dropped){
     const {age}=fall
     fallen.position.copy(fromSky(s.cut.world)).add(new T.Vector3(age,-age*age*2.8,age*.5))
     fallen.rotation.set(age*3,age,age*4)
     fall.draw(grip,fromSky(s.cut.crossing),fallen.position,.55)
    }
    b.rotation.y=Math.atan2(lane*14/s.n-x,2-z)
   }
   if(game==='fight'){
    const q=s.bout.people[i]
    move(q.x,0,q.z);b.rotation.y=q.yaw+PI
    pose(q.stride,q.walk*4)
    b.rotation.x=q.hp?0:1.45
    const arm=b.children.at(-1),leg=b.children.at(-2)
    if(q.action==='punch'||q.action==='power'||q.action==='grab'||q.block)arm.rotation.x=1.45
    if(['kick','spin','leap'].includes(q.action))leg.rotation.x=1.3
    focus.x+=q.x/s.n;focus.z+=q.z/s.n
   }
   if(game==='gilli'){
    const batter=s.turn<0?0:s.turn
    let [x,z]=station({...s,turn:batter},i)
    const run=s.flight?.runs[i]
    if(run){
     const t=clamp((now-run.start)/Math.max(1,run.arrival-run.start))
     x+=(run.x-x)*t;z+=(run.z-z)*t;pose(now*.012,t<1?5:0)
    }
    move(x*.55,0,z*.55)
    b.rotation.y=i===batter?0:PI
    if(i===batter){
     const f=s.flight,t=progress
     const h=s.toss?tossHeight(now-s.toss.start):f?f.height*(1-t)+17*t*(1-t):.13
     gilli.position.set(.55+(f?.x||0)*t*.55,h,(8+((f?.z??8)-8)*t)*.55)
     gilli.rotation.x=h>.2?now*.012:0
     rod(stick,.35,1,4.4,.58,s.toss?1.65:f?1.45:.15,f?3.25:4.1)
    }
   }
   const seat=data.seats[i]
   if(!seat.cpu)mark(b,seat.name,b,game==='fight'&&!s.bout.people[i].hp ? .72 : 2.38)
  }
 }
 return {frame,focus,radius,game:a.game,dispose:()=>dispose(root)}
}
export function liveScene(scene,mark=()=>{}){
 let data,received,model,key
 return {sync(a){
  const next=a&&[a.game,a.start,...a.seats.map(p=>p.look)].join(':')
  if(next!==key){model?.dispose();model=a?build(scene,a):null;key=next}
  data=a;received=performance.now()
 },draw(now,dt){
  if(!model)return null
  model.frame(data,data.now+Math.min(600,now-received),dt,mark)
  return model
 }}
}
