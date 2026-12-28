export const venues={
 kancha:[-34,-34,'Kanche'],kite:[34,-34,'Patang'],gilli:[-34,0,'Gilli Danda'],
 fight:[34,0,'Street Fight'],cycle:[0,34,'Cycle Race'],boat:[34,34,'Boat Race']
}
export function zoneAt(x,z){
 let nearest=null,d=21
 for(const [game,[a,b]] of Object.entries(venues)){
  const r=Math.hypot(x-a,z-b)
  if(r<d){nearest=game;d=r}
 }
 return nearest
}
export const controls={
 kancha:{shoot:'Shoot'},gilli:{lift:'Lift',hit:'Strike',catch:'Catch'},
 kite:{move:'Turn',pull:'Pull',send:'Release',jerk:'Jerk'},
 cycle:{push:'Pedal'},boat:{push:'Paddle'},
 fight:{move:'Move',dodge:'Dodge',punch:'Punch',kick:'Kick',block:'Guard',escape:'Escape',grab:'Grab'}
}
