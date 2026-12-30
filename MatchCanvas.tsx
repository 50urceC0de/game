import React,{createContext,useContext,useLayoutEffect,useRef} from 'react'
import {grounds} from './grounds.js'
import {touchDelta} from './viewport.js'
import {stopReaction} from './reactions'

type Score={title:string,caption:string,rows:string[],again?:()=>void,label?:string,busy?:boolean}
type Report=(score:Score|null)=>void
const ReportScore=createContext<Report>(()=>{})
export function FinalScore(score:Score){
 const report=useContext(ReportScore)
 useLayoutEffect(()=>{report(score)})
 useLayoutEffect(()=>()=>report(null),[report])
 return null
}

export function MatchCanvas({children,...props}){
 const layer=useRef<HTMLCanvasElement>(null)
 const ui=useRef<ReturnType<typeof createOverlay>>(null)
 const last=useRef<Score|null>(null)
 const report=useRef<Report>(score=>{last.current=score;ui.current?.refresh()}).current
 useLayoutEffect(()=>{
  const overlay=createOverlay(layer.current!,last)
  ui.current=overlay
  return ()=>{ui.current=null;overlay.dispose()}
 },[])
 useLayoutEffect(()=>ui.current?.update(props))
 return <ReportScore.Provider value={report}>
  {children}
  <canvas ref={layer} aria-label="Game controls and scores" style={{position:'absolute',inset:0,width:'100%',height:'100%',zIndex:12,pointerEvents:'none'}}/>
 </ReportScore.Provider>
}

