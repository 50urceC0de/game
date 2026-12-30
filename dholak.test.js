import test from 'node:test'
import assert from 'node:assert/strict'
import {ambience} from './melaAudio.js'
test('rope performer uses recorded bass and treble, respects mute and distance',async()=>{
 const played=[]
 global.localStorage={}
 global.document={addEventListener(){},removeEventListener(){}}
 global.fetch=async url=>({ok:true,arrayBuffer:async()=>url})
 global.window={AudioContext:class{
  state='running'
  currentTime=0
  async decodeAudioData(url){return url}
  createGain(){return {gain:{setTargetAtTime(){}},connect(){},disconnect(){}}}
  createBufferSource(){return {connect(g){this.g=g},start(){played.push([this.buffer,this.g.gain.value])},stop(){this.onended()},disconnect(){}}}
  close(){}
 }}
 const audio=ambience()
 audio.dholak(true,1)
 await new Promise(resolve=>setImmediate(resolve))
 audio.dholak(true,1)
 audio.dholak(false,.5)
 audio.toggle()
 audio.dholak(true,1)
 assert.deepEqual(played,[['/assets/dholak-bass.mp3',.65],['/assets/dholak-treble.mp3',.325]])
 audio.close()
})
