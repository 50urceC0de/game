import {clips} from './reactionClips.js'
import {standings} from './boats.js'

// A single draw for the entire match. Only clip names travel over the network.
export function dialogue(event,previous,at,random=Math.random){
 const choices=clips[event].filter(name=>name!==previous?.name)
 const name=choices[Math.floor(random()*choices.length)]
 return {event,name,at,id:at+':'+Math.floor(random()*1e9)}
}

export function matchAudio(s,now,finished=false,lead=700){
 if(s.lobby){delete s.audioMark;delete s.dialogue;return}
 const game=s.game||'kancha',fight=game==='fight',race=game==='boat'||game==='cycle'
 const people=fight?s.bout.people:s.players
 const prev=s.audioMark
 const rows=race?standings(s,now):[]
 const done=finished||(fight?s.bout.winner!=null:s.turn<0)
 const mark={
  done,serial:s.serial,until:s.until,
  values:people.map(p=>fight?p.hp:game==='kite'?p.lives:p.wallet),
  order:rows.map(p=>p.i),stage:Math.floor((rows[0]?.d||0)/20)
 }
 s.audioMark=mark
 if(!prev||prev.done)return
 const earlier=s.dialogue
 if(fight&&!done&&!earlier&&s.bout.time>0&&s.bout.time<.7&&mark.values.every(v=>v===100)){
  s.dialogue=dialogue("opening",null,now+lead);return
 }
 if(!done&&earlier&&now+lead-earlier.at<(earlier.event==='opening'?1800:4100))return
 let event
 if(done)event='win'
 else if(fight||game==='kite'){
  const loss=mark.values.findIndex((v,i)=>v<prev.values[i])
  if(loss<0)return
  if(!fight)event='cut'
  else{
   const hp=mark.values[loss],damage=prev.values[loss]-hp
   event=!hp?'out':damage<=2?'guarded':hp<=25?'danger':damage>=23?'combo':'hit'
  }
 }else if(race){
  if(!(rows[0]?.d>5))return
  const moved=rows.some((p,i)=>prev.order[i]!==p.i)
  if(!moved&&mark.stage<=prev.stage)return
  event=moved&&prev.order[0]!==mark.order[0]?'overtaken':game==='boat'?'splash':'pass'
 }else if(game==='gilli'){
  if(prev.serial===mark.serial||!s.note)return
  event=s.note.includes('caught')?'catch':s.note.includes('missed')?'miss':'shot'
 }else if(s.until&&s.until!==prev.until){
  event=mark.values[s.shooter]>prev.values[s.shooter]?'shot':'miss'
 }
 if(event)s.dialogue={...dialogue(fight&&done?'knockout':event,earlier,now+lead),event}
}
