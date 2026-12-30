// One checkpoint per tab. A fresh navigation, including a deliberate Exit,
// never inherits another visit's game. Only reload consumes the checkpoint.
const key='nostalgia:reload:1'
function read(){
 try{
  const value=JSON.parse(sessionStorage.getItem(key)||'null')
  sessionStorage.removeItem(key)
  const reload=performance.getEntriesByType('navigation')[0]?.type==='reload'||performance.navigation?.type===1
  if(reload&&value?.url===location.href)return value
 }catch{}
}
const saved=read()
export function restored(kind){
 return saved?.kind===kind?saved.data:null
}
export function checkpoint(kind,snapshot){
 function save(){
  try{
   const data=snapshot()
   if(data)sessionStorage.setItem(key,JSON.stringify({url:location.href,kind,data,time:Date.now()}))
   else sessionStorage.removeItem(key)
  }catch{}
 }
 function hide(){if(document.hidden)save()}
 save()
 const timer=setInterval(save,4000)
 window.addEventListener('pagehide',save)
 document.addEventListener('visibilitychange',hide)
 return ()=>{
  clearInterval(timer)
  window.removeEventListener('pagehide',save)
  document.removeEventListener('visibilitychange',hide)
  try{sessionStorage.removeItem(key)}catch{}
 }
}
// Preserve the local race/toss clock across the time spent loading.
// Online clocks always come from the server.
export function resumePractice(game,record=saved,now=Date.now()){
 if(record?.kind!=='practice:'+game||!record.data?.players)return null
 const s=structuredClone(record.data),gap=Math.max(0,now-record.time)
 function shift(o,keys){
  if(o)for(const k of keys)if(o[k])o[k]+=gap
 }
 if(game==='boat'||game==='cycle'){
  shift(s,['start','end'])
  for(const p of s.players){
   shift(p,['t','last','finish'])
   if(p.strokes)p.strokes=p.strokes.map(v=>v+gap)
  }
 }
 if(game==='gilli'){
  shift(s.toss,['start','end','strike'])
  shift(s.flight,['start','end'])
  for(const r of Object.values(s.flight?.runs||{}))shift(r,['start','arrival'])
 }
 return s
}
