import React,{useLayoutEffect,useRef} from 'react'
import {stations} from './television.js'

// Draw once per icon change, independent of the world's WebGL render loop.
// Keep native focus, pointer capture and iOS media/channel pickers.
export const icons={
 tv:'M8 2l4 4 4-4 M5 6h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V8q0-2 2-2 M17 10v.2 M17 14v.2',
 file:'M3 15v4q0 2 2 2h14q2 0 2-2v-4 M12 16V3 M6 9l6-6 6 6',
 bed:'M2 16h20M4 16v5m16-5v5M8 8v5h7l3 6M8 10l5 1',
 lie:'M2 16h20M4 16v5m16-5v5M9 12h5l2-3 5 3M2 7v9',
 sit:'M12 9v6M6 14l2-4h8l2 4M12 17l-6-1q-4 1-1 4h14q3-3-1-4z',
 stand:'M6 13l3-4h6l3 4M12 9v5l-4 7M12 14l4 7M19 8V2m-3 3 3-3 3 3',
 run:'M4 10l5-3 5 2 3 3h4M14 9l-4 5 6 2-1 5M10 14l-3 4H2',
 jump:'M3 6l5 4 6-1 4-4M11 10v5l-5 4M11 15l5-1 2 4M3 22h18',
 play:'M7 4l13 8-13 8Z',
 exit:'M10 3H4v18h6M9 12h12m-5-5 5 5-5 5',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6M19 5q6 7 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6'
}
export const heads={bed:[8,4],lie:[5.5,11],sit:[12,5],stand:[12,5],run:[15,4],jump:[10,5]}
export function Icon({id,number=null}){
 const ref=useRef<HTMLCanvasElement>(null)
 useLayoutEffect(()=>{
  const ctx=ref.current.getContext('2d')
  ctx.setTransform(3,0,0,3,0,0)
  ctx.clearRect(0,0,24,24)
  ctx.strokeStyle=ctx.fillStyle='#fff6dd'
  if(id==='sit'||id==='stand')ctx.strokeStyle=ctx.fillStyle='#142f34'
  ctx.lineWidth=1.95;ctx.lineCap='round';ctx.lineJoin='round'
  ctx.stroke(new Path2D(icons[id]))
  if(heads[id]){
   const [x,y]=heads[id]
   ctx.beginPath();ctx.arc(x,y,2.4,0,2*Math.PI);ctx.fill()
  }
  if(number!=null){
   ctx.font='bold 9px system-ui';ctx.textAlign='center'
   ctx.fillText(String(number),9.6,16.4)
  }
 },[id,number])
 return <canvas className="roomGlyph" ref={ref} width="72" height="72" aria-hidden="true"/>
}
export function RoomControls({room,act,channels,setChannels}){
 function action(id,label){
  return <button key={id} type="button" aria-label={label} title={label} onClick={()=>act(id)}><Icon id={id}/></button>
 }
 return <>
 <div className="tvKeys" role="group" aria-label="TV room">
  <button type="button" aria-label="Change TV channel" aria-expanded={channels} title={stations[room.channel]} onClick={()=>setChannels(true)}>
   <Icon id="tv" number={room.channel+1}/>
  </button>
  {room.local&&<label title="Choose video"><Icon id="file"/><input aria-label="Choose video" type="file" accept="video/*" onChange={e=>{
   const f=e.target.files?.[0];if(f)act('remote',room.channel,f);e.target.value=''
  }}/></label>}
  {room.error&&action('play','Play')}
  {room.bed&&room.seat!=='bed'&&action('bed','Sit on charpai')}
  {room.bed&&room.seat!=='lie'&&action('lie','Lie down')}
  {room.seated?action('stand','Stand up'):action('sit',room.bed?'Sit on floor':'Sit & watch')}
 </div>
 {channels&&<div className="channelShade" onClick={e=>{if(e.target===e.currentTarget)setChannels(false)}}>
  <div className="channelMenu" role="dialog" aria-label="TV channels" aria-modal="true">
   <div className="channelTitle">TV channels<button aria-label="Close channels" onClick={()=>setChannels(false)}>×</button></div>
   <div className="channelList">
    {stations.map((name,i)=><button type="button" key={name} aria-pressed={i===room.channel} autoFocus={i===room.channel}
     onClick={()=>{act('remote',i);setChannels(false)}}>
     <b>{String(i+1).padStart(2,'0')}</b>{name}
    </button>)}
   </div>
  </div>
 </div>}
 </>
}
