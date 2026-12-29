import * as T from 'three'

// Sample a wind-blown curve into a persistent vertex buffer. Both ends stay pinned.
export function shapeThread(out,a,b,t,slack,phase=0,scale=1,tension=0){
 const n=out.length/3-1
 const length=Math.min(1,a.distanceTo(b)/12)
 const bow=length*scale*(.34+2.4*slack)*(1-tension)
 for(let i=0;i<=n;i++){
  const u=i/n,f=4*u*(1-u),wave=t*4.6-u*10+phase
  const drift=f*length*scale*(.16+.46*slack)*(1-tension)
  out[i*3]=a.x+(b.x-a.x)*u+drift*(Math.sin(wave)+.36*Math.sin(wave*1.9))
  out[i*3+1]=a.y+(b.y-a.y)*u-f*bow+drift*.62*Math.cos(wave)
  out[i*3+2]=a.z+(b.z-a.z)*u
 }
}
export function thread(scene,color){
 const geo=new T.BufferGeometry(),attr=new T.BufferAttribute(new Float32Array(33*3),3)
 attr.setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',attr)
 const l=new T.Line(geo,new T.LineBasicMaterial({color}))
 scene.add(l);l.frustumCulled=false;l.visible=false
 return (a=null,b=null,time=0,slack=0,phase=0,scale=1,tension=0)=>{
  l.visible=!!a&&!!b
  if(!l.visible)return
  shapeThread(attr.array,a,b,time,slack,phase,scale,tension)
  attr.needsUpdate=true
 }
}

// Use real elapsed time even when the last cut stops the simulation clock.
export function cutMotion(scene){
 const lower=thread(scene,0xfff4c7),upper=thread(scene,0xffe8b4)
 const loose=new T.Vector3(),tail=new T.Vector3()
 let key='',start=0
 return (cut,t,tick)=>{
  if(!cut){key='';lower();upper();return null}
  const id=cut.index+':'+cut.at
  if(id!==key){key=id;start=t-Math.max(0,tick-cut.at)/40}
  const age=t-start
  if(age>2.35){lower();upper();return null}
  return {age,draw(a,cross,b,scale=1){
   loose.copy(cross).lerp(a,Math.min(.96,age*.36))
   loose.x+=scale*Math.sin(age*4)*age
   loose.y-=scale*4.9*age*age
   tail.copy(cross).lerp(b,Math.min(.86,age*.48))
   tail.y-=scale*age*age*5
   tail.x-=scale*age*Math.sin(age*5)
   lower(a,loose,t,Math.min(1,age*1.9),2,scale)
   upper(tail,b,t,.65,4,scale)
  }}
 }
}
