import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {chowkTyre} from './chowkTyre.js'
import {buildTown,canStep} from './mohalla.js'
test('Chowk approach, pick, roll, steer, drop and pick again',()=>{
 const scene=new T.Scene(),player=new T.Group(),arm=new T.Group()
 player.add(arm)
 const {walls}=buildTown()
 const tyre=chowkTyre(scene,player,(x,z)=>canStep(walls,x,z,.08))
 assert(canStep(walls,tyre.position.x,tyre.position.z,.08))
 player.position.set(0,.08,9)
 tyre.toggle()
 assert.equal(tyre.status(),null)
 player.position.set(1,.08,7)
 assert.equal(tyre.status(),'Pick')
 tyre.toggle()
 assert.equal(tyre.status(),'Drop')
 tyre.draw(.4)
 assert(arm.rotation.x>0)
 assert(scene.children[0].children[0].rotation.x<0)
 assert(tyre.position.z<7)
 assert(tyre.turn(-Math.PI/2,.05)>-Math.PI)
 assert(tyre.turn(Math.PI/2,.05)<-Math.PI)
 player.rotation.y=Math.PI/2
 tyre.draw(.1)
 assert(tyre.position.x<1)
 tyre.drop()
 const resting=tyre.position.clone()
 player.position.x=5
 tyre.draw(1)
 assert(tyre.position.equals(resting))
 player.position.copy(resting);player.position.y=.08
 tyre.toggle()
 assert(tyre.held)
})
