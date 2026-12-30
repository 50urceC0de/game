import * as T from 'three'
export const kiteColors=["#d92e4a","#1549a4","#00856c","#88389c","#ce5100","#15364d","#bf227e","#736222","#5131c9","#0084ae"]
export const V=(...a)=>new T.Vector3(...a)
export const group=(parent)=>{const g=new T.Group(); parent.add(g);return g}
export function mesh(parent,geo,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z);return m
}
export function stone(color){
 return new T.MeshStandardMaterial({color,roughness:.86})
}
export function limb(parent,material,a,b,r,end=r){
 const axis=b.clone().sub(a),mid=a.clone().lerp(b,.5)
 const obj=mesh(parent,new T.CylinderGeometry(end,r,axis.length(),12),material,mid.x,mid.y,mid.z)
 obj.quaternion.setFromUnitVectors(V(0,1,0),axis.normalize())
 return obj
}
export function patang(scene,color){
 const g=group(scene)
 const verts=[],cols=[]
 const paper=new T.Color(color),ivory=new T.Color(0xffeac5)
 for(let i=0;i<4;i++){
  const points=[[0,1.4],[1.24,.07],[0,-1.23],[-1.24,.07]]
  verts.push(0,0,.23,...points[i],0,...points[(i+1)%4],0)
  for(let j=0;j<3;j++)cols.push(...(i===2?ivory:paper).toArray())
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.computeVertexNormals()
 mesh(g,geo,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,emissive:color,emissiveIntensity:.21}))
 const bamboo=stone(0x633524)
 limb(g,bamboo,V(0,-1.24,.155),V(0,1.4,.155),.018)
 mesh(g,new T.TubeGeometry(new T.QuadraticBezierCurve3(V(-1.24,.07,0),V(0,1.1,.39),V(1.24,.07,0)),16,.018,5),bamboo)
 const tail=mesh(g,new T.ConeGeometry(.29,.54,3),stone(color),0,-1.43,0)
 tail.rotation.y=Math.PI;tail.name="tassel"
 return g
}

export function flutter(kite,t,i,angle){
 kite.getObjectByName('tassel').rotation.z=.32*Math.sin(t*11+i)
 kite.rotation.set(.2+.12*Math.sin(t*4+i),-.28*Math.sin(t*3+i),angle,'ZXY')
}
