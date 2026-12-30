import test from 'node:test'
import assert from 'node:assert/strict'
import {audioPath,playlists} from './reactionClips.js'
import {clips,cue} from './reactions.js'
import {statSync} from 'node:fs'
test('automatic reaction files are present, with no playback from identical snapshots',()=>{
 for(const file of Object.values(clips).flat())assert.ok(statSync('public'+audioPath(file)).size>100)
 for(const [game,before,after,event] of [
  ['kancha',{wallet:2},{wallet:3},'shot'],['kite',{lives:2},{lives:1},'cut'],
  ['gilli',{catches:0},{catches:1},'catch'],['fight',{hp:100},{hp:0},'out'],
  ['cycle',{rank:5},{rank:4,d:15},'pass'],['boat',{rank:4},{rank:3,d:30},'splash']
 ]){
  assert.equal(cue(game,null,after),undefined)
  assert.equal(cue(game,before,after),event)
  assert.equal(cue(game,after,after),undefined)
 }
})

import {readdirSync} from 'node:fs'
import {shufflePicker,excerpt} from './reactions.js'
test('all 65 MP3s are reachable, including explicit reactions in each game',()=>{
 const files=readdirSync('public/assets/reactions').filter(n=>n.endsWith('.mp3'))
 assert.equal(files.length,65)
 const paths=new Set([...Object.values(clips).flat(),...Object.values(playlists).flat()].map(audioPath))
 for(const file of files)assert.ok(paths.has('/assets/reactions/'+file))
 assert.equal([...paths].filter(p=>p.startsWith('/unprocessed/')).length,34)
 assert.deepEqual(playlists.walk.map(audioPath),['/hush-walk.wav'])
 assert.ok(!paths.has('/unprocessed/in-this-town-hush-hush-song.mp3'))
 for(const p of paths)assert.ok(statSync('public'+p).size>100)
 for(const event of ['miss','cut','overtaken','hit','out'])
  assert.ok(clips[event].includes('non-stop-gali-in-hindi-south-indian'))
 for(const game of ['cycle','boat'])
  assert.equal(cue(game,{rank:1},{d:15,rank:2}),'overtaken')
})
test('shuffle covers each pool and avoids consecutive repeats',()=>{
 const pick=shufflePicker(()=>.3)
 let previous
 for(const [event,list] of Object.entries(clips)){
  for(let i=0;i<2;i++){
   const round=list.map(()=>{
    const name=pick(event)
    assert.notEqual(name,previous)
    previous=name
    return name
   })
   assert.deepEqual(new Set(round),new Set(list))
  }
 }
})
test('loud dialogue is attenuated, skips silence and ends within the playback limit',()=>{
 const samples=new Float32Array(6000).fill(1,1000)
 const clip=excerpt({sampleRate:1000,getChannelData:()=>samples})
 assert.equal(clip.start,.96)
 assert.equal(clip.duration,3.5)
 assert.ok(clip.level>0&&clip.level<.07)
})

test('walk and run use distinct, tightly looped PCM excerpts',async()=>{
 const {readFileSync}=await import('node:fs')
 for(const [key,seconds] of [['walk',1.41],['run',3.75]]){
  const path=audioPath(playlists[key][0])
  assert.equal(path,'/hush-'+key+'.wav')
  const file=readFileSync('public'+path)
  assert.equal(file.toString('ascii',8,12),'WAVE')
  assert.ok(Math.abs((file.length-44)/2/file.readUInt32LE(24)-seconds)<.02)
  assert.ok(Math.abs(file.readInt16LE(44)-file.readInt16LE(file.length-2))<500)
 }
})
