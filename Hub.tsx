import React,{useState,useRef,useEffect} from 'react'
import {games,paints,shades,fighters,savedLook,saveLook,portraits,characterOrder} from './gear'
import {grounds} from './grounds'
import './hub.css'
const ids=Object.keys(games)
const captions=['Glass marbles','Rooftop duels','Lift & strike','Monsoon sprint','Kainchi sprint','Team battle']
export function useGear(game){
 const [asset,select]=useState(()=>game==='fight'?savedLook():Number(localStorage.getItem('kit:'+game))||0)
 return [asset,(i)=>{localStorage.setItem('kit:'+game,String(i));select(i)}] as const
}
function Icon({id,color='#fc7038',index=0}){
 const art={
  kancha:<>{[[35,32],[64,47],[37,68]].map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r="19" fill={i===0?'#54c6ae':i===1?'#ffbe39':color}/><path d={`M${x-13} ${y+10}q26 4 26-19q-9 15-26 19`} fill="#fff6bc"/><circle cx={x-6} cy={y-8} r="5" fill="white"/></g>)}</>,
  kite:<><path d="M46 70Q61 88 28 92" fill="none" stroke="currentColor" strokeWidth="3"/><path d="M12 34L58 6 91 47 44 78Z" fill={color}/><path d="M12 34L50 40 44 78ZM58 6L50 40 91 47Z" fill="#ffd677"/><path d="M12 34Q60 16 91 47M58 6L44 78" stroke="#fff8da" strokeWidth="3" fill="none"/></>,
  gilli:<g transform="rotate(34 50 50)"><rect x="38" y="4" width="14" height="94" rx="7" fill="#a95923"/><rect x="38" y="6" width="7" height="88" rx="3" fill="#ffc36e"/><path d="M64 47L71 33 80 47V66L71 79 64 66Z" fill={color}/><path d="M64 50H80M64 62H80" stroke="#ffe0a5" strokeWidth="4"/></g>,
  boat:<><path d="M5 43L53 17 95 43 73 76H26Z" fill="#ffe39a"/><path d="M5 43L73 76H26Z" fill={color}/><path d="M95 43L26 76H73Z" fill={color}/><path d="M53 17L65 58 45 63Z" fill="#fffbe3"/><path d="M8 83Q27 76 49 83T92 83" fill="none" stroke="#3db4c4" strokeWidth="5"/></>,
  cycle:<g fill="none" strokeWidth="5" strokeLinejoin="round"><g stroke="currentColor"><circle cx="23" cy="63" r="19"/><circle cx="78" cy="63" r="19"/><path d="M26 28H45M65 36L62 20H76"/></g><path d="M23 63L37 37H65L49 63H23M49 63L35 28M65 33L78 63" stroke={color}/></g>,
  fight:<><path d="M10 95Q10 66 50 65T90 95" fill={['#2463ba','#af3924','#197e70','#62449c'][index]}/><rect x="28" y="16" width="44" height="56" rx="21" fill={['#bd7650','#955335','#c9855a','#8b4d30'][index]}/><path d={['M27 37Q18 4 56 7Q82 4 72 38L63 22 31 27Z','M28 31Q26 8 50 10T72 31L64 23H34Z','M25 37Q14 4 41 10Q75-3 75 31L61 20 27 36','M26 37Q21 2 52 8T72 37L62 26H33Z'][index]} fill="#281f24"/><path d="M35 39L44 41M56 41L65 39" stroke="#291a13" strokeWidth="4"/>{index!==2&&<path d="M28 45Q35 60 50 54Q65 60 72 45Q71 72 50 72T28 45" fill="#342024"/>}</>
 }
 return <svg viewBox="0 0 100 100" aria-hidden="true">{art[id]}</svg>
}
function Skyline(){
 return <svg className="skyline" viewBox="0 0 1400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <defs><linearGradient id="dusk" x2="0" y2="1"><stop stopColor="#163d51"/><stop offset=".52" stopColor="#478782"/><stop offset=".83" stopColor="#ffbd74"/></linearGradient><radialGradient id="sun"><stop stopColor="#ffe4a2"/><stop offset="1" stopColor="#ffb359" stopOpacity="0"/></radialGradient></defs>
 <path fill="url(#dusk)" d="M0 0H1400V800H0Z"/><circle cx="969" cy="509" r="290" fill="url(#sun)"/><circle cx="969" cy="509" r="77" fill="#ffe4a2"/>
 {[0,1,2].map(k=><g key={k} fill={['#786c60','#334f50','#142e37'][k]}>
 {Array.from({length:22},(_,j)=>{const y=518+k*79+Math.sin(72*j+k)*44;return <g key={j} transform={`translate(${j*73-39} ${y})`}><path d="M0 0H80V310H0ZM-4 -6H84V2H-4Z"/>{j%3===0?<path d="M20 0V-21Q33-32 46-21V0Z"/>:<path d="M10 0V-15H12V0M30 0V-15H32V0M10-15H32V-13H10Z"/>}{[15,47].map(x=><rect key={x} x={x} y="17" width="13" height="18" fill="#ffd18b" opacity={j%3===1?.7:.18}/>)}</g>})}</g>)}
 <g stroke="#152e39" strokeWidth="3" fill="none"><path d="M-60 293Q120 435 260 369Q720 725 1226 376Q1320 433 1450 340M-60 327Q140 448 260 400Q750 741 1226 401Q1320 462 1450 390"/><path d="M260 332V800M1226 341V800" strokeWidth="13"/><path d="M216 362H304M1182 370H1270" strokeWidth="8"/></g>
 <path d="M116 678Q540 457 357 146" stroke="#fff2c4" strokeWidth="1.4" fill="none" opacity=".8"/><g transform="translate(357 146) rotate(-24)"><path d="M0-52L47 0 0 56-47 0Z" fill="#ff753b"/><path d="M0-52V0H47M0 56V0H-47" fill="#ffd176"/><path d="M0 56L-14 70H14Z" fill="#ff753b"/></g>
 {[0,1,2,3].map(i=><path key={i} d="M0 0Q9-4 16 4Q20-6 31-7" stroke="#172f3e" fill="none" strokeWidth="3" transform={`translate(${957+i*48} ${207+Math.cos(i*4)*32})`}/>)}
 </svg>
}
export function Shell({children,back}){
 return <div className="hub"><Skyline/><div className="shell">
 <div className="hubbar">{back&&<button onClick={back} aria-label="Back">‹</button>}<span>NOSTALGIA GAME</span></div>
 {children}</div></div>
}
function Wheel({go}){
 const wheel=useRef<HTMLDivElement>(null),[at,set]=useState(Math.max(0,ids.indexOf(sessionStorage.lastGame)))
 function focus(i,instant=false){
  const el=wheel.current
  if(el)el.scrollTo({top:Math.max(0,Math.min(ids.length-1,i))*el.children[0].offsetHeight,behavior:instant?'instant' as any:'smooth'})
 }
 useEffect(()=>{focus(at,true)},[])
 return <div className="sheet"><small>PLAY INDIVIDUAL</small><h2>Choose a game</h2>
 <div className="dial"><div className="wheel" ref={wheel} tabIndex={0} role="listbox" aria-label="Games" onKeyDown={e=>{
 if(['ArrowUp','ArrowDown','Enter'].includes(e.key)){e.preventDefault();if(e.key==='Enter')go(ids[at]);else focus(at+(e.key==='ArrowDown'?1:-1))}
 }} onScroll={e=>{const el=e.currentTarget;set(Math.max(0,Math.min(ids.length-1,Math.round(el.scrollTop/el.children[0].offsetHeight))))}}>
 {ids.map((id,i)=><button key={id} role="option" aria-selected={i===at} onClick={()=>i===at?go(id):focus(i)}><Icon id={id}/>{games[id]}</button>)}</div></div>
 <div className="subtitle">{String(at+1).padStart(2,'0')} / {String(ids.length).padStart(2,"0")}　·　{captions[at]}</div>
 <button className="primary" onClick={()=>go(ids[at])}>Select {games[ids[at]]} →</button></div>
}
export function Home(){
 const query=new URLSearchParams(location.search),game=query.get('game')
 function go(id){sessionStorage.lastGame=id;location.assign('/?game='+id)}
 if(!ids.includes(game)&&!query.has('pick'))return <Shell back={null}><div className="welcome">
 <div className="kicker">★　 THE GULLY COLLECTION　 ★</div>
 <h1>Nostalgia<br/><em>Game</em></h1>
 <button onClick={()=>location.assign("/?world=1")}>Open World</button><button className="primary" onClick={()=>location.assign('/?pick=1')}>Play Individual　→</button>
 <a className="instaBadge" href="https://www.instagram.com/heynostalgia_game" target="_blank" rel="noreferrer" aria-label="Follow Nostalgia Game on Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="igGrad" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#feda75"/><stop offset=".5" stopColor="#d62976"/><stop offset="1" stopColor="#962fbf"/></linearGradient></defs><rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="none" stroke="url(#igGrad)" strokeWidth="2.2"/><circle cx="12" cy="12" r="4.4" fill="none" stroke="url(#igGrad)" strokeWidth="2.2"/><circle cx="17.4" cy="6.6" r="1.5" fill="url(#igGrad)"/></svg>@heynostalgia_game</a>
 </div></Shell>
 return <Shell back={()=>location.assign(game?'/?pick=1':'/')}>
 {ids.includes(game)?<div className="sheet"><div className="badge"><Icon id={game}/></div><h2>{games[game]}</h2><p>Choose how to play</p>
 <button className="primary" onClick={()=>location.assign('/?game='+game+'&mode=cpu')}>Play vs CPU</button>
 <button className="secondary" onClick={()=>location.assign('/?game='+game+'&mode=online')}>Online multiplayer</button></div>:<Wheel go={go}/>}
 </Shell>
}
export function Gear({game,asset,select,soil=0,ground=null,locked=false,roomLook=null,onLook=null}){
 const fight=game==='fight'
 const [localLook,choose]=useState(savedLook)
 const look=roomLook??localLook

 return <div className="gear">
 {game==='kancha'&&<label>Soil <select disabled={locked} value={soil} onChange={e=>ground(+e.target.value)}>{grounds.map(([name],i)=><option key={i} value={i}>{name}</option>)}</select></label>}
 {['cycle','gilli','kite'].includes(game)&&<label className="playerLook"><img src={portraits[look]} width="38" height="38" alt=""/>Character
 <select disabled={locked} value={look} onChange={e=>{const id=Number(e.target.value);choose(id);onLook?.(id);saveLook(id)}}>
 {characterOrder.map(id=><option key={id} value={id}>{fighters[id]}</option>)}</select></label>}
 <div className="preview">
 {!fight&&<div className="sample" style={{background:game==='kancha'?grounds[soil][1]:'#ffe2ac'}}>
 {game==='gilli'?<svg viewBox="0 0 100 100"><path fill={paints[asset]} d="M33 12Q50 30 67 12L94 31 82 50 72 44V90H28V44L18 50 6 31Z"/></svg>:<Icon id={game} color={paints[asset]}/>}
 </div>}
 <b>{({kancha:'Kancha color',kite:'Patang',boat:'Paper boat',cycle:'Cycle',gilli:'Team color',fight:'Fighter'})[game]} · {fight?fighters[asset]:shades[asset]}</b></div>
 <div className={fight?"swatches fighters":"swatches"}>{(fight?characterOrder:shades.map((_,i)=>i)).map(i=>{const n=(fight?fighters:shades)[i];return <button key={n} title={n} aria-label={n} disabled={locked} aria-pressed={asset===i} onClick={()=>select(i)} style={{'--tone':paints[i]} as any}>{fight?<>{<svg viewBox="0 0 100 100"><image href={portraits[i]} width="100" height="100"/></svg>}{n}</>:<span/>}</button>})}</div>
 </div>
}
export function Setup({game,online,name,N,n,M,asset,select,soil,ground,play,join,code,C,busy,err}){
 return <Shell back={()=>location.assign('/?game='+game)}><div className="sheet">
 <small>{online?'ONLINE MULTIPLAYER':'VS CPU'}</small><h2>{games[game]}</h2>
 <input placeholder={online?'Your name':'Your name (optional)'} aria-label="Your name" value={name} maxLength={18} onChange={e=>N(e.target.value)}/>
 {!code&&<label>Players <select value={n} onChange={e=>M(+e.target.value)}>{Array.from({length:9},(_,i)=><option key={i} value={i+2}>{i+2} {online?'players':'including you'}</option>)}</select></label>}
 {!online&&<Gear {...{game,asset,select,soil,ground}}/>}
 {!code&&<button disabled={busy} className="primary" onClick={play}>{online?'Create room':'Play'}</button>}
 {online&&<div className="join"><input aria-label="Room code" placeholder="Room code" maxLength={8} value={code} onChange={e=>C(e.target.value.trim().toUpperCase())}/><button disabled={busy||!code} onClick={join}>Join</button></div>}
 {err&&<p role="status">{err}</p>}</div></Shell>
}
export function Lobby({s,send,busy,err,copy}){
 const game=s.game||'kancha',me=s.players[s.seat]
 const [saved,save]=useGear(game)
 const [asset,setAsset]=useState(me.asset??saved)
 const [roomLook,setRoomLook]=useState(()=>characterOrder.includes(me.look)?me.look:savedLook())
 function select(i){setAsset(i);save(i)}
 const [soil,ground]=useState(me.soil??Number(localStorage.soil||0))
 const count=s.players.filter(p=>p.confirmed).length
 const ready=count===s.n
 return <Shell back={()=>{if(confirm('Leave the room?'))send('leave')}}><div className="sheet">
 <small>{games[game]}　·　{s.players.length}/{s.n}</small>
 <div className="roomcode">{s.code}<button onClick={copy}>Copy invite link</button></div>
 <div className="progress"><b>{count} of {s.n} ready</b><progress value={count} max={s.n}/></div>
 <div className="roll">{s.players.map((p,i)=><span key={i} className={p.confirmed?'ok':''}>{p.confirmed?'✓ ':'○ '}{p.name}{!i?' · Host':''}{i===s.seat?' (you)':''}{p.confirmed?' · '+shades[p.asset]+(game==='kancha'?' · '+grounds[p.soil][0]:''):''}</span>)}</div>
 <Gear game={game} roomLook={me.confirmed?me.look:roomLook} onLook={setRoomLook} locked={busy||me.confirmed} asset={me.confirmed?me.asset:asset} select={select} soil={me.confirmed?me.soil:soil} ground={i=>{ground(i);localStorage.soil=i}}/>
 <button disabled={busy} className={me.confirmed?'secondary':'primary'} onClick={()=>send('ready',{asset,look:roomLook,ground:soil,confirmed:!me.confirmed})}>{me.confirmed?'Change selection':'Ready to play'}</button>
 {!s.seat&&<button className="primary" disabled={busy||!ready} onClick={()=>send('start')}>Play</button>}
 <p role="status">{err||(ready?s.seat?'Waiting for host to start':'Everyone is ready':s.players.length<s.n?'Waiting for more players':'Waiting for everyone to get ready')}</p>
 </div></Shell>
}
