import {nearby} from './proximity.js'

// Voice is peer-to-peer. World updates carry only short-lived connection descriptions.
export function nearbyVoice(report){
 let stream,id,me,ice,attempt=0,pending=false,last=0,timer,previous=''
 const links=new Map()
 function status(message){
  const count=[...links.values()].filter(l=>l.pc.connectionState==='connected').length
  const text=message||(pending?'Allow mic…':stream?'Mic ON · '+count:'Mic off')
  if(previous!==text){previous=text;report({text,on:!!stream,count})}
 }
 function drop(l){
  if(links.get(l.peer.id)!==l)return
  links.delete(l.peer.id)
  l.pc.onicecandidate=l.pc.onconnectionstatechange=l.pc.ontrack=l.pc.onicegatheringstatechange=null
  l.pc.close()
  l.audio.pause();l.audio.srcObject=null
  status()
 }
 function stop(message){
  attempt++;pending=false
  clearInterval(timer)
  for(const l of links.values())drop(l)
  stream?.getTracks().forEach(t=>t.stop())
  stream=id=ice=me=null
  status(message)
 }
 async function toggle(){
  if(stream||pending){stop();return}
  if(!navigator.mediaDevices?.getUserMedia||!globalThis.RTCPeerConnection){status('Mic unavailable');return}
  const token=++attempt
  pending=true;status()
  try{
   const input=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})
   if(token!==attempt||document.hidden){input.getTracks().forEach(t=>t.stop());if(token===attempt)stop();return}
   pending=false;stream=input;id=crypto.randomUUID()
   input.getAudioTracks()[0].onended=()=>{if(input===stream)stop()}
   last=performance.now()
   timer=setInterval(()=>{if(performance.now()-last>2500)stop('Reconnect mic')},250)
   status()
  }catch(e){if(token===attempt)stop(e.name==='NotAllowedError'?'Allow mic in browser':e.name==='NotFoundError'?'No microphone':'Retry mic')}
 }
 function create(peer,call){
  const pc=new RTCPeerConnection({iceServers:ice}),audio=new Audio()
  const l={peer,pc,audio,call,start:performance.now()}
  links.set(peer.id,l)
  pc.ontrack=e=>{
   if(links.get(peer.id)!==l||e.track.kind!=='audio')return
   audio.srcObject=new MediaStream([e.track])
   audio.autoplay=true
   audio.setAttribute('playsinline','')
   audio.play().catch(()=>{if(links.get(peer.id)===l)stop('Tap mic to retry')})
  }
  pc.onconnectionstatechange=()=>{
   if(['failed','disconnected','closed'].includes(pc.connectionState)){drop(l);return}
   if(pc.connectionState==='connected')l.signal=null
   status()
  }
  pc.addTrack(stream.getAudioTracks()[0],stream)
  return l
 }
 // Polls carry evolving SDP snapshots. Apply only new candidates after
 // the first description, even if a poll arrived during setRemoteDescription.
 function updateCandidates(l,m){
  if(!m||m.call!==l.call||!l.ready||m.sdp===l.received)return
  l.received=m.sdp
  for(const candidate of m.sdp.match(/^a=candidate:.*$/gm)||[]){
   if(l.seen.has(candidate))continue
   l.seen.add(candidate)
   l.pc.addIceCandidate({candidate:candidate.slice(2),sdpMLineIndex:0}).catch(()=>{
    l.seen.delete(candidate)
    l.received=null
   })
  }
 }
 async function negotiate(l,remote){
  const {pc,peer}=l
  try{
   if(remote){
    await pc.setRemoteDescription({type:remote.type,sdp:remote.sdp})
    l.seen=new Set(remote.sdp.match(/^a=candidate:.*$/gm)||[])
    l.received=remote.sdp
    l.ready=true
    if(remote.type==='answer')return
   }
   await pc.setLocalDescription(remote?await pc.createAnswer():await pc.createOffer())
   const publish=()=>{
    if(pc.connectionState==='connected'||links.get(peer.id)!==l||!pc.localDescription)return
    const {type,sdp}=pc.localDescription
    l.signal={to:peer.id,target:peer.voice.id,call:l.call,type,sdp}
   }
   pc.onicecandidate=publish
   pc.onicegatheringstatechange=publish
   publish()
  }catch{drop(l)}
 }
 function move(pos){
  for(const l of links.values())if(!nearby(pos,l.peer))drop(l)
 }
 function sync(state,pos,session){
  if(state.retry||state.arenaError||state.fairError||state.arena?.seat>=0||state.fair?.seats?.some(s=>s.id===state.id)){
   if(stream||pending)stop()
   return
  }
  if(!stream||session!==id)return
  if(me&&me!==state.id){stop();return}
  me=state.id;last=performance.now()
  ice=state.ice||ice
  if(!ice)return
  const peers=state.peers.filter(p=>p.voice&&nearby(pos,p)).slice(0,3)
  for(const l of links.values()){
   const current=peers.find(p=>p.id===l.peer.id&&p.voice.id===l.peer.voice.id)
   if(!current||l.pc.connectionState!=='connected'&&last-l.start>14000)drop(l)
   else l.peer=current
  }
  for(const p of peers){
   let l=links.get(p.id)
   const m=p.voice.signal
   if(l&&m?.type===(me<p.id?'answer':'offer'))updateCandidates(l,m)
   if(me<p.id){
    if(!l)negotiate(create(p,crypto.randomUUID()))
    else if(m?.type==='answer'&&m.call===l.call&&!l.answered){
     l.answered=true;negotiate(l,m)
    }
   }else if(m?.type==='offer'&&m.call!==l?.call){
    if(l)drop(l)
    negotiate(create(p,m.call),m)
   }
  }
 }
 return {toggle,stop,move,sync,packet:()=>stream?{id,needIce:!ice,signals:[...links.values()].map(l=>l.signal).filter(Boolean)}:undefined}
}
