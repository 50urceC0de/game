import test from 'node:test'
import assert from 'node:assert/strict'
import {samples,spatial} from './streetSounds.js'
import {mountains} from './horizon.js'
test('road sounds attenuate and follow camera rotation',()=>{
 assert.equal(spatial(16,0,1,0,16).level,0)
 assert.ok(spatial(2,0,1,0,16).level>spatial(8,0,1,0,16).level)
 assert.equal(spatial(5,0,-1,0,16).pan,-1)
 assert.equal(spatial(0,0,1,0,16).pan,0)
})
test('all street samples are audible and finite',()=>{
 for(const k of ['car','bike','cycle','cow','dog']){
  const data=samples(k)
  assert.ok(data.every(Number.isFinite)&&data.some(x=>Math.abs(x)>.1))
 }
})
test('mountain vertices stay beyond town and both ridges use one mesh',()=>{
 const g=mountains().geometry,p=g.attributes.position
 assert.equal(g.index.count,2*256*8*6)
 for(let i=0;i<p.count;i++)assert.ok(Math.hypot(p.getX(i),p.getZ(i))>81)
})
