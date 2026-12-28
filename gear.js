import {grounds} from './grounds.js'
export const games={kancha:'Kanche',kite:'Patang',gilli:'Gilli Danda',boat:'Boat Race',cycle:'Cycle Race',fight:'Street Fight'}
export const paints=['#008c85','#1657c1','#19a447','#8b36ad','#ed411b','#ffae00']
export const shades=['Teal','Blue','Green','Purple','Red','Gold']
// IDs 0–3 are retired. Keep saved and network IDs stable.
export const arinId=4, varsityId=5, vihaanId=6
export const modelIds=[arinId,varsityId,vihaanId,7,8,9,10,11,12,13]
export const characterOrder=modelIds
export const fighters={4:'Carry',5:'Bhuvan',6:'Mithpad',7:'Mr Indian Hacker',8:'Sourav Joshi',9:'Ashish Chanchlani',10:'Technical Guruji',11:'Techno Gamerz',12:'Ajju Bhai',13:'Samay Raina'}
export const resolveLook=(id,seat=0)=>modelIds.includes(id)?id:modelIds[seat%modelIds.length]
export function savedLook(){
 if(typeof localStorage==='undefined')return arinId
 return resolveLook(Number(localStorage.getItem('kit:fight')))
}
export function saveLook(id){localStorage.setItem('kit:fight',String(resolveLook(id)))}
export const portraits={[arinId]:'/assets/arin.png',[varsityId]:'/assets/varsity.png',[vihaanId]:'/assets/vihaan.png',...Object.fromEntries(modelIds.slice(3).map(id=>[id,'/assets/look'+id+'.png']))}
export function validateGear(asset,soil=0,game='kancha'){
 if(game==='fight'?!modelIds.includes(asset):!Number.isInteger(asset)||asset<0||asset>=paints.length)throw Error('Choose your gear')
 if(!Number.isInteger(soil)||!grounds[soil])throw Error('Choose a ground')
}
export function dress(s,asset){s.players[0].asset=asset
 const look=savedLook(),start=modelIds.indexOf(look)
 s.players.forEach((p,i)=>{p.look=resolveLook(null,start+i)})
 return s}
