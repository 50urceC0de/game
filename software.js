// Low-resolution, depth-tested fallback for browsers without a WebGL context.
import * as T from 'three'
export function software(canvas){
 const ctx=canvas.getContext('2d')
 let w,h,frame,pixels,depth,id
 const pv=new T.Matrix4(),model=new T.Matrix4(),clip=new T.Matrix4(),color=new T.Color(),point=new T.Vector3()
 function setSize(width,height){
  const scale=Math.min(1,640/Math.max(width,height))
  w=canvas.width=Math.max(1,Math.round(width*scale));h=canvas.height=Math.max(1,Math.round(height*scale))
  frame=ctx.createImageData(w,h);pixels=new Uint32Array(frame.data.buffer);depth=new Float32Array(w*h)
 }
 const textures=new WeakMap(),versions=new WeakMap()
 function texture(image){
  if(!textures.has(image)){
   const surface=document.createElement('canvas')
   surface.width=image.width;surface.height=image.height
   const brush=surface.getContext('2d')
   brush.drawImage(image,0,0)
   const data=brush.getImageData(0,0,image.width,image.height).data
   textures.set(image,{pixels:new Uint32Array(data.buffer),w:image.width,h:image.height})
  }
  return textures.get(image)
 }
 function triangle(a,b,c,rgb,tex=null){
  const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,ex=c[0]-x,ey=c[1]-y
  const det=dx*ey-dy*ex
  if(det>=-.01)return
  const l=Math.max(0,Math.ceil(Math.min(x,b[0],c[0]))),r=Math.min(w-1,Math.max(x,b[0],c[0]))
  const top=Math.max(0,Math.ceil(Math.min(y,b[1],c[1]))),bottom=Math.min(h-1,Math.max(y,b[1],c[1]))
  for(let j=top;j<=bottom;j++)for(let i=l;i<=r;i++){
   const u=((i-x)*ey-(j-y)*ex)/det,v=((j-y)*dx-(i-x)*dy)/det
   if(u<0||v<0||u+v>1)continue
   const d=z+u*(b[2]-z)+v*(c[2]-z),k=j*w+i
   if(d>depth[k]){
    depth[k]=d
    if(tex){
     const s=(a[4]*(1-u-v)+b[4]*u+c[4]*v)/d
     const t=(a[5]*(1-u-v)+b[5]*u+c[5]*v)/d
     pixels[k]=tex.pixels[Math.min(tex.w-1,Math.max(0,Math.floor(s*tex.w)))+tex.w*Math.min(tex.h-1,Math.max(0,Math.floor(t*tex.h)))]
    }else pixels[k]=rgb
   }
  }
 }
 function render(scene,camera){
  scene.updateMatrixWorld();camera.updateMatrixWorld()
  pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  depth.fill(0)
  const dusk=scene.userData.dusk||0
  const horizon=new T.Color(0xffe2b4),zenith=new T.Color(0x5fa9e3)
  {
   const sky=new T.Color(),sunset=new T.Color(0xff985d),night=new T.Color(0x382859)
   const e=camera.matrixWorld.elements
   for(let y=0;y<h;y++){
    const elevation=(1-2*y/h)*e[5]/camera.projectionMatrix.elements[5]-e[9]
    const hex=sky.copy(sunset).lerp(night,T.MathUtils.smoothstep(elevation,0,.46)).lerp(color.copy(horizon).lerp(zenith,T.MathUtils.smoothstep(elevation,0,.6)),1-dusk).getHex()
    pixels.fill(0xff000000|((hex&255)<<16)|(hex&65280)|(hex>>16),y*w,(y+1)*w)
   }
  }
  const labels=[]
  scene.traverseVisible(m=>{
   if(m.isSprite){labels.push(m);return}
   if(!m.isMesh)return
   const geo=m.geometry,p=geo.attributes.position,idx=geo.index.array
   const vertices=Array.from({length:p.count},()=>[0,0,0])
   for(let i=0;i<(m.isInstancedMesh?m.count:1);i++){
    if(m.isInstancedMesh){m.getMatrixAt(i,model);model.premultiply(m.matrixWorld);if(m.instanceColor)m.getColorAt(i,color);else color.copy(m.material.color)}
    else{model.copy(m.matrixWorld);color.copy(m.material.color)}
    clip.multiplyMatrices(pv,model)
    const a=clip.elements
    const radius=Math.abs(a[3])+Math.abs(a[7])+Math.abs(a[11])
    if(a[15]+radius<.12||a[15]-radius>65)continue
    if(Math.abs(a[12])>a[15]+radius+Math.abs(a[0])+Math.abs(a[4])+Math.abs(a[8])||
       Math.abs(a[13])>a[15]+radius+Math.abs(a[1])+Math.abs(a[5])+Math.abs(a[9]))continue
    const lit=m.material.isMeshBasicMaterial
    if(dusk&&!lit){
     const [x,z]=[model.elements[12],model.elements[14]]
     const warmth=Math.max(0,1-Math.hypot(Math.abs(x)-7,z+26)/8)
     color.r*=1+dusk*(warmth-.54);color.g*=1+dusk*(warmth*.46-.56);color.b*=1-.28*dusk
    }
    const shade=[1,.84,.7].map(k=>{
     const hex=color.clone().multiplyScalar(k).lerp(dusk?scene.fog.color:scene.background,lit&&dusk?0:Math.min(.72,Math.max(0,a[15]/80))).getHex()
     return 0xff000000|((hex&255)<<16)|(hex&65280)|(hex>>16)
    })
    const tv=m.userData.tv
    if(tv&&versions.get(m)!==m.material.map.version){
     textures.delete(m.material.map.image)
     versions.set(m,m.material.map.version)
    }
    const tex=(tv||geo.userData.fallback)&&m.material.map?.image?texture(m.material.map.image):null
    for(let j=0;j<p.count;j++){
     const v=vertices[j],x=p.getX(j),y=p.getY(j),z=p.getZ(j)
     const d=a[3]*x+a[7]*y+a[11]*z+a[15]
     v[2]=1/(d||.000001)
     v[0]=(1+(a[0]*x+a[4]*y+a[8]*z+a[12])*v[2])*w/2
     v[1]=(1-(a[1]*x+a[5]*y+a[9]*z+a[13])*v[2])*h/2
     v[3]=d
     if(tex){v[4]=geo.attributes.uv.getX(j)*v[2];v[5]=(1-geo.attributes.uv.getY(j))*v[2]}
    }
    const tint=m.material.vertexColors&&geo.attributes.color
    const rgbCache=tint?new Map():null
    function vertexColor(i){
     const baked=geo.userData.fallback?.[i]
     const key=baked??(tint.getX(i)+tint.getY(i)*100+tint.getZ(i)*10000)
     if(!rgbCache.has(key)){
      const hex=(baked===undefined?new T.Color().fromBufferAttribute(tint,i):new T.Color(baked)).multiply(color).lerp(scene.background,Math.min(.72,Math.max(0,a[15]/80))).getHex()
      rgbCache.set(key,0xff000000|((hex&255)<<16)|(hex&65280)|(hex>>16))
     }
     return rgbCache.get(key)
    }
    const project=v=>[(v[0]-w/2)*v[3],(v[1]-h/2)*v[3],v[3]]
    for(let k=0;k<idx.length;k+=3){
     const A=vertices[idx[k]],B=vertices[idx[k+1]],C=vertices[idx[k+2]],rgb=tint?vertexColor(idx[k]):shade[geo.type==='BoxGeometry'?[1,2,0,2,1,2][Math.floor(k/6)]:0]
     if(A[3]>=.12&&B[3]>=.12&&C[3]>=.12){triangle(A,B,C,rgb,tex&&(tv||geo.attributes.uv.getX(idx[k])>.1)?tex:null);continue}
     if(Math.max(A[3],B[3],C[3])<.12)continue
     const poly=[]
     for(const [v,u] of [[A,B],[B,C],[C,A]]){
      if(v[3]>=.12)poly.push(v)
      if((v[3]<.12)!==(u[3]<.12)){
       const t=(.12-v[3])/(u[3]-v[3]),s=project(v),e=project(u)
       poly.push([w/2+(s[0]+(e[0]-s[0])*t)/.12,h/2+(s[1]+(e[1]-s[1])*t)/.12,1/.12])
      }
     }
     for(let n=2;n<poly.length;n++)triangle(poly[0],poly[n-1],poly[n],rgb)
    }
   }
  })
  ctx.putImageData(frame,0,0)
  for(const m of labels){
   point.setFromMatrixPosition(m.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
   const d=-point.z
   if(d<1)continue
   point.applyMatrix4(camera.projectionMatrix)
   const x=(1+point.x)*w/2,y=(1-point.y)*h/2,size=m.scale.x*h*camera.projectionMatrix.elements[5]/(2*d)
   if(depth[Math.floor(y)*w+Math.floor(x)]>1/d+.005)continue
   ctx.drawImage(m.material.map.image,x-size/2,y-size*.113,size,size*.226)
  }
 }
 return {setSize,render,dispose(){},setAnimationLoop(fn){
  cancelAnimationFrame(id)
  if(fn){const tick=time=>{fn(time);id=requestAnimationFrame(tick)};id=requestAnimationFrame(tick)}
 }}
}
