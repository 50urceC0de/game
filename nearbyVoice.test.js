import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {packet,routeVoice,localWorld} from './api/world.js'
import {nearbyVoice} from './nearbyVoice.js'
import {nearby} from './proximity.js'

const person=x=>({token:randomUUID(),name:'Guest',look:4,x,z:0,a:0,j:0,voice:{id:randomUUID()}})
const sdp='v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n'
test('only intended, opted-in, close and fresh sessions receive SDP',()=>{
 const a=person(0),b=person(5),c=person(2),world=localWorld()
 const {id}=world(packet(a))
 const message={to:id,target:a.voice.id,call:randomUUID(),type:'offer',sdp}
 b.voice.signals=[message,{...message,sdp:sdp+'m=video 9\r\n'}]
 assert.equal(packet(b).p.voice.signals.length,1)
 world(packet(b))
 function read(player,time,extra={}){
  const request=packet(player),result=world(request)
  routeVoice(Object.assign(result,extra),request.p,time)
  return result.peers.find(p=>p.x===5).voice
 }
 assert.deepEqual(read(a).signal,message)
 assert.equal(read(c).signal,undefined)
 assert.equal(read({...a,voice:undefined}),undefined)
 assert.equal(read({...a,x:-1}),undefined)
 assert.equal(read(a,Date.now()+3000),undefined)
 assert.equal(read(a,undefined,{fair:{seats:[{id}]}}),undefined)
 assert.equal(read(a,undefined,{arena:{seat:0}}),undefined)
 assert.equal(nearby({x:26,z:-27},{x:26,z:-22}),false)
})
test('two clients exchange an offer and answer, drop on movement and stop tracks on match entry',async t=>{
 const tracks=[],pcs=[]
 function stub(key,value){
  const old=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{value,configurable:true})
  t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
 }
 stub('document',{hidden:false})
 stub('navigator',{mediaDevices:{getUserMedia:async()=>{
  const track={stop(){this.stopped=true}}
  tracks.push(track)
  return {getTracks:()=>[track],getAudioTracks:()=>[track]}
 }}})
 stub('Audio',class{pause(){}})
 stub('RTCPeerConnection',class{
  constructor(){this.iceGatheringState='gathering';this.added=[];pcs.push(this)}
  async addIceCandidate(c){this.added.push(c)}
  addTrack(track){this.track=track}
  createOffer(){return {type:'offer',sdp}}
  createAnswer(){return {type:'answer',sdp}}
  setLocalDescription(d){this.localDescription=d}
  setRemoteDescription(d){this.remote=d}
  close(){this.closed=true}
 })
 const world=localWorld(),players=[person(0),person(2)],clients=players.map(()=>nearbyVoice(()=>{}))
 t.after(()=>clients.forEach(c=>c.stop()))
 assert.equal(clients[0].packet(),undefined)
 for(const c of clients)await c.toggle()
 async function poll(i){
  const c=clients[i],req=packet({...players[i],voice:c.packet()}),data=world(req)
  routeVoice(data,req.p)
  c.sync({...data,ice:[]},players[i],req.p.voice.id)
  await new Promise(resolve=>setImmediate(resolve))
 }
 for(let i=0;i<12;i++)await poll(i%2)
 assert.equal(pcs.length,2)
 assert.deepEqual(pcs.map(pc=>pc.remote.type).sort(),['answer','offer'])
 // STUN may still be gathering after the initial descriptions arrive.
 const candidate='candidate:1 1 udp 2122260223 192.0.2.1 45678 typ host'
 for(const pc of pcs){
  pc.localDescription={...pc.localDescription,sdp:sdp+'a='+candidate+'\r\n'}
  pc.onicecandidate()
 }
 for(let i=0;i<8;i++)await poll(i%2)
 for(const pc of pcs)assert.deepEqual(pc.added,[{candidate,sdpMLineIndex:0}])
 players[0].x=10
 clients[0].move(players[0])
 assert.ok(pcs.find(pc=>pc.track===tracks[0]).closed)
 await poll(0);await poll(1)
 assert.ok(pcs.every(pc=>pc.closed))
 clients[0].sync({arena:{seat:0}})
 assert.ok(tracks[0].stopped)
 clients[1].stop()
 assert.ok(tracks[1].stopped)
})