const ink='#102f38f5',cream='#fff2d5',gold='#ffc45a',mint='#a1e4d1'
type Target={id:string,x:number,y:number,w:number,h:number,action:()=>void,disabled:boolean}
function createOverlay(canvas:HTMLCanvasElement,last){
 const main=canvas.parentElement!,ctx=canvas.getContext('2d')!
 const doc=document as any,root=doc.documentElement
 const full=()=>doc.fullscreenElement||doc.webkitFullscreenElement
 const request=root.requestFullscreen||root.webkitRequestFullscreen
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
 let p,w=0,h=0,frame=0,menu='',page=0,blocking=false,previous=''
 let muted=localStorage.reactionsOff==='1'
 const down=new Map<number,string>()
 let targets:Target[]=[]
 const refresh=()=>{if(!frame)frame=requestAnimationFrame(draw)}
 function rect(x,y,width,height,r,color,stroke=''){
  ctx.beginPath();ctx.roundRect(x,y,width,height,r);ctx.fillStyle=color;ctx.fill()
  if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}
 }
 function label(value,x,y,size,color,max){
  ctx.fillStyle=color;ctx.font='700 '+size+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(String(value),x,y,max)
 }
 function button(id,title,x,y,width,height,action,primary=false,disabled=false){
  targets.push({id,x,y,w:width,h:height,action,disabled})
  const pressed=Array.from(down.values()).includes(id),bright=primary||pressed
  rect(x,y,width,height,12,disabled?'#34464c':pressed?'#ffe2a2':primary?gold:ink,'#fff0d05e')
  label(title,x+width/2,y+height/2,width<52?16:13,disabled?'#adb9ba':bright?ink:cream,width-10)
 }
 function panel(title,caption,width,height){
  blocking=true;targets=[]
  ctx.fillStyle='#0618259c';ctx.fillRect(0,0,w,h)
  const x=(w-width)/2,y=(h-height)/2
  rect(x,y,width,height,20,'#102f38fc','#ffcf83a0')
  label(caption,w/2,y+21,11,gold,width-26)
  label(title,w/2,y+49,21,cream,width-26)
  return {x:x+14,y:y+74,span:width-28,bottom:y+height-14}
 }
 function close(){menu='';if(p.soil?.open)p.soil.toggle(false);refresh()}
 function exit(){if(p.online){menu='exit';refresh()}else p.exit()}
 async function screen(){
  try{
   if(full())await (doc.exitFullscreen||doc.webkitExitFullscreen).call(doc)
   else if(request)await request.call(root)
   else menu='screen'
  }catch{menu='screen'}
  refresh()
 }
 function draw(){
  frame=0
  if(!p)return
  const result=p.result||last.current,s=p.soil
  const width=canvas.clientWidth,height=canvas.clientHeight
  if(!width||!height)return
  const scale=Math.min(2,devicePixelRatio,Math.sqrt(1500000/(width*height)))
  const key=JSON.stringify([width,height,scale,p.world,p.online,p.busy,p.error,p.status,menu,page,!!full(),muted,
   s?.open,s?.disabled,s?.ground,s?.fixed,result,!!result?.again,...down.values()])
  if(previous===key)return
  previous=key
  if(w!==width||h!==height||canvas.width!==Math.round(width*scale)){
   w=width;h=height;canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
   ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
  }
  ctx.clearRect(0,0,w,h);targets=[];blocking=false
  const pw=Math.min(412,w-24)
  if(p.error||menu){
   const confirm=!p.error&&menu==='exit'
   const b=panel(p.error?'Game notice':confirm?'Exit this game?':'Full screen',p.game, pw,190)
   const lines=p.error?String(p.error).match(/.{1,46}(?:\s|$)|.{1,46}/g):confirm?['Your seat will be released or forfeited.']:ios?['Share → Add to Home Screen → Add','Open the game from the new icon.']:['Your browser blocked full screen.']
   lines?.slice(0,3).forEach((line,i)=>label(line,w/2,b.y+6+i*18,13,cream,b.span))
   if(p.error)button('dismiss','Close',b.x,b.bottom-43,b.span,43,p.dismiss,true)
   else if(confirm){
    button('cancel','Stay',b.x,b.bottom-43,b.span/2-4,43,close,true)
    button('leave','Exit game',w/2+4,b.bottom-43,b.span/2-4,43,p.exit,false,p.busy)
   }else button('close','Close',b.x,b.bottom-43,b.span,43,close,true)
   return
  }
  if(result){
   const {rows,title,caption,label:againLabel,again,busy}=result
   const limit=Math.max(2,Math.floor((h-160)/26)),paged=rows.length>limit
   const per=paged?Math.max(1,limit-2):limit,pages=Math.max(1,Math.ceil(rows.length/per))
   page=Math.min(page,pages-1)
   const b=panel(title,caption,pw,144+Math.min(rows.length,per)*26+(paged?46:0))
   rows.slice(page*per,(page+1)*per).forEach((row,i)=>{
    rect(b.x,b.y+i*26,b.span,24,6,i%2?'#20414a':'#27515a')
    label(row,w/2,b.y+i*26+12,13,cream,b.span-14)
   })
   if(paged)button('page','More scores  '+(page+1)+' / '+pages,b.x,b.bottom-89,b.span,38,()=>{page=(page+1)%pages;refresh()})
   const half=b.span/2-4
   if(p.world)button('exit','Back to Mohalla',b.x,b.bottom-44,b.span,44,exit,true)
   else{
    if(again)button('again',againLabel||'Play again',b.x,b.bottom-44,half,44,()=>last.current?.again?.(),true,busy||p.busy)
    else label('Waiting for host',b.x+half/2,b.bottom-22,12,mint,half)
    button('exit','Exit',w/2+4,b.bottom-44,half,44,exit,false,p.busy)
   }
   return
  }
  page=0
  if(s?.open){
   const bh=Math.min(47,(h-146)/3)
   const b=panel('Ground & camera','KANCHE',pw,130+3*bh)
   grounds.forEach(([name,color],i)=>{
    const x=b.x+i%3*b.span/3,y=b.y+Math.floor(i/3)*bh,bw=b.span/3-4
    button('soil'+i,name,x,y,bw,bh-4,()=>p.soil.select(i),s.ground===i)
    rect(x+10,y+bh-9,bw-20,4,2,color)
   })
   button('camera',s.fixed?'Camera · Top-down':'Camera · Follow',b.x+b.span/3,b.y+2*bh,2*b.span/3-4,bh-4,()=>p.soil.camera(!s.fixed))
   button('done','Done',b.x,b.bottom-39,b.span,39,close,true)
   return
  }
  let right=w-10
  function tool(id,title,width,fn,disabled=false){
   right-=width;button(id,title,right,10,width,42,fn,false,disabled);right-=5
  }
  tool('exit',p.world?'Leave':'Exit',57,exit,p.busy)
  if(s)tool('soil','Soil',52,()=>p.soil.toggle(true),s.disabled)
  if(!p.world&&(request||ios))tool('full',full()?'⤡':request?'⛶':'App',43,screen)
  tool('sound',muted?'🔇':'🔊',43,()=>{muted=!muted;localStorage.reactionsOff=muted?'1':'0';if(muted)stopReaction();refresh()})
  if(p.status){
   const sw=Math.min(184,w*.31)
   rect(w-sw-10,72,sw,28,10,ink)
   label(p.status,w-sw/2-10,86,11,mint,sw-12)
  }
 }
 function target(e:PointerEvent){
  const b=canvas.getBoundingClientRect()
  const [dx,dy]=touchDelta(canvas,e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2)
  const x=w/2+dx,y=h/2+dy
  return targets.find(t=>x>=t.x&&x<t.x+t.w&&y>=t.y&&y<t.y+t.h)
 }
 // Capture only UI touches. Other pointers keep their game-specific gesture handlers.
 function pointer(e:PointerEvent){
  const id=e.pointerId
  if(e.type==='pointerdown'){
   const t=target(e)
   if(!blocking&&!t)return
   main.setPointerCapture(id);down.set(id,t&&!t.disabled?t.id:'')
  }else if(!down.has(id))return
  e.stopImmediatePropagation();e.preventDefault()
  if(e.type==='pointermove')return
  if(e.type!=='pointerdown'){
   const key=down.get(id);down.delete(id)
   if(e.type==='pointerup'){
    const t=target(e)
    if(t&&!t.disabled&&key===t.id)t.action()
   }
  }
  refresh()
 }
 const abort=new AbortController(),opts={signal:abort.signal,capture:true}
 for(const name of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'] as const)main.addEventListener(name,pointer,opts)
 for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,refresh,opts)
 window.addEventListener('keydown',e=>{
  if(e.repeat||!blocking)return
  if(e.key==='Escape'){if(p.error)p.dismiss();else if(menu||p.soil?.open)close();else exit()}
  if(e.key==='Enter')targets.find(t=>!t.disabled&&['again','done','dismiss','cancel','close'].includes(t.id))?.action()
 },opts)
 const resize=new ResizeObserver(refresh);resize.observe(canvas)
 return {refresh,update(props){p=props;refresh()},dispose(){resize.disconnect();abort.abort();cancelAnimationFrame(frame)}}
}
