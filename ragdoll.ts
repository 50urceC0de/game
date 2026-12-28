import * as T from 'three'
// Local-space Verlet joints. The chest, shoulders and pelvis form a rigid cage.
export function ragdoll(root,body,chest,head,limbs){
 root.updateMatrixWorld(true)
 const nodes=[],links=[],bones=[]
 function node(o,y,r){
  const point=root.worldToLocal(o.localToWorld(new T.Vector3(0,y,0)))
  nodes.push({point,prev:point.clone().add(new T.Vector3(0,-.015,.015+.025*point.y)),r})
  return nodes.length-1
 }
 function link(i,j){
  links.push([i,j,nodes[i].point.distanceTo(nodes[j].point)])
 }
 const pelvis=node(body,0,.13),neck=node(head,0,.155),cage=[pelvis,neck]
 for(const {arm,fore,thigh,shin} of limbs){
  for(const [base,middle,length] of [[arm,fore,-.3],[thigh,shin,-.42]]){
   const a=node(base,0,.1),b=node(middle,0,.082),c=node(middle,length,.09)
   cage.push(a);link(a,b);link(b,c)
   bones.push([base,a,b],[middle,b,c])
   links.push([a,c,nodes[a].point.distanceTo(nodes[b].point)+Math.abs(length)-.065])
  }
 }
 for(const i of cage)for(const j of cage)if(j>i)link(i,j)
 const vec=new T.Vector3(),down=new T.Vector3(0,-1,0)
 let elapsed=0
 return dt=>{
  if(elapsed>2.7)return
  elapsed+=dt
  const n=Math.max(1,Math.round(dt*60))
  for(let k=0;k<n;k++){
   for(const {point,prev} of nodes){
    vec.subVectors(point,prev).multiplyScalar(.99)
    prev.copy(point);point.add(vec);point.y-=9.81*(dt/n)**2
   }
   for(let h=0;h<8;h++){
    for(const [i,j,len] of links){
     const a=nodes[i].point,b=nodes[j].point
     vec.subVectors(a,b);vec.multiplyScalar(.5*(1-len/Math.max(.00001,vec.length())))
     a.sub(vec);b.add(vec)
    }
    for(const {point,prev,r} of nodes)if(point.y<r){
     point.y=r;prev.lerp(point,.55)
    }
   }
  }
  body.position.copy(nodes[pelvis].point)
  const y=vec.subVectors(nodes[neck].point,body.position).normalize().clone()
  const x=new T.Vector3().subVectors(nodes[cage[4]].point,nodes[cage[2]].point).normalize()
  const z=new T.Vector3().crossVectors(x,y).normalize()
  body.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x.crossVectors(y,z),y,z))
  chest.rotation.set(0,0,0);head.rotation.set(0,0,0)
  for(const [joint,a,b] of bones){
   const rel=new T.Quaternion()
   joint.parent.getWorldQuaternion(rel)
   vec.subVectors(nodes[b].point,nodes[a].point).normalize().applyQuaternion(root.quaternion).applyQuaternion(rel.invert())
   joint.quaternion.setFromUnitVectors(down,vec)
  }
 }
}
