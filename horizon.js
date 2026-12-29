import * as T from 'three'

// Two closed ridgelines share one draw call. Keep terrain outside the boundary houses.
export function mountains(){
 const xyz=[],rgb=[],faces=[],n=256
 for(let layer=0;layer<2;layer++){
  const base=xyz.length/3
  for(let i=0;i<n;i++){
   const a=i*2*Math.PI/n,b=a+layer*2.3
   const peak=21+layer*14+7*Math.sin(7*b)+4*Math.sin(13*b)+2*Math.sin(31*b)+Math.sin(79*b)
   for(let j=0;j<=8;j++){
    const f=j/8,grain=Math.sin(i*164.7+j*34.8)
    const r=86+layer*27+f*16+grain*1.4+3*Math.sin(17*b+j*.4)
    const y=-2+f*peak+grain*1.2
    xyz.push(Math.cos(a)*r,y,Math.sin(a)*r)
    const c=new T.Color(layer?0x647697:0x26564a).lerp(new T.Color(layer?0xcba99a:0x95935b),f)
    c.lerp(new T.Color(0xffedd7),T.MathUtils.smoothstep(y+grain*3,32,43))
    rgb.push(...c.multiplyScalar(1+.16*grain).toArray())
    if(j<8){
     const p=base+i*9+j,q=base+((i+1)%n)*9+j
     faces.push(p,q,p+1,p+1,q,q+1)
    }
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setIndex(faces);geo.computeVertexNormals()
 return new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}))
}

export function cloudNoise(){
 const bytes=new Uint8Array(128*128)
 let seed=126
 for(let i=0;i<bytes.length;i++)bytes[i]=(seed=seed*16807%2147483647)%256
 const map=new T.DataTexture(bytes,128,128,T.RedFormat)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.minFilter=map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}
