// Shared by individual and Mohalla matches. Some reactions contain explicit language.
const rage=[
 'angry-indian-guy-scammer',
 'chup-mc-old-man',
 'earrape-angry-indian-guy',
 'earrape-why-did-you-redeem-it_6cdh51x',
 'female-stfu_W9RkH5Y',
 'getfromytcom-the-angriest-scamme-1',
 'indian-scammer-rages',
 'indian-scammer-raging',
 'indian-ultra-ragee',
 'modi-ji-bkl',
 'non-stop-gali-in-hindi-south-indian',
 'scammer-earrape-what-are-you-doing',
 'scammer-wtf-are-you-doing-joker',
 'swearing-scammer',
 'tmp7gcdcszy',
 'tu-thoda-l-nd-hai-kya_UA8sxOz',
]
const surprise=[
 'aayein-meme',
 'are-baap-re-yaad-aya',
 'gote-gale-mein-indian-reaction',
 'iss-sajjan-ko-kya-takleef-hai-bhai',
 'nah-hmmmmmmmmmmmmmmmmmmmmmm',
 'no-indian-old-man-meme',
 'waddehell',
]
const laugh=[
 'gian-hain-aap',
 'indian-guy-laughing',
 'indian-guy-meme-laugh',
 'indian-guy-meow',
 'prince-burp-dheeraj-bairagi-2',
 'prince-burp-dheeraj-bairagi-3',
 'shakal-dekhi-hai-gian',
]
const cheer=[
 'america-kya-kehta-tha',
 'good-shot-bhaiya',
 'indian-crowd-screaming',
 'jaihind-dosto-hindustani-bhau',
 'modi-sab-changasi',
 'wow-beautiful',
]
const confusion=[
 'hello-your-computer-has-virus-sound-effect',
 'indian-my-name-is-anderdingus',
 'indian-scammer',
 'indian-teacher',
 'organic-chemistry',
 'sorry-wrong-number',
 'your-computer-has-virus-meme',
]
const panic=[
 'beta-help-me-indian',
 'do-not-redeem-it',
 'fnaf-6-scream',
 'indian-ghost-2',
 'indian-ghost',
 'please-leave-me-alone-indian',
 'you-promised-my-son-free-robux_qKzNKvZ',
]
export const clips={
 shot:[...cheer,...laugh,'honey-singh-ab-tayyari-ho-gayi-hai'],
 miss:[...rage,...surprise,...confusion,...laugh,'indian-sorry','sorry-sorry-sorry'],
 cut:[...rage,...panic,...surprise,'he-disconnected-indian-guy','i-dont-give-a-sheten','store-is-closing-indian'],
 catch:[...cheer,...laugh,'do-not-redeem-it','honey-singh-ab-tayyari-ho-gayi-hai'],
 pass:[...laugh,'indian-bus-horn-green','indian-bus-horn','attention-customers-indian-guy','modi-sab-changasi'],
 splash:['hello-im-under-the-water-but-its-underwater','y2mate_HOnnyD0','indian-crowd-screaming','wow-beautiful','sorry-sorry-sorry'],
 overtaken:[...rage,...surprise,...panic,'stop-that-baby-stop-tickling-me','i-dont-give-a-sheten'],
 hit:[...rage,'indy-punch1','indian-chappal-attack-scream-sound-byte','indian-fight','stop-that-baby-stop-tickling-me','please-leave-me-alone-indian','gote-gale-mein-indian-reaction','iss-sajjan-ko-kya-takleef-hai-bhai'],
 out:[...rage,...panic,'he-disconnected-indian-guy','indian-sorry','store-is-closing-indian'],
 win:[...cheer,'honey-singh-ab-tayyari-ho-gayi-hai','indian-guy-laughing','indian-guy-meme-laugh'],
}
let ctx,source,until=0,generation=0
const buffers=new Map()
const muted=()=>localStorage.reactionsOff==='1'||(document.querySelector('.worldMatch')&&localStorage.melaMuted==='1')
// Draw each option once per event before refilling. Avoid back-to-back
// repeats even when two events share the same dialogue.
export function shufflePicker(random=Math.random){
 const bags=new Map()
 let last
 return function pickNext(event){
  let bag=bags.get(event)
  if(!bag?.length){
   bag=[...new Set(clips[event])]
   bags.set(event,bag)
  }
  const choices=bag.filter(name=>name!==last)
  if(!choices.length){bag.length=0;return pickNext(event)}
  last=choices[Math.floor(random()*choices.length)]
  bag.splice(bag.indexOf(last),1)
  return last
 }
}
const pick=shufflePicker()

