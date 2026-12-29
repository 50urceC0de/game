import test from 'node:test'
import assert from 'node:assert/strict'
import {slots,streetSounds,spatial} from './streetSounds.js'
import {mountains} from './horizon.js'
test('road sounds attenuate and follow camera rotation',()=>{
 assert.equal(spatial(16,0,1,0,16).level,0)
 assert.ok(spatial(2,0,1,0,16).level>spatial(8,0,1,0,16).level)
 assert.equal(spatial(5,0,-1,0,16).pan,-1)
 assert.equal(spatial(0,0,1,0,16).pan,0)
})
test('street recordings share a track, loop only engines and stop on exit',async t=>{
 const played=[],track={}
 t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}))
 const param={setTargetAtTime(){}}
 const node=()=>({connect(){},disconnect(){},gain:{...param},pan:{...param}})
 const ctx={currentTime:0,decodeAudioData:async()=>track,createGain:node,createStereoPanner:node,
  createBufferSource:()=>({...node(),playbackRate:param,start(...args){this.args=args;played.push(this)},stop(){this.stopped=true}})}
 const street=streetSounds(ctx)
 await new Promise(resolve=>setImmediate(resolve))
 const point={x:0,z:0},right={x:1,z:0}
 const items=Object.keys(slots).map((kind,id)=>({id,kind,x:1,z:1,moving:true}))
 street.frame(items,point,right)
 street.frame(items,point,right)
 assert.equal(played.length,5)
 assert.ok(played.every(v=>v.buffer===track))
 assert.deepEqual(played.map(v=>v.loop),[true,true,false,false,false])
 for(const v of played.slice(0,2))assert.ok(Math.abs(v.loopEnd-v.loopStart-2)<1e-9)
 const bark=played.at(-1)
 bark.onended();ctx.currentTime=12
 street.frame(items,point,right)
 assert.notEqual(played.at(-1).args[1],bark.args[1])
 street.clear()
 assert.ok(played.at(-1).stopped)
})
test('mountain vertices stay beyond town and both ridges use one mesh',()=>{
 const g=mountains().geometry,p=g.attributes.position
 assert.equal(g.index.count,2*256*8*6)
 for(let i=0;i<p.count;i++)assert.ok(Math.hypot(p.getX(i),p.getZ(i))>81)
})
