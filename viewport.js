// Inverse of the clockwise quarter turn applied by the mobile #root layout.
export function localDelta(dx,dy,rotated){
 return rotated?[dy,-dx]:[dx,dy]
}
export function touchDelta(element,dx,dy){
 return localDelta(dx,dy,getComputedStyle(element).getPropertyValue('--rotated').trim()==='1')
}
