import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {packet,localWorld} from './api/world.js'
const user=(i)=>({token:randomUUID(),name:'Guest '+i,look:4+i%10,x:0,z:0,a:0,j:0})
test('5 players, group isolation, capacity reuse and reconnect',()=>{
 const sync=localWorld(),p=Array.from({length:5},(_,i)=>packet(user(i)))
 const result=p.map(x=>sync(x,0))
 assert.equal(result[3].count,4)
 assert.equal(result[4].world,2)
 assert.deepEqual(result[4].peers,[])
 assert.equal(sync(p[0],1000).id,result[0].id)
 sync({...p[1],leaving:true},2000)
 assert.equal(sync(packet(user(5)),2001).world,1)
 assert.equal(sync(p[0],22000).count,1)
})
test('peer movement, jump, identity privacy and visibility',()=>{
 const sync=localWorld(),a=user(0),b=user(1)
 sync(packet(a));sync(packet({...b,j:1.2,x:8}))
 const [other]=sync(packet(a)).peers
 assert.equal(other.j,1.2);assert.equal(other.x,8)
 assert.equal(other.token,undefined);assert.equal(other.k,undefined)
 sync(packet({...b,x:48}))
 assert.equal(sync(packet(a)).peers.length,0)
 assert.equal(sync(packet(a)).count,2)
})
test('invalid inputs rejected',()=>{
 for(const invalid of [{x:60},{j:Infinity},{look:14},{look:0},{look:3},{token:''},{name:' '}])
  assert.throws(()=>packet({...user(0),...invalid}))
})
import {heading} from './worldNet.js'
test('movement after repeated camera rotations remains a valid world packet',()=>{
 for(let angle=-90;angle<=90;angle+=.5){
  const a=heading(angle)
  assert.ok(Math.abs(Math.sin(angle)-Math.sin(a))<1e-10)
  packet({...user(1),a})
 }
})
test('retries keep session, opponent snapshot and queued input until acknowledged',async()=>{
 const {connectWorld}=await import('./worldNet.js')
 const saved=new Map(['window','document','fetch'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]))
 const bus=new EventTarget(),sent=[],states=[]
 let net
 try{
  globalThis.window=globalThis.document=bus
  globalThis.fetch=async(url,{body})=>{
   sent.push(JSON.parse(body))
   if(sent.length===2||sent.length===3)throw Error('offline')
   return {ok:true,json:async()=>({peers:[{id:'opponent'}],arena:{seat:3}})}
  }
  const flush=()=>new Promise(resolve=>setImmediate(resolve))
  net=connectWorld({name:'Guest',look:4},s=>states.push(s))
  await flush()
  net.move(1,2,90,0)
  net.act({op:'join',game:'kite'})
  await flush()
  bus.dispatchEvent(new Event('online'));await flush()
  assert.equal(states.at(-1).retry,true)
  assert.equal(states.at(-1).arena.seat,3)
  assert.equal(states.at(-1).peers.length,1)
  bus.dispatchEvent(new Event('online'));await flush()
  assert.ok(!states.at(-1).retry)
  assert.equal(new Set(sent.map(p=>p.token)).size,1)
  assert.ok(sent.slice(1).every(p=>p.command.seq===1&&Math.abs(p.a)<3.15))
 }finally{
  net?.close()
  for(const [k,d] of saved)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]
 }
})

test('fight batches retain ordered taps and latest stick while request is busy',async()=>{
 const {connectWorld}=await import('./worldNet.js')
 const saved=new Map(['window','document','fetch'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]))
 const bus=new EventTarget(),sent=[]
 let net
 try{
  globalThis.window=globalThis.document=bus
  globalThis.fetch=async(url,{body})=>{
   sent.push(JSON.parse(body).command)
   return {ok:true,json:async()=>({peers:[],arena:{seat:0}})}
  }
  net=connectWorld({name:'Player',look:4},()=>{})
  for(const op of ['punch','kick','block'])net.act({game:'fight',round:5,op,attacks:op==='block'?[]:[op],block:op==='block',x:op==='block'?1:0})
  await new Promise(resolve=>setImmediate(resolve))
  bus.dispatchEvent(new Event('online'))
  assert.deepEqual(sent[1].attacks,['punch','kick'])
  assert.equal(sent[1].block,true)
  assert.equal(sent[1].x,1)
 }finally{
  net?.close()
  for(const [k,d] of saved)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]
 }
})
