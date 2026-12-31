import {inWorld,eastLimit} from './worldBounds.js'
import {floorAt,canStep,places} from './mohalla.js'
export const distance=([x,z],[a,b])=>Math.hypot(x-a,z-b)
export function clear(walls,[x,z],[a,b]){
 const n=Math.max(1,Math.ceil(Math.hypot(a-x,b-z)*5))
 let y=floorAt(x,z)
 let prevX=x,prevZ=z
 for(let i=1;i<=n;i++){
  const u=x+(a-x)*i/n,v=z+(b-z)*i/n
  if((Math.abs(prevX-34)<1.75)!==(Math.abs(u-34)<1.75)&&Math.min(prevZ,v)<-18&&Math.max(prevZ,v)>-26)return false
  prevX=u;prevZ=v
  if(!canStep(walls,u,v,y))return false
  y=floorAt(u,v)
 }
 return true
}
// Cache a reverse breadth-first tree per active destination. Only the start
// and the visible shortcuts change while the player walks.
export function navigatorFor(walls){
 const width=eastLimit+51
 const points=Array.from({length:width*101},(_,i)=>[i%width-50,Math.floor(i/width)-50])
 const key=(x,z)=>x+50+(z+50)*width
 const links=[],parent=new Int32Array(points.length)
 let previous=-1
 function build(id){
  const [,,, ,x,z]=places[id],goal=key(x,z)
  parent.fill(-1);parent[goal]=goal
  const queue=[goal]
  for(const i of queue){
   if(!links[i]){
    const [a,b]=points[i]
    links[i]=[]
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
     if(!inWorld(a+dx,b+dz))continue
     const j=key(a+dx,b+dz)
     if(clear(walls,points[i],points[j]))links[i].push(j)
    }
   }
   for(const j of links[i])if(parent[j]<0){parent[j]=i;queue.push(j)}
  }
  previous=id
 }
 return (start,id)=>{
  if(previous!==id)build(id)
  const [x,z]=start
  let i=-1,best=Infinity
  for(let a=Math.floor(x)-1;a<=Math.ceil(x)+1;a++)for(let b=Math.floor(z)-1;b<=Math.ceil(z)+1;b++){
   const j=key(a,b)
   if(!inWorld(a,b)||parent[j]<0)continue
   const d=distance(start,points[j])
   if(d<best&&clear(walls,start,points[j])){i=j;best=d}
  }
  if(i<0)return []
  const path=[]
  while(true){
   path.push(points[i])
   if(parent[i]===i)break
   i=parent[i]
  }
  const route=[start]
  for(let k=0;k<path.length;){
   let j=k
   while(j+1<path.length&&clear(walls,route.at(-1),path[j+1]))j++
   if(distance(route.at(-1),path[j])>.00001)route.push(path[j])
   k=j+1
  }
  return route
 }
}
