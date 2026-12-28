import React,{useState} from 'react'
import {rides} from './rides'
import './rides.css'
export default function RidePanel({state,act}){
 const [open,show]=useState(false),[ride,choose]=useState('wheel')
 const [seat,pick]=useState(null),[error,message]=useState('')
 const seats=state.fair.seats
 const me=seats.find(p=>p.id===state.id)
 const selected=rides[ride]
 const taken=i=>seats.find(p=>p.ride===ride&&p.seat===i)
 if(me)return <div className="rideBar"><div><b>{rides[me.ride].name} · Seat {me.seat+1}</b><div>Drag to look around</div></div>
 <button onClick={()=>{act({op:'stand'});show(false);pick(null)}}>Leave ride</button></div>
 if(!open)return <button className="ridesOpen" onClick={()=>show(true)}>Mela rides →</button>
 return <div className="rideVeil"><div className="rideDesk" role="dialog" aria-label="Mela rides">
 <div className="rideHead"><b>Mela rides</b><button onClick={()=>show(false)}>Close</button></div>
 <div className="rideGrid"><div className="rideList">{Object.entries(rides).map(([key,r])=>
 <button key={key} aria-pressed={ride===key} onClick={()=>{choose(key);pick(null);message('')}}>{r.name}
 <small>{r.capacity-seats.filter(p=>p.ride===key).length} free</small></button>)}</div>
 <div className="rideChoice"><b>{selected.name}</b>
 <div className="rideSeats">{Array.from({length:selected.capacity},(_,i)=>{
 const user=taken(i)
 return <button aria-pressed={i===seat} title={user?.name} key={i} disabled={!!user} onClick={()=>{pick(i);message('')}}>{user?'×':i+1}</button>
 })}</div>
 <div role="status">{state.fair.error||error||'× Occupied · Choose a free seat'}</div>
 <button className="sit" disabled={seat===null||!!taken(seat)} onClick={()=>{message('Checking seat…');act({op:'sit',ride,seat})}}>Sit{seat!==null?' · Seat '+(seat+1):''}</button>
 </div></div></div></div>
}
