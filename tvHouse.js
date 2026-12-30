// South-facing house in the old lane. Leave the middle clear up to the TV.
export function furnish({box,disc,ball,wall,bricks}){
 const teak=0x643621,trim=0xf7ce83,door=0x256962,black=0x201b1d
 function solid(x,z,w,d,h){
  bricks(x,h/2,z,w,h,d)
  wall(x,z,w,d,h)
 }
 solid(25,4.2,7,.3,4)
 for(const s of [-1,1]){
  solid(25+s*3.35,8,.3,7.8,4)
  solid(25+s*2.32,11.8,2.36,.3,4)
  box(teak,25+s*1.17,1.4,11.98,.15,2.8,.22)
  box(door,25+s*1.26,1.39,11.27,.11,2.65,1.32)
  for(const y of [.24,1.3,2.48])box(teak,25+s*1.26,y,11.27,.15,.1,1.33)
  ball(trim,25+s*1.15,1.35,10.8,.12,.12,.12)
  wall(25+s*1.26,11.27,.13,1.3,2.7)
  box(door,25+s*2.38,1.67,12,1.2,1.46,.11)
  for(let i=-2;i<=2;i++)box(black,25+s*2.38,1.67+i*.24,12.07,1,.08,.05)
  box(trim,25+s*2.38,2.47,12,1.5,.1,.65)
 }
 box(teak,25,3.35,11.8,2.32,1.3,.31)
 box(0xb99774,25,4,8,7.3,.26,8.23)
 box(0xc18d61,25,.035,8,6.65,.07,7.6)
 box(0x942e34,25,.08,8,3.48,.02,2.3)
 for(const s of [-1,1])for(let j=0;j<3;j++)box(j===1?door:trim,25,.094,8+s*(1.07-j*.07),3.44,.012,.039)
 // CRT, teak cabinet, tuning knobs, grille and twin aerials.
 box(teak,25,.38,5,2,.65,.96)
 box(0x92552d,25,1.32,5,1.86,1.24,.91)
 box(black,24.87,1.32,5.46,1.47,1.14,.05)
 for(const y of [1.54,1.79])ball(black,25.76,y,5.48,.19,.19,.12)
 for(let j=0;j<8;j++)box(black,25.76,.84+j*.064,5.47,.2,.03,.04)
 for(const s of [-1,1])box(black,25+s*.24,2.19,5,.024,.79,.024,s*.7)
 wall(25,5,2,1,1.95)
 // Rope bed and its interleaved weave.
 for(const s of [-1,1]){
  box(teak,22.89+s*.56,.55,8,.09,.11,2.49)
  box(teak,22.89,.55,8+s*1.2,1.2,.11,.09)
  for(const k of [-1,1])disc(teak,22.89+s*.56,.34,8+k*1.2,.13,.67,.13)
 }
 for(let i=0;i<34;i++)box(i%6<2?door:trim,22.89,.55,6.87+i*.069,1.1,.05,.056)
 for(let i=0;i<14;i++)box(i%4?0xb67d43:0x983c31,22.38+i*.078,.577,8,.04,.02,2.32)
 wall(22.89,8,1.23,2.5,.59)
 disc(teak,27.44,.22,9.85,.59,.38,.59)
 ball(0xae4c2e,27.44,.76,9.85,.86,.86,.86)
 disc(0xc66335,27.44,1.17,9.85,.38,.26,.38)
 disc(0x853521,27.44,1.3,9.85,.5,.085,.5)
 disc(black,27.44,1.346,9.85,.36,.01,.36)
 wall(27.44,9.85,.76,.76,1.34)
 // Three children sitting cross-legged facing the screen.
 for(const [x,z,color,h] of [[24.08,7.46,0xfbb630,0],[25.87,7.32,door,.07],[26.27,8.36,0xba3142,.03]]){
  const skin=0xaf633c
  ball(color,x,.46+h,z,.44,.56+h,.35)
  ball(skin,x,.87+h,z,.39,.42,.39)
  ball(black,x,.97+h,z+.026,.43,.32,.42)
  for(const s of [-1,1]){
   ball(black,x+s*.077,.86+h,z-.18,.04,.04,.04)
   ball(skin,x+s*.21,.407,z-.14,.116,.4,.14,-s*.24,0,.48)
   ball(0x274665,x+s*.103,.214,z-.18,.45,.192,.29)
   ball(skin,x+s*.109,.177,z-.31,.19,.12,.138)
  }
  wall(x,z-.1,.53,.52,1.12)
 }
}
export function tvZone(x,z){
 if(Math.abs(x-25)>3.2||z<4.35||z>11.7)return null
 return Math.hypot(x-25,z-5.45)<1.55?'tune':'sit'
}
