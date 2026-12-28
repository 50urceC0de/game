import test from 'node:test'
import assert from 'node:assert/strict'
import {localDelta} from './viewport.js'
test('landscape and desktop leave joystick and drag deltas unchanged',()=>{
 assert.deepEqual(localDelta(18,-42,false),[18,-42])
})
test('rotated phone maps screen gestures to game axes',()=>{
 for(const [x,y] of [[32,0],[-32,0],[0,32],[0,-32],[12,-8]])
  assert.deepEqual(localDelta(-y,x,true),[x,y])
})
