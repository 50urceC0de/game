import test from 'node:test'
import assert from 'node:assert/strict'
import {movement,runHold} from './worldMovement.js'

test('sprint only while held, preserving joystick walk on release',()=>{
 const motion=movement(),run=runHold(()=>{})
 run.press(2)
 assert.equal(motion(0,0,0,run.active).speed,7.6)
 const sprint=motion(.5,0,0,run.active)
 run.release(3)
 assert.ok(run.active)
 run.release(2)
 const walk=motion(.5,0,0,run.active)
 assert.equal(walk.angle,sprint.angle)
 assert.equal(walk.speed,2.15)
 assert.equal(motion(0,0,0,run.active).speed,0)
 run.press(4);run.reset();assert.ok(!run.active)
})
test('walking and running jumps retain motion, allow steering and stop on landing',()=>{
 for(const run of [false,true]){
  const motion=movement()
  const launch=motion(1,0,.4,run,false,false,true)
  assert.equal(launch.speed,run?7.6:4.3)
  assert.deepEqual(motion(0,0,1,run,false,true,false),launch)
  const steer=motion(0,-1,1,false,false,true,false)
  assert.equal(steer.speed,4.3)
  assert.notEqual(steer.angle,launch.angle)
  assert.equal(motion(0,0,1,false,false,false,false).speed,0)
 }
})
test('stationary jumps stay in place and blocked movement clears momentum',()=>{
 const motion=movement()
 assert.equal(motion(0,0,0,false,false,false,true).speed,0)
 motion(1,0,0,true,false,false,true)
 assert.equal(motion(0,0,0,true,false,true,false,true).speed,0)
 assert.equal(motion(0,0,0,false,false,true,false).speed,0)
})
