import React from 'react'
import {foods,stalls,duration} from './streetFood'
import './food.css'

export function FoodPanel({stall,meal,order,eat}){
 if(meal){
  const [name,,,drink]=foods[meal.item]
  return <div className="snackBar">
   <div><b>{name}</b><div role="status">{meal.phase==='receive'?'Serving…':meal.phase==='hold'?'In your hand':drink?'Sipping…':'Eating…'}</div></div>
   {meal.phase==='hold'?<button onClick={eat}>{drink?'Drink':'Eat'}</button>:meal.phase==='eat'?<progress max={duration} value={meal.age}/>:null}
  </div>
 }
 if(stall<0)return <div className="stallHint">Walk up to a striped food stall</div>
 const shop=stalls[stall]
 return <div className="foodMenu">
  <div className="foodHead"><b>{shop.name}</b><small>FREE AT THE MELA</small></div>
  <div className="foodItems">{shop.menu.map(id=>{
   const [name,desc,tone]=foods[id]
   return <button key={id} style={{borderTopColor:tone}} onClick={()=>order(id)}>{name}<em>{desc}</em></button>
  })}</div>
 </div>
}
