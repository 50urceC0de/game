import test from 'node:test'
import assert from 'node:assert/strict'
import {clips,cue} from './reactions.js'
import {statSync} from 'node:fs'
test('automatic reaction files are present, with no playback from identical snapshots',()=>{
 for(const file of Object.values(clips).flat())assert.ok(statSync('public/assets/reactions/'+file+'.mp3').size>100)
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
