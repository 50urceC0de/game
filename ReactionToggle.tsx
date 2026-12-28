import React,{useState} from 'react'
import {stopReaction} from './reactions'

export function ReactionToggle(){
 const [off,set]=useState(localStorage.reactionsOff==='1')
 return <button type="button" aria-label="Mute game reactions" aria-pressed={off} onClick={()=>{
  localStorage.reactionsOff=off?'0':'1'
  if(!off)stopReaction()
  set(!off)
 }}>{off?'🔇':'🔊'}</button>
}
