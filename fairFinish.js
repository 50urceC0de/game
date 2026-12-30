import * as T from 'three'

// Shared across the fair. Long fibres for timber, worn edges and rust for enamel.
export function fairMaterial(timber=false){
 const n=256,pixels=new Uint8Array(n*n*4)
 let seed=2897
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let y=0;y<n;y++){
  const fibre=rand()*.12
  for(let x=0;x<n;x++){
   const k=(y*n+x)*4,u=x/n,v=y/n
   const edge=Math.min(u,v,1-u,1-v)
   const knot=Math.hypot((u-.27)*6,v-.48)
   const grain=Math.sin(134*v+4*Math.sin(7*u)+9*Math.exp(-knot*4))
   const pit=Math.sin(x*.14+y*.21)+Math.sin(y*.49-x*.09)+Math.cos(x*.31+y*.05)
   const rust=!timber && pit+rand()*2+Math.max(0,1-edge*25)*2.4>4.2
   const light=timber ? .8+fibre+.055*grain+.09*rand()+.07*Math.sin(knot*72)*Math.exp(-knot*4):.91+.024*pit+.09*rand()
   pixels[k]=Math.min(255,255*light)
   pixels[k+1]=Math.min(255,(rust?151:255)*light)
   pixels[k+2]=Math.min(255,(rust?93:255)*light)
   pixels[k+3]=255
  }
 }
 const map=new T.DataTexture(pixels,n,n)
 map.colorSpace=T.SRGBColorSpace
 map.generateMipmaps=true
 map.needsUpdate=true
 map.minFilter=T.LinearMipmapLinearFilter
 map.magFilter=T.LinearFilter
 map.anisotropy=2
 return new T.MeshStandardMaterial({map,roughness:timber ? .95:.63,metalness:timber?0:.18})
}

export function thela(put,town,x,i){
 const red=0x9c3829,iron=0x504d43,cream=0xe5cf9c
 const cloth=[0xb75439,0x527c67,0x557789,0xb17a32][i]
 const part=(kind,c,a,y,b,...args)=>put(town,kind,c,x+a,y,-28+b,...args)
 const bar=(...args)=>part('box',...args)
 // Four cycle wheels, steel spokes and through axles.
 for(const a of [-.91,.91]){
  bar(iron,a,.495,0,.075,.075,1.92)
  for(const s of [-1,1]){
   const b=s*.87
   part('ring',0x302b26,a,.495,b,.457,.457,1.1)
   part('ring',red,a,.495,b,.424,.424,.82)
   part('ring',0xb8ad92,a,.495,b,.403,.403,.46)
   for(let j=0;j<12;j++)bar(0x918e80,a,.495,b,.81,.012,.012,j*Math.PI/12)
   part('disc',red,a,.495,b,.125,.16,.125,0,0,Math.PI/2)
   for(const d of [-1,1])bar(red,a+d*.17,.735,b-s*.105,.054,.6,.055,-d*.62)
  }
 }
 for(const s of [-1,1]){
  bar(red,0,.97,s*.72,3.65,.087,.075)
  bar(red,s*1.42,.97,0,.075,.085,1.96)
  bar(iron,s*1.5,1.86,-.5,.053,1.95,.053)
  bar(iron,s*1.5,2.77,0,.05,.05,2.25,0,0,.1)
  part('timber',0xc99b67,0,1.076,s*.986,3.67,.13,.055)
  part('timber',0xc99b67,s*1.81,1.076,0,.055,.13,1.95)
  for(const a of [-1.68,-.91,0,.91,1.68])bar(iron,a,1.071,s*1.018,.029,.029,.014)
 }
 for(let j=0;j<8;j++)part('timber',[0xe4c08d,0xd4ad79,0xe5c69f][j%3],0,1.066,(j-3.5)*.244,3.57,.098,.239)
 for(let j=0;j<10;j++){
  const a=-1.8+j*.4,c=j%2?cream:cloth
  bar(c,a,2.81,0,.402,.047,2.55,0,0,.1)
  bar(c,a,2.59,1.255,.402,.2,.032)
  part('round',c,a,2.49,1.255,.4,.15,.034)
 }
 // Lidded masala tins and steel trays.
 for(let j=0;j<3;j++){
  const a=1.19+j*.19
  part('disc',0xb6b6aa,a,1.23,.25,.17,.23,.17)
  part('disc',red,a,1.36,.25,.18,.03,.18)
 }
 for(const a of (i===1?[-.85,0]:[-.85,0,.85]))part('disc',0xb7b6aa,a,1.14,.62,.6,.05,.6)
}
