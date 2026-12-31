// Only the lane east of the Patang terrace extends beyond the old perimeter.
export const eastLimit=70
export function inWorld(x,z){
 return x>=-50&&x<=eastLimit&&Math.abs(z)<=50&&(x<=50||(z>=-47&&z<=-29))
}
