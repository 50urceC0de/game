export const stalls=[
 {x:-10,name:'Jalebi & Chai',menu:['jalebi','samosa','chai']},
 {x:-5,name:'Golgappe',menu:['golgappe','bhel']},
 {x:5,name:'Kulfi & Juice',menu:['kulfi','juice','candy']},
 {x:10,name:'Chaat Corner',menu:['chaat','pav','chowmein']}
]
export const foods={
 jalebi:['Jalebi','Saffron syrup spirals','#ff912b'],
 samosa:['Samosa','Crisp potato pastry','#dc8a24'],
 chai:['Masala chai','Ginger & cardamom','#b3572a',true],
 golgappe:['Golgappe','Pani puri with mint water','#d49737'],
 bhel:['Bhel puri','Puffed rice & tamarind','#c29627'],
 kulfi:['Matka kulfi','Pistachio & milk','#9ba447'],
 juice:['Ganne ka juice','Sugarcane & lime','#86a936',true],
 candy:['Candy floss','Pink spun sugar','#ec79ae'],
 chaat:['Aloo chaat','Potato, chutney & curd','#c65728'],
 pav:['Pav bhaji','Butter bun & spiced mash','#df6a29'],
 chowmein:['Chowmein','Street-style noodles','#cc8534']
}
export const handoff=1850,duration=4500
export function counterAt(x,z){
 if(z< -26.72||z> -23.45)return -1
 return stalls.findIndex(s=>Math.abs(x-s.x)<=2.42)
}
export function order(item,x,z,now){
 const stall=counterAt(x,z)
 if(!stalls[stall]?.menu.includes(item))return null
 return {item,stall,phase:'receive',start:now}
}
export function advanceFood(meal,now,eat=false){
 if(!meal)return null
 const age=now-meal.start
 if(meal.phase==='receive'&&age>=handoff)return {...meal,phase:'hold',start:now}
 if(meal.phase==='hold'&&eat)return {...meal,phase:'eat',start:now}
 if(meal.phase==='eat'&&age>=duration)return null
 return meal
}
export function foodPacket(meal,now){
 if(!meal)return undefined
 const {item,phase,stall}=meal
 return {item,phase,stall,...(phase==='eat'?{bite:Math.round(meal.start)}:{}),age:phase==='hold'?0:Math.max(0,Math.round(now-meal.start))}
}
export function checkFood(m,x,z){
 if(!m)return undefined
 const {item,phase,age,stall}=m
 if(!Number.isInteger(stall)||!stalls[stall]?.menu.includes(item)||
    !['receive','eat','hold'].includes(phase)||!Number.isInteger(age)||age<0||
    age>(phase==='eat'?duration:phase==='receive'?handoff:0)||
    (phase==='receive'&&counterAt(x,z)!==stall))throw Error('Invalid food action')
 return {item,phase,age,stall,...(phase==='eat'&&Number.isSafeInteger(m.bite)?{bite:m.bite}:{})}
}
