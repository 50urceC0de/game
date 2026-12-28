// Bound the backing buffer by pixel count as well as device scale.
export function pixelRatio(cap,width=innerWidth,height=innerHeight,density=devicePixelRatio){
 const mobile=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches
 const budget=mobile?900000:2100000
 return Math.min(cap,density,Math.sqrt(budget/Math.max(1,width*height)))
}
