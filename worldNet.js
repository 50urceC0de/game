export function connectWorld(profile,onUpdate){
 const token=crypto.randomUUID()
 let sleeping=false
 let position={x:0,z:9,a:0,j:0},closed=false,timer,errors=0,last='',idle=0
 const payload=()=>JSON.stringify({...profile,...position,token})
 async function tick(){
  if(closed)return
  sleeping=false
  const start=performance.now(),body=payload()
  try{
   const r=await fetch('/api/world',{method:'POST',headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(6000)})
   if(!r.ok)throw Error()
   const state=await r.json()
   if(closed)return
   onUpdate(state);errors=0
   idle=last===body?idle+1:0;last=body
  }catch{
   if(closed)return
   errors++;onUpdate({peers:[],retry:true})
  }
  const delay=errors?Math.min(5000,500*2**errors):document.hidden?4000:idle>6?550:200
  sleeping=!errors&&idle>6&&!document.hidden
  timer=setTimeout(tick,Math.max(15,delay-(performance.now()-start)))
 }
 function leave(){
  if(closed)return
  closed=true;clearTimeout(timer)
  navigator.sendBeacon?.('/api/world',new Blob([JSON.stringify({token,leave:true})],{type:'application/json'}))
 }
 function resume(){if(closed){closed=false;tick()}}
 window.addEventListener('pagehide',leave);window.addEventListener('pageshow',resume)
 tick()
 return {move(x,z,a,j){
  const round=n=>Math.round(n*100)/100
  const previous=position
  position={x:round(x),z:round(z),a:round(a),j:round(j)}
  if(sleeping&&(previous.x!==position.x||previous.z!==position.z||previous.j!==position.j)){clearTimeout(timer);idle=0;tick()}
 },close(){
  window.removeEventListener('pagehide',leave);window.removeEventListener('pageshow',resume);leave()
 }}
}
