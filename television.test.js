import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {television,stations} from './television.js'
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
 const ctx=new Proxy({},{get:()=>()=>{}})
 const tv=television(new T.Scene(),{getContext:()=>ctx})
 const pos=new T.Vector3(25,.08,8),cam=new T.PerspectiveCamera()
 tv.action(pos,'tune',2)
 assert.equal(tv.status(pos).channel,0)
 for(let i=0;i<stations.length;i++){
  pos.z=6;tv.action(pos,'tune',i)
  tv.draw(1000*i,pos,cam,false)
  assert.equal(tv.status(pos).channel,i)
 }
 tv.action(pos,'tune',5,new Blob(['test']))
 assert(tv.status(pos).loaded)
 tv.action(pos,'sit')
 tv.draw(12000,pos,cam,true)
 assert(tv.seated&&video.muted)
 assert.equal(pos.z,8.55)
 tv.action(pos,'tune',1)
 assert.equal(tv.status(pos).channel,5)
 tv.action(pos,'sit')
 assert(!tv.seated)
 pos.z=14;tv.draw(13000,pos,cam,false)
 assert(video.paused)
 tv.dispose()
 assert.equal(video.src,'')
})
