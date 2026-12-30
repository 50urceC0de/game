import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {television,stations,seatPose,seatCamera} from './television.js'
import {tvZone} from './tvHouse.js'
import {buildTown,canStep,places} from './mohalla.js'
import {clear,navigatorFor} from './navigation.js'
test('map leads to open gate, rug and reachable tuning knobs',()=>{
 const {walls}=buildTown(),goal=places.findIndex(p=>p[0]==='TV wala ghar')
 assert.equal(goal,10)
 assert(navigatorFor(walls)([0,9],goal).length>1)
 assert(clear(walls,places[goal].slice(4),[25,6]))
 assert(!canStep(walls,22.89,8,.08))
 assert(!canStep(walls,27.44,9.85,.08))
 assert.equal(tvZone(25,13),null)
 assert.equal(tvZone(25,8.55),'sit')
 assert.equal(tvZone(25,6),'tune')
})
test('watch, stand, change stations at set only, local playback and cleanup',async t=>{
 const original=global.document
 t.after(()=>{global.document=original})
 const video={pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()},load(){},removeAttribute(){this.src=''}}
 global.document={createElement:()=>video,hidden:false}
 const ctx=new Proxy({},{get:(_,k)=>k==="createLinearGradient"?()=>({addColorStop(){}}):()=>{}})
 const tv=television(new T.Scene(),{getContext:()=>ctx})
 const pos=new T.Vector3(25,.08,8),cam=new T.PerspectiveCamera()
 tv.action(pos,'tune',2)
 assert.equal(tv.status(pos).channel,0)
 for(let i=0;i<stations.length;i++){
  pos.z=6;tv.action(pos,'tune',i)
  tv.draw(1000*i,pos,cam,false)
  assert.equal(tv.status(pos).channel,i)
 }
 const local=stations.length-1
 assert.equal(stations[local],'Choose your video')
 assert.deepEqual(stations.slice(4,local),['Doordarshan','Shaktimaan','Alif Laila','Junior G','Shaka Laka Boom Boom'])
 assert.equal(video.src,'')
 tv.action(pos,'tune',local,new Blob(['test']))
 assert.equal(video.paused,false)
 assert(!tv.status(pos).youtube)
 assert(tv.status(pos).loaded)
 pos.x=25.25;pos.z=9.6
 tv.action(pos,'sit')
 tv.draw(12000,pos,cam,true)
 assert(tv.seated&&video.muted)
 assert.equal(pos.z,9.6);assert.equal(pos.x,25.25)
 tv.action(pos,'tune',1)
 assert.equal(tv.status(pos).channel,local)
 tv.action(pos,'stand')
 assert(!tv.seated)
 tv.action(pos,'lie')
 assert(!tv.seated)
 pos.x=22.95;pos.z=9.93
 tv.action(pos,'bed')
 assert.equal(tv.seat,'bed')
 tv.action(pos,'lie')
 assert.equal(tv.seat,'lie')
 tv.action(pos,'stand')
 assert.equal(pos.x,22.95);assert.equal(pos.z,9.93)
 pos.z=14;tv.draw(13000,pos,cam,false)
 assert(video.paused)
 tv.dispose()
 assert.equal(video.src,'')
})
test('room view keeps the TV in frame from the floor and both charpai poses',()=>{
 const player=new T.Group()
 for(let i=0;i<6;i++)player.add(new T.Group())
 for(const [x,z,seat] of [[25,9.8,'floor'],[26,10,'floor'],[22.89,8.7,'bed'],[22.89,7.14,'lie']]){
  const camera=new T.PerspectiveCamera(59,1.8,.12,240)
  player.position.set(x,.08,z)
  seatPose(player,seat)
  seatCamera(camera,player.position,seat)
  camera.updateMatrixWorld()
  assert(camera.position.z<11.65&&camera.position.z>z)
  for(const point of [[24.17,.8,5.49],[25.57,1.84,5.49],[24.08,.9,7.46],[25.87,.9,7.32]]){
   const v=new T.Vector3(...point).project(camera)
   assert(Math.abs(v.x)<1&&Math.abs(v.y)<1&&Math.abs(v.z)<1)
  }
  assert.equal(player.rotation.x>1,seat==='lie')
 }
})

test('CRT taps follow physical screen and remote controls work on the charpai',async t=>{
 const {tappedTV}=await import('./television.js')
 const {localDelta}=await import('./viewport.js')
 const camera=new T.PerspectiveCamera(59,615/355,.12,240)
 const pos=new T.Vector3(22.89,.08,7.14)
 seatCamera(camera,pos,'lie')
 camera.updateMatrixWorld()
 const target=new T.Vector3(24.87,1.32,5.492).project(camera)
 const x=target.x*615/2,y=-target.y*355/2
 assert(tappedTV(camera,x,y,615,355))
 assert(tappedTV(camera,...localDelta(-y,x,true),615,355))
 assert(!tappedTV(camera,-290,-160,615,355))
 const original=global.document
 t.after(()=>{global.document=original})
 global.document={createElement:()=>({pause(){},removeAttribute(){},load(){}})}
 const tv=television(new T.Scene(),{getContext:()=>({})})
 tv.action(pos,'lie')
 tv.action(pos,'remote',6)
 assert.equal(tv.status(pos).channel,6)
 assert.equal(tv.status(pos).seat,'lie')
 const another=television(new T.Scene(),{getContext:()=>({})})
 another.restore(pos,tv.snapshot())
 assert.equal(another.status(pos).channel,6)
 assert.equal(another.status(pos).seat,'lie')
})
