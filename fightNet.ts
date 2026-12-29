import {strikes} from './fight.js'
const token=localStorage.guest
async function request(body){
 const res=await fetch('/api/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,token}),signal:AbortSignal.timeout(12000)})
 const data=await res.json()
 if(data.error)throw Error(data.error)
 return data
}
export async function connect(options,update,report){
 const initial=await request(options)
 const {code,seat,n,ice}=initial,session=initial.slots[seat].session
 const peers=new Map(),seen=new Set(),channels=new Map(),mute=new Set()
 let closed=false,stream=null,timer,queue=Promise.resolve(),last=initial
 const notify=()=>{if(!closed)update({...last,connected:[...channels.keys()],voices:[...peers.values()].filter(p=>p.kind==='voice'&&p.pc.connectionState==='connected').map(p=>p.to),mic:!!stream?.getAudioTracks()[0]?.enabled,muted:[...mute]})}
 function call(op,body={}){
  const run=()=>request({op,code,session,...body})
  const res=queue.then(run,run)
  queue=res.catch(()=>{})
  return res
 }
 let history=[],tapId=0
 let relayTimer,outgoing=null,sequence=0,received={}
 async function relay(){
  if(closed)return
  const ids=net.players.filter(i=>!channels.has(i))
  if(net.round&&ids.length&&outgoing){
   const packet=outgoing
   outgoing=null
   try{
    const {packets}=await request({op:'fightRelay',session,code,round:net.round,ids,packet})
    for(const [i,m] of Object.entries<any>(packets||{})){
     if(received[i]===m.seq||channels.has(+i)||m.round!==net.round)continue
     received[i]=m.seq;receive(+i,m)
    }
   }catch(e){report('Relay delayed. Retrying…')}
  }
  if(!closed)relayTimer=setTimeout(relay,120)
 }
 const net:any={seat,n,code,channels,inputs:{},latest:null,round:initial.round,
  ready:(asset,confirmed)=>call('fightReady',{asset,confirmed}).then(accept).catch(e=>report(e.message)),
  plan:(index,x,z,order)=>call('fightPlan',{index,x,z,order}).then(accept).catch(e=>report(e.message)),
  players:[],start:()=>call('fightStart',{round:last.round}).then(accept).catch(e=>report(e.message)),
  mute(i){if(mute.has(i))mute.delete(i);else mute.add(i)
   const audio=peers.get('voice'+i)?.audio;if(audio)audio.muted=mute.has(i);notify()},
  async mic(){
   try{
    if(!stream){
     const media=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false})
     if(closed||stream){media.getTracks().forEach(t=>t.stop());return}
     stream=media
     await Promise.all([...peers.values()].filter(p=>p.kind==='voice'&&p.sender).map(p=>p.sender.replaceTrack(stream.getAudioTracks()[0])))
    }else{
     const track=stream.getAudioTracks()[0];track.enabled=!track.enabled
    }
    for(const p of peers.values())if(p.audio)p.audio.play().catch(()=>{})
    notify()
   }catch{report('Microphone unavailable. Check site permissions.')}
  },
  send(to,payload){
   if(seat){
    const now=performance.now()
    history=history.filter(x=>now-x.time<950)
    for(const key of strikes(payload.attacks))history.push({key,id:++tapId,time:now})
    history=history.slice(-5)
    payload={...payload,taps:history.map(({key,id})=>({key,id}))}
   }
   const ch=channels.get(to)
   if(ch?.readyState==='open'){
    if(ch.bufferedAmount<60000)ch.send(JSON.stringify({...payload,round:net.round}))
   }else outgoing={...payload,round:net.round,seq:++sequence}
  },
  close(){
   if(closed)return
   closed=true;clearTimeout(timer);clearTimeout(relayTimer)
   stream?.getTracks().forEach(t=>t.stop())
   for(const p of peers.values())drop(p)
   return call('fightLeave').catch(()=>{})
  }
 }
 function channel(ch,to){
  ch.onopen=()=>{channels.set(to,ch);notify()}
  ch.onclose=()=>{if(channels.get(to)===ch)channels.delete(to);notify()}
  ch.onmessage=e=>{
   if(typeof e.data!=='string'||e.data.length>32000)return
   try{
    receive(to,JSON.parse(e.data))
   }catch{}
  }
 }
 function receive(to,m){
    if(m.round!==net.round)return
    if(seat===0){
     const old=net.inputs[to]
     let lastTap=old?.lastTap||0
     const attacks=old?.attacks||[]
     if(Array.isArray(m.taps)){
      for(const t of m.taps.slice(-5)){
       if(!Number.isSafeInteger(t?.id)||t.id<=lastTap)continue
       lastTap=t.id;attacks.push(...strikes([t.key]))
      }
     }else attacks.push(...strikes([m.attack]))
     net.inputs[to]={x:Number.isFinite(m.x)?Math.max(-1,Math.min(1,m.x)):0,z:Number.isFinite(m.z)?Math.max(-1,Math.min(1,m.z)):0,
      block:!!m.block,attacks:attacks.slice(0,5),lastTap,
      order:['Auto','Guard','Focus','Follow'].includes(m.order)?m.order:undefined,stamp:performance.now()}
    }else if(m.state?.people?.length===n*2)net.latest=m.state
 }
 function drop(p){
  peers.delete(p.kind+p.to)
  if(p.audio){p.audio.pause();p.audio.srcObject=null}
  p.pc.close()
 }
 async function signal(p){
  const {pc,kind,to,peer}=p
  await pc.setLocalDescription()
  if(pc.iceGatheringState!=='complete')await new Promise<void>(resolve=>{
   const done=()=>{pc.onicegatheringstatechange=null;resolve()}
   pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')done()}
   setTimeout(done,2400)
  })
  if(!closed&&peers.get(kind+to)===p)await call('fightSignal',{kind,to,peer,description:pc.localDescription})
 }
 function make(to,kind){
  if(!window.RTCPeerConnection)return
  const pc=new RTCPeerConnection({iceServers:ice})
  const p:any={pc,kind,to,peer:last.slots[to].session}
  peers.set(kind+to,p)
  pc.onconnectionstatechange=()=>{
   if(kind==='voice'&&pc.connectionState==='failed')report('Connection failed. Try another network or configure TURN.')
   notify()
  }
  if(kind==='voice'){
   if(seat<to)p.sender=pc.addTransceiver('audio',{direction:'sendrecv'}).sender
   if(stream&&p.sender)p.sender.replaceTrack(stream.getAudioTracks()[0])
   pc.ontrack=e=>{
    if(e.track.kind!=='audio')return
    const audio=p.audio=new Audio()
    audio.srcObject=new MediaStream([e.track]);audio.muted=mute.has(to)
    audio.play().catch(()=>report('Tap Enable audio to hear teammates.'))
   }
  }else if(!seat)channel(pc.createDataChannel('fight'),to)
  else pc.ondatachannel=e=>channel(e.channel,to)
  if(seat<to)signal(p).catch(e=>report(e.message))
  return p
 }
 net.listen=()=>{for(const p of peers.values())p.audio?.play().catch(()=>{})}
 function accept(data){
  if(closed||data.rev<last.rev)return
  if(data.round!==last.round){history=[];net.latest=null;net.inputs={};net.round=data.round;outgoing=null;received={}}
  last=data;net.slots=data.slots;net.setup=data.setup;net.captain=data.captain
  net.players=data.slots.flatMap((p,i)=>p&&i!==seat&&(!seat||!i)?[i]:[])
  for(const p of peers.values())if(p.peer!==last.slots[p.to]?.session)drop(p)
  data.slots.forEach((user,i)=>{
   if(!user||i===seat)return
   if((!seat||!i)&&!peers.has('play'+i))make(i,'play')
   if(Math.floor(i/n)===Math.floor(seat/n)&&!peers.has('voice'+i))make(i,'voice')
  })
  for(const m of data.mail){
   if(seen.has(m.id))continue
   const p=peers.get(m.kind+m.from)
   if(!p)continue
   seen.add(m.id)
   p.pc.setRemoteDescription(m.description).then(async()=>{if(m.description.type!=='offer')return;if(p.kind==='voice'){const tr=p.pc.getTransceivers()[0];tr.direction="sendrecv";p.sender=tr.sender;if(stream)await tr.sender.replaceTrack(stream.getAudioTracks()[0])}await signal(p)}).catch(e=>report(e.message))
  }
  notify()
 }
 async function poll(){
  if(closed)return
  try{accept(await call('fightPoll',{seen:[...seen].slice(-40)}))}
  catch(e){report(e.message);if(/expired|replaced/.test(e.message)){net.close();return}}
  if(!closed)timer=setTimeout(poll,last.round?1500:800)
 }
 accept(initial);relay();timer=setTimeout(poll,500)
 return net
}
