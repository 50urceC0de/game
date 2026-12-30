export const venues={
 kancha:[-34,-34,'Kanche'],kite:[34,-34,'Patang'],gilli:[-34,0,'Gilli Danda'],
 fight:[34,0,'Street Fight'],cycle:[0,34,'Cycle Race'],boat:[34,34,'Boat Race']
}
export function zoneAt(x,z){
 let nearest=null,d=16
 for(const [game,[a,b]] of Object.entries(venues)){
  const r=Math.hypot(x-a,z-b)
  if(r<d){nearest=game;d=r}
 }
 return nearest
}
export const controls={
 kancha:{shoot:'Shoot'},gilli:{lift:'Lift',hit:'Strike',catch:'Catch'},
 kite:{left:'Left 10°',right:'Right 10°',move:'Turn',pull:'Pull',send:'Release',jerk:'Jerk'},
 cycle:{push:'Pedal'},boat:{push:'Paddle'},
 fight:{power:'Power',spin:'Spin',leap:'Fly',move:'Move',dodge:'Dodge',punch:'Punch',kick:'Kick',block:'Guard',escape:'Escape',grab:'Grab'}
}

// The spectator radius is intentionally wider than the playable footprints.
export function canJoin(game,x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z))return false
 switch(game){
  case 'kancha':return Math.hypot(x+34,z+34)<=9
  case 'fight':return Math.hypot(x-34,z)<=4
  case 'kite':return Math.abs(x-34)<9.5&&z> -43.5&&z< -26
  case 'gilli':return Math.abs(x+34)<=8.5&&Math.abs(z-1)<=5.5
  case 'cycle':return (x/12.5)**2+((z-34)/12)**2<=1
  case 'boat':return Math.abs(z-34)<=1.4&&Math.abs(x-34)<=5||
    Math.abs(z-34)<=13&&Math.abs(x-34)>=4.55&&Math.abs(x-34)<=7
  default:return false
 }
}
