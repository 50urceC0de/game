import {grounds} from './grounds.js'
export const games={kancha:'Kanche',kite:'Patang',gilli:'Gilli Danda',boat:'Boat Race',cycle:'Cycle Race',fight:'Street Fight'}
export const paints=['#008c85','#1657c1','#19a447','#8b36ad','#ed411b','#ffae00']
export const shades=['Teal','Blue','Green','Purple','Red','Gold']
export const fighters=['Veer','Kabir','Arjun','Dev','Carry','Bhuvan','Mithpad','Mr Indian Hacker', 'Sourav Joshi', 'Ashish Chanchlani', 'Technical Guruji', 'Techno Gamerz','Ajju Bhai','Samay Raina']
// Preserve existing network IDs while showing Carry first.
export const arinId=4, varsityId=5, vihaanId=6, modelIds=[arinId,varsityId,vihaanId,7,8,9,10,11,12,13], characterOrder=[...modelIds,0,1,2,3]
export const portraits={[arinId]:'/assets/arin.png',[varsityId]:'/assets/varsity.png',[vihaanId]:'/assets/vihaan.png',...Object.fromEntries(modelIds.slice(3).map(id=>[id,'/assets/look'+id+'.png']))}
export function validateGear(asset,soil=0,game='kancha'){
 if(!Number.isInteger(asset)||asset<0||asset>=(game==='fight'?fighters:paints).length)throw Error('Choose your gear')
 if(!Number.isInteger(soil)||!grounds[soil])throw Error('Choose a ground')
}
export function dress(s,asset){s.players[0].asset=asset;return s}