// Find the first audible syllable and level only the excerpt that will play.
export function excerpt(buffer){
 const rate=buffer.sampleRate,pcm=buffer.getChannelData(0)
 let start=0
 while(start<pcm.length&&Math.abs(pcm[start])<.025)start++
 start=Math.max(0,start-Math.floor(.04*rate))
 const end=Math.min(pcm.length,start+Math.floor(rate*3.5))
 let energy=0,peak=0
 for(let i=start;i<end;i++){
  peak=Math.max(peak,Math.abs(pcm[i]))
  energy+=pcm[i]*pcm[i]
 }
 const rms=Math.sqrt(energy/Math.max(1,end-start))
 return {buffer,start:start/rate,duration:(end-start)/rate,level:Math.min(.8,.34/peak,.059/rms)}
}
function unlock(){
 try{
  ctx??=new AudioContext()
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }catch{}
}
if(typeof document!=='undefined'){
 for(const event of ['pointerdown','keydown','touchend'])document.addEventListener(event,unlock,{passive:true})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopReaction()})
}
export function stopReaction(){
 generation++
 source?.stop()
 source=null
}
export function reactTo(event){
 if(!ctx||!clips[event]||document.hidden||muted())return
 const t=performance.now()
 if(t<until&&event!=='win')return
 stopReaction()
 const ticket=generation,name=pick(event)
 until=t+5500
 if(!buffers.has(name)&&buffers.size>=8)buffers.delete(buffers.keys().next().value)
 if(!buffers.has(name))buffers.set(name,fetch('/assets/reactions/'+name+'.mp3')
  .then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data)).then(excerpt))
 buffers.get(name).then(({buffer,start,duration,level})=>{
  if(generation!==ticket||document.hidden||performance.now()-t>1800||muted())return
  source=ctx.createBufferSource()
  const gain=ctx.createGain()
  gain.gain.value=level
  gain.gain.setTargetAtTime(0,ctx.currentTime+Math.max(0,duration-.14),.04)
  source.buffer=buffer;source.connect(gain);gain.connect(ctx.destination)
  source.start(0,start,duration)
 }).catch(()=>buffers.delete(name))
}
// Observe local outcomes, not polling frequency. The first snapshot is silent.
export function cue(game,prev,p){
 if(!prev||!p)return
 if(p.win&&!prev.win)return 'win'
 if(game==='fight'&&p.hp<prev.hp)return p.hp?'hit':'out'
 if(game==='kite'&&p.lives<prev.lives)return 'cut'
 if(game==='gilli'&&p.catches>prev.catches)return 'catch'
 if(p.wallet>prev.wallet)return 'shot'
 if(game==='kancha'&&p.until!==prev.until&&p.mine&&p.until)return 'miss'
 if(game==='gilli'&&p.missed&&!prev.missed)return 'miss'
 if(p.d>5&&p.rank>prev.rank)return 'overtaken'
 if(p.d>5&&p.rank<prev.rank)return game==='cycle'?'pass':'splash'
}
export function observer(game){
 let previous
 return state=>{
  const event=cue(game,previous,state)
  previous=state
  if(event)reactTo(event)
 }
}
