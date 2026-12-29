// Touch Run can start a forward sprint on its own. Shift modifies keyboard
// movement only. Preserve the takeoff direction when the stick is released.
export function movement(){
 let airborne=null
 return (x,z,yaw,run,shift,inAir,takeoff,blocked)=>{
  if(!inAir||blocked)airborne=null
  if(blocked)return {speed:0,angle:yaw}
  const magnitude=Math.hypot(x,z)
  let motion
  if(magnitude>.05){
   motion={angle:yaw+Math.atan2(x,z),speed:run||shift?7.6:4.3*Math.min(1,magnitude)}
  }else if(airborne){
   motion={angle:airborne.angle,speed:run||shift?airborne.speed:Math.min(4.3,airborne.speed)}
  }else motion={angle:yaw+Math.PI,speed:run?7.6:0}
  if(takeoff||inAir)airborne=motion.speed?motion:null
  return motion
 }
}

export function runHold(onChange){
 const held=new Set()
 const update=()=>onChange(held.size>0)
 return {
  get active(){return held.size>0},
  press(id){held.add(id);update()},
  release(id){if(held.delete(id))update()},
  reset(){if(held.size){held.clear();update()}}
 }
}
