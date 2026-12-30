import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export function benchDetails(put,town,x,z){
 const iron=0x37453f,bolt=0xb49b73
 const plank=(c,y,d,h,w)=>put(town,'timber',c,x,y,z+d,3,h,w)
 const frame=(...args)=>put(town,'fair:box',iron,...args)
 for(let j=0;j<5;j++)plank([0xa9693c,0xb77843,0x915731,0xaf7042,0x975739][j],.586,j*.17-.34,.1,.157)
 for(let j=0;j<3;j++)plank([0x95532c,0xaf6937,0xb77744][j],.78+j*.21,-.35,.186,.1)
 for(const side of [-1,1]){
  const a=x+side*1.19
  frame(a,.49,z,.105,.1,.86)
  frame(a,.89,z-.421,.082,.84,.055)
  frame(a,.9,z+.035,.085,.065,.72)
  frame(a,.75,z+.34,.064,.32,.064)
  for(const end of [-1,1]){
   frame(a,.25,z+end*.31,.095,.46,.095)
   frame(a,.09,z+end*.31,.15,.07,.22)
  }
  for(let j=0;j<3;j++)put(town,'round',bolt,a,.78+j*.21,z-.295,.055,.055,.027)
 }
 frame(x,.29,z-.31,2.41,.066,.065)
}

export function fountain(town,textured){
 const stone=[],water=[],tau=Math.PI*2
 function add(list,g,tint){
  const p=g.attributes.position,c=new T.Color(tint)
  const colors=new T.BufferAttribute(new Float32Array(p.count*3),3)
  for(let i=0;i<p.count;i++)colors.setXYZ(i,c.r,c.g,c.b)
  g.setAttribute('color',colors)
  list.push(g)
 }
 function turn(profile,color,count=1){
  for(let i=0;i<count;i++){
   const gap=count===1?0:.004
   const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),Math.ceil(96/count),i*tau/count,tau/count-gap)
   const uv=g.attributes.uv
   for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)*(count===1?8:1))
   add(stone,g,Array.isArray(color)?color[i%color.length]:color)
  }
 }
 turn([[3,.07],[3,.18],[2.91,.25],[2.91,.68],[2.69,.7],[2.69,.41]],0x88725f)
 turn([[2.92,.22],[2.93,.6]], [0xb88b68,0xc09a78,0xb28769,0xcfaa84],28)
 turn([[2.91,.58],[3,.62],[3,.72],[2.96,.76],[2.7,.76],[2.67,.71],[2.67,.6]], [0xe1c7a5,0xd0ad8d,0xe0bc93],24)
 turn([[.73,.56],[.73,.76],[.55,.82],[.55,.95],[.34,1.08],[.27,1.55],[.41,1.68],[.42,1.78],[.9,1.95],[1.25,2.06],[1.25,2.22],[1.15,2.22],[1.15,2.1]],0xc9ac85)
 turn([[1.25,2.08],[1.275,2.12],[1.275,2.19],[1.25,2.21]],0x517d79)
 turn([[.3,2.12],[.3,2.35],[.17,2.42],[.28,2.59],[.23,2.73],[.09,2.81],[0,2.84]],0xbb8b52)
 for(const [r,y] of [[2.7,.65],[1.17,2.17]])add(water,new T.CircleGeometry(r,64).rotateX(-Math.PI/2).translate(0,y,0),0x419d9d)
 for(let i=0;i<12;i++){
  const a=i*tau/12
  const point=(r,y)=>new T.Vector3(r*Math.sin(a),y,r*Math.cos(a))
  const arc=new T.QuadraticBezierCurve3(point(1.24,2.15),point(1.68,2.22),point(1.96,.64))
  add(water,new T.TubeGeometry(arc,14,.027,6,false),0xc0eeee)
  add(water,new T.TorusGeometry(.145,.013,5,20).rotateX(-Math.PI/2).translate(...point(1.96,.655).toArray()),0xbbe6de)
 }
 function surface(list,wet){
  let map=null
  if(textured){
   const n=128,data=new Uint8Array(n*n*4)
   let seed=713
   for(let i=0;i<n*n;i++){
    const x=i%n*tau/n,y=Math.floor(i/n)*tau/n
    const grain=(seed=seed*16807%2147483647)/2147483647
    const wave=Math.sin(9*x+3*Math.cos(4*y))+Math.cos(12*y+2*Math.sin(6*x))
    const value=wet?201+26*wave:188+51*grain+11*Math.sin(3*x+Math.cos(y*6))+6*wave
    data.set([Math.min(255,value),Math.min(255,value),Math.min(255,value),255],i*4)
   }
   map=new T.DataTexture(data,n,n)
   map.wrapS=map.wrapT=T.RepeatWrapping
   map.colorSpace=T.SRGBColorSpace
   map.generateMipmaps=true
   map.minFilter=T.LinearMipmapLinearFilter
   map.magFilter=T.LinearFilter
   map.needsUpdate=true
  }
  const mesh=new T.Mesh(mergeGeometries(list),new T.MeshStandardMaterial({vertexColors:true,map,roughness:wet ? .22 : .93}))
  mesh.name=wet?'Chowk water':'Chowk sandstone'
  mesh.receiveShadow=true
  mesh.castShadow=!wet
  town.add(mesh)
  list.forEach(g=>g.dispose())
  return map
 }
 surface(stone,false)
 const flow=surface(water,true)
 return t=>{if(flow)flow.offset.set((-t*.38)%1,(t*.046)%1)}
}
