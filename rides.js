export const rides={
 wheel:{name:'Giant Wheel',capacity:12,x:-6,z:-41},
 columbus:{name:'Columbus',capacity:6,x:-7,z:-33},
 carousel:{name:'Merry-go-round',capacity:10,x:7,z:-39},
 train:{name:'Toy Train',capacity:4,x:3,z:-47},
 dragon:{name:'Dragon Boat',capacity:6,x:7,z:-32}
}
export const inFair=({x,z})=>Math.abs(x)<=14&&z<=-21
export const canSeeFair=({x,z})=>Math.abs(x)<=30&&z<=-10
