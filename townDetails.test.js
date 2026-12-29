import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {buildTown} from './mohalla.js'
import {nameplates} from './residents.js'

test('bird animation stays in budget and dusty lanes preserve the walkable map',()=>{
 const {town,animate,walls}=buildTown()
 const birds=town.getObjectByName('Mohalla birds')
 const initial=birds.instanceMatrix.array.slice()
 for(const time of [1,10,1798654321.5]){
  animate(time)
  assert.ok(birds.count<=birds.instanceMatrix.count)
  assert.ok(birds.instanceMatrix.array.every(Number.isFinite))
 }
 assert.notDeepEqual(initial,birds.instanceMatrix.array)
 assert.ok(town.getObjectByName('Dusty lanes').geometry.attributes.uv.array.every(Number.isFinite))
 assert.deepEqual(buildTown(false).walls,walls)
})

test('names follow moving riders, fade at distance and disappear on exit',t=>{
 const original=globalThis.document
 t.after(()=>{globalThis.document=original})
 const context=new Proxy({},{get:()=>()=>{}})
 globalThis.document={createElement:()=>({getContext:()=>context})}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),anchor=new T.Group(),person=new T.Group()
 anchor.add(person);anchor.position.y=5
 const tags=nameplates(scene)
 const draw=()=>{tags.mark(person,'Rohit',person,2);tags.draw(camera)}
 draw()
 const label=scene.children[0]
 assert.equal(label.name,'Rohit')
 assert.equal(label.position.y,7)
 anchor.position.y=30
 draw()
 assert.equal(label.position.y,32)
 assert.ok(label.material.opacity>0&&label.material.opacity<1)
 anchor.position.y=40
 draw()
 assert.equal(label.visible,false)
 tags.draw(camera)
 assert.equal(scene.children.length,0)
})
