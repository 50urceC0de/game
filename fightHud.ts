import {moves,combos} from './fight.js'
import {stopReaction} from './reactions'

type Zone={id:string,x:number,y:number,w:number,h:number,run?:()=>void,disabled?:boolean}
const dark='#102932ed',gold='#ffbe54',white='#fff2d7'
const inside=(b:Zone,x:number,y:number)=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h

// All positions, drawing and hit testing share the same unrotated CSS pixel space.
export function fightHud(canvas:HTMLCanvasElement,g,seat,size,net,input,tap,options){
 const ctx=canvas.getContext('2d')!
 const me=g.people[seat],team=me.team
 const fingers=new Map<number,Zone>()
 let zones:Zone[]=[],w=0,h=0,last=-100,modal='',result=false,dirty=true
 let previous=''
 let muted=localStorage.reactionsOff==='1'
 const doc=document as any,root=doc.documentElement
 const request=root.requestFullscreen||root.webkitRequestFullscreen
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
 const active=()=>doc.fullscreenElement||doc.webkitFullscreenElement
 const full=async()=>{
  try{
   if(active())await (doc.exitFullscreen||doc.webkitExitFullscreen).call(doc)
   else if(request)await request.call(root)
   else modal='screen'
  }catch{modal='screen'}
  dirty=true
 }
 function box(x,y,width,height,r,color,border=''){
  ctx.beginPath();ctx.roundRect(x,y,width,height,r);ctx.fillStyle=color;ctx.fill()
  if(border){ctx.strokeStyle=border;ctx.stroke()}
 }
 function label(text,x,y,font=12,color=white,max=w){
  ctx.fillStyle=color;ctx.font='700 '+font+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(String(text),x,y,max)
 }
 function button(id,title,x,y,width,height,run?:()=>void,style='normal',disabled=false){
  zones.push({id,x,y,w:width,h:height,run,disabled})
  const pressed=me.action===id||id==='block'&&me.block||Array.from(fingers.values()).some(b=>b.id===id)
  const lit=style==='primary'||pressed,accent=style==='combo'
  const fill=disabled?'#28363bba':pressed?'#fff0be':lit?gold:accent?'#402b1bea':dark
  const radius=Math.min(16,height*.32)
  box(x,y+2,width,height,radius,'#0e181a66')
  box(x,y+Number(pressed),width,height,radius,fill,accent&&!disabled?'#e3ac5a':'#fff1cf59')
  label(title,x+width/2,y+height/2+Number(pressed),width>70&&height>42?14:width<54?11:12,disabled?'#bac1c1':lit?'#302412':accent?'#ffdc92':white,width-7)
 }
 function panel(title,width,height){
  zones=[]
  ctx.fillStyle='#08151fa6';ctx.fillRect(0,0,w,h)
  const x=(w-width)/2,y=(h-height)/2
  box(x,y,width,height,21,'#102932fa','#f5ce868c')
  label(title,w/2,y+32,22,white,width-20)
  return [x,y]
 }
 function reset(){
  fingers.clear();input.x=input.z=0;input.drag=null;input.block=false;input.attacks.length=0;dirty=true
 }
 function draw(now,finished){
  if(finished!==result){result=finished;modal='';reset()}
  if(!dirty&&now-last<32)return
  last=now
  if(w!==canvas.clientWidth||h!==canvas.clientHeight){
   w=canvas.clientWidth;h=canvas.clientHeight
   if(!w||!h)return
   const scale=Math.min(2,devicePixelRatio,Math.sqrt(1500000/(w*h)))
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
   ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
   reset()
  }
  if(!w||!h)return
  const {exit,again,room,error,dismiss,status,quit}=options.current
  // Only repaint changed controls. Camera and character motion stay on WebGL.
  const watch=me.hp?me:g.people.find(p=>p.team===team&&p.hp)||me
  const rival=g.people[watch.target]
  const snapshot=[result,g.winner,watch.i,watch.hp,watch.energy|0,rival?.i,rival?.hp,rival?.energy|0,
   me.hp,me.action,me.block,me.heldBy,me.holding,me.escapes,g.order,net?.captain,status,
   room?.mic,room?.voices.length,room?.muted.join(','),error,modal,!!active(),muted,
   g.people.reduce((mask,p)=>p.hp?mask|(1<<p.i):mask,0)].join('|')
  if(!dirty&&snapshot===previous&&modal!=='voice')return
  previous=snapshot;dirty=false
  ctx.clearRect(0,0,w,h);zones=[]
  const width=Math.min(w-24,360)
  if(result){
   const replay=!net?.world&&!seat
   const [x,y]=panel(g.winner===2?'Draw':g.winner===team?'Your team wins':'Rivals win',width,158)
   label(replay?'Ready for another round?':net?.world?'Match complete':'Waiting for host',w/2,y+64,13,'#e7c99c')
   const bw=replay?(width-42)/2:width-32
   if(replay)button('again','Rematch',x+16,y+91,bw,48,again,'primary')
   button('exit',net?.world?'Back to Mohalla':net?'Leave':'Change teams',x+width-16-bw,y+91,bw,48,exit,replay?'normal':'primary')
   return
  }
  const mw=Math.min(182,w*.179)
  for(const p of [watch,g.people[watch.target]]){
   if(!p)continue
   const x=9+p.team*(mw+4)
   box(x,9,mw,46,11,dark)
   label(p.i===seat?'YOU':(p.team===team?'ALLY ':'RIVAL ')+(net?.world?Math.floor(p.i/2)+1:p.i%size+1),x+mw*.27,21,10,white,mw*.47)
   label(p.hp+' HP',x+mw*.75,21,10,white,mw*.43)
   for(const [y,value,color] of [[31,p.hp,p.team?'#ff7455':'#48b8ff'],[42,p.energy,gold]] as const){
    const bar=y===31?7:4
    box(x+8,y,mw-16,bar,3,'#ffffff33')
    if(value>0)box(x+8,y,(mw-16)*value/100,bar,3,color)
   }
  }
  const count=[0,1].map(t=>g.people.filter(p=>p.team===t&&p.hp).length).join(' vs ')
  const info=me.heldBy>=0?'Escape × '+(3-me.escapes):!me.hp?'Spectating':status&&status!=='Street Fight'?status:count
  const mid=Math.min(116,w*.19)
  box(w/2-mid/2,10,mid,32,14,dark)
  label(info,w/2,26,12,white,mid-10)
  let edge=w-9
  function tool(id,title,run,bw=44){
   edge-=bw;button(id,title,edge,9,bw,40,run);edge-=5
  }
  tool('quit',net?.world?'Leave':room&&!seat?'End room':'Exit',quit,room&&!seat?72:55)
  tool('audio',muted?'🔇':'🔊',()=>{muted=!muted;localStorage.reactionsOff=muted?'1':'0';if(muted)stopReaction()})
  if(room)tool('voice',room.mic?'Mic on':'Voice',()=>{modal='voice';reset()},56)
  else if(!net?.world&&(request||ios))tool('full',active()?'⤡':request?'⛶':'App',full)
  if(g.winner===null&&me.hp){
   const r=Math.min(62,h*.15,w*.09),cx=r+Math.max(14,w*.04),cy=h-r-20
   box(cx-r,cy-r,2*r,2*r,r,'#10293266','#fff1cbb3')
   box(cx+r*.64*input.x-r*.43,cy-r*.64*input.z-r*.43,r*.86,r*.86,r*.43,gold)
   zones.push({id:'stick',x:cx-r,y:cy-r,w:2*r,h:2*r})
   const bw=Math.max(44,Math.min(70,w*.087)),gap=5,pad=bw*3+gap*2
   const bh=Math.max(40,Math.min(52,h*.128)),x=w-pad-12,y=h-3*bh-30
   for(const [i,key] of ['power','spin','leap'].entries()){
    const first=combos[key][0],cost=moves[key].cost+(me.action===first?0:moves[first].cost)
    button(key,['Power','Spin','Fly'][i],x+i*(bw+gap),y,bw,bh,undefined,'combo',me.energy<cost||me.heldBy>=0||me.holding>=0)
   }
   const half=(pad-gap)/2
   button('punch','Punch',x,y+bh+gap,half,bh+6,undefined,'primary')
   button('kick','Kick',x+half+gap,y+bh+gap,half,bh+6,undefined,'primary')
   for(const [i,key] of ['dodge','block',me.heldBy>=0?'escape':'grab'].entries())
    button(key,key[0].toUpperCase()+key.slice(1),x+i*(bw+gap),y+2*bh+16,bw,bh,undefined,key==='escape'?'primary':'normal')
   if(size>1&&(!net||seat===net.captain)){
    const start=cx+r+8,space=x-start-6,cols=space<186?2:4,ow=Math.min(65,space/cols)
    for(const [i,order] of ['Auto','Follow','Guard','Focus'].entries())
     button(order,order,start+(space-ow*cols)/2+i%cols*ow,h-52-(Math.ceil(4/cols)-1-Math.floor(i/cols))*44,ow-4,39,()=>{g.order=order;g.changed=true},g.order===order?'primary':'normal')
   }
  }
  if(error||modal==='screen'){
   const [x,y]=panel(error?'Connection':'Full screen',width,164)
   label(error|| (ios?'Share → Add to Home Screen':'Full screen blocked by browser'),w/2,y+69,13,white,width-24)
   button('close',error?'Retry audio / Close':'Close',x+16,y+100,width-32,46,()=>{modal='';if(error)dismiss()},'primary')
  }else if(room&&modal==='voice'){
   const peers=room.slots.map((p,i)=>p&&i!==seat&&Math.floor(i/room.n)===team?i:-1).filter(i=>i>=0)
   const height=Math.min(h-12,164+Math.ceil(peers.length/2)*45)
   const [x,y]=panel('Team voice · '+room.voices.length,width,height)
   if(request||ios)button('full',active()?'⤡':request?'⛶':'App',x+width-54,y+9,43,38,full)
   const col=(width-38)/2
   button('mic',room.mic?'Mute mic':'Enable mic',x+16,y+56,col,39,()=>net.mic())
   button('listen','Enable audio',x+22+col,y+56,col,39,()=>net.listen())
   peers.forEach((id,i)=>button('peer'+id,room.slots[id].name+(room.muted.includes(id)?' · Unmute':' · Mute'),x+16+i%2*(col+6),y+101+Math.floor(i/2)*45,col,39,()=>net.mute(id)))
   button('close','Close',x+16,y+height-54,width-32,42,()=>{modal=''},'primary')
  }
 }
 function point(e:PointerEvent){
  const rect=canvas.getBoundingClientRect()
  const dx=e.clientX-rect.left,dy=e.clientY-rect.top
  return getComputedStyle(canvas).getPropertyValue('--rotated').trim()==='1'
   ?[dy*w/rect.height,(rect.width-dx)*h/rect.width]:[dx*w/rect.width,dy*h/rect.height]
 }
 function move(e:PointerEvent){
  const b=fingers.get(e.pointerId)
  if(!b||b.disabled)return
  const [x,y]=point(e)
  if(b.id==='stick'){
   const u=x-b.x-b.w/2,v=b.y+b.h/2-y,k=Math.max(b.w*.34,Math.hypot(u,v))
   input.x=u/k;input.z=v/k;dirty=true
  }else if(b.id==='camera'&&input.drag){
   input.orbit+=(x-input.drag[0])*.008;input.drag=[x,y]
  }
 }
 function down(e:PointerEvent){
  e.preventDefault()
  const [x,y]=point(e)
  let b=zones.find(z=>inside(z,x,y))
  if(!b){
   if(result||modal||options.current.error||g.winner!==null)return
   b={id:'camera',x,y,w:0,h:0}
  }
  if(b.disabled||(['stick','camera'].includes(b.id)&&Array.from(fingers.values()).some(f=>f.id===b.id)))return
  canvas.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,b);dirty=true
  if(b.run)return
  if(b.id==='camera')input.drag=[x,y]
  else if(b.id==='stick')move(e)
  else if(b.id==='block')input.block=true
  else tap(b.id)
 }
 function release(e:PointerEvent){
  const b=fingers.get(e.pointerId)
  if(!b)return
  fingers.delete(e.pointerId);dirty=true
  if(b.id==='stick')input.x=input.z=0
  if(b.id==='camera')input.drag=null
  if(b.id==='block')input.block=Array.from(fingers.values()).some(z=>z.id==='block')
  if(e.type==='pointerup'&&b.run){
   const [x,y]=point(e)
   if(zones.some(z=>z.id===b.id)&&inside(b,x,y))b.run()
  }
 }
 function key(e:KeyboardEvent){
  if(e.repeat)return
  const id=e.key==='Escape'?(result?'exit':'close'):e.key==='Enter'&&result?(zones.some(z=>z.id==='again')?'again':'exit'):''
  if(id)zones.find(z=>z.id===id)?.run?.()
 }
 const abort=new AbortController(),opts={signal:abort.signal}
 canvas.addEventListener('pointerdown',down,opts)
 canvas.addEventListener('pointermove',move,opts)
 for(const name of ['pointerup','pointercancel','lostpointercapture'] as const)canvas.addEventListener(name,release,opts)
 window.addEventListener('keydown',key,opts)
 window.addEventListener('blur',reset,opts)
 return {draw,dispose:()=>{abort.abort();reset()}}
}
