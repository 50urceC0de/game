import * as T from 'three'
import {tvZone} from './tvHouse.js'
import {cartoon} from './tvCartoons.js'
export const stations=['Mohalla Samachar','Chand Ki Sair','Jadui Patang','Gully Cricket','Doordarshan','Shaktimaan','Alif Laila','Junior G','Shaka Laka Boom Boom','Choose your video']
const localChannel=stations.length-1
function broadcast(g,id,t){
 function rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function dot(c,x,y,r){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 function text(s,y,n){g.fillStyle='#fff5cf';g.font='bold '+n+'px Georgia';g.textAlign='center';g.fillText(s,200,y)}
 const saffron='#ffb43d',cream='#ffedc6',ink='#192045'
 rect(ink,0,0,400,300)
 if(id===0){
  rect('#225397',0,0,400,230)
  for(let i=0;i<6;i++)rect('#3771a6',0,38*i,400,2)
  dot('#4cc1ab',297,116,67)
  for(let j=0;j<5;j++)for(let k=0;k<9;k++){
   const a=t*.65+j*1.25+.3*Math.sin(k+j)
   if(Math.cos(a)>0)dot('#216283',297+Math.sin(a)*Math.sqrt(3500-(k-4)**2*180),116+13*(k-4),7)
  }
  rect('#871837',62,151,109,78);dot('#181a22',116,107,50);dot('#d58b58',116,113,42)
  for(const s of [-1,1])dot(ink,116+s*15,110,4)
  rect('#763632',106,130,20,4+Math.sin(t*19)*3)
  rect('#591826',0,222,400,78);text(stations[id],255,27)
  g.font='bold 16px monospace';g.fillText('MELA OPEN   •   KITE CONTEST TODAY   •   LOCAL NEWS',620-t*58%850,282)
 }else if(id===1){
  for(let i=0;i<60;i++)dot(cream,(i*73+400-t*16%400)%400,i*43%300,1+i%3)
  dot(cream,320,88,59);dot('#d6ba8e',305,70,14);dot('#d6ba8e',343,101,9)
  g.save();g.translate(40+t*49%310,186+45*Math.sin(t*2));g.rotate(-.35)
  rect(saffron,-51, -8,30+6*Math.sin(t*28),16);rect('#ef5132',-28,-22,52,44)
  dot(cream,19,0,22);dot('#3c80aa',18,0,11);g.restore()
  text(stations[id],273,23)
 }else if(id===2){
  rect('#ec8754',0,0,400,300);dot(cream,92,103,51)
  for(let i=0;i<14;i++)rect('#642e46',i*32,178+32*Math.sin(i*9),32,160)
  const x=206+109*Math.sin(t),y=93+39*Math.sin(2*t)
  g.beginPath();g.moveTo(53,223);g.quadraticCurveTo(x,214,x,y);g.strokeStyle=cream;g.stroke()
  g.save();g.translate(x,y);g.rotate(.785+.35*Math.cos(t));rect('#0c7c86',-28,-28,56,56);rect(saffron,-28,-28,28,28);g.restore()
  text(stations[id],276,23)
 }else if(id===3){
  rect('#769e50',0,0,400,300);rect('#e0af66',36,148,328,47)
  for(let i=0;i<3;i++)rect(cream,317+i*7,111,4,54)
  const u=t%3/3
  for(const x of [62,287]){
   rect('#1354a0',x-11,94,22,48);dot('#753c21',x,81,13)
   for(const s of [-1,1])rect(ink,x+s*8,140,6,26)
  }
  g.save();g.translate(280,106);g.rotate(.4+2.4*Math.exp(-120*(u-.55)**2));rect('#f8d383',-5,0,11,61);g.restore()
  dot('#ad1313',u<.55?65+360*u:263-620*(u-.55),u<.55?90+59*Math.sin(u*5):114-380*(u-.55),7)
  text(u>.55?'SIX!':stations[id],250,34)
 }else cartoon(g,id,t)
 for(let y=0;y<300;y+=4)rect('#00000024',0,y,400,1)
}
export function nearCharpai(p){
 return Math.hypot(Math.max(0,Math.abs(p.x-22.89)-.61),Math.max(0,Math.abs(p.z-8)-1.25))<1.13
}
export function seatPose(player,seat){
 const p=player.position,lying=seat==='lie',bed=seat!=='floor'
 const facing=Math.atan2(p.x-24.87,p.z-5.49)
 player.rotation.set(lying?1.19:0,lying?0:facing,0,'YXZ')
 p.y=lying?.477:bed?-.056:-.55
 for(const i of [2,4])player.children[i].rotation.x=lying?.38:1.52
 for(const i of [3,5])player.children[i].rotation.x=lying?.25:.86
}
export function seatCamera(camera,p,seat){
 // Keep the line of sight over one shoulder and inside the front wall.
 const cot=seat!=='floor',side=p.x>25?-1:1
 const x=cot?22.24:T.MathUtils.clamp(p.x+side*.86,22.25,27.75)
 const z=cot?10.45:Math.min(11.4,p.z+1.45)
 camera.position.set(x,cot?2.04:1.84,z)
 camera.lookAt(24.87,1.1,5.49)
}
// Screen and the two physical knobs occupy the front of the CRT cabinet.
export function tappedTV(camera,dx,dy,width,height){
 const ray=new T.Raycaster()
 camera.updateMatrixWorld()
 ray.setFromCamera(new T.Vector2(dx*2/width,-dy*2/height),camera)
 if(ray.ray.direction.z>=0)return false
 const hit=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,0,1),-5.492),new T.Vector3())
 return !!hit&&Math.abs(hit.x-25)<.98&&Math.abs(hit.y-1.32)<.67
}
export function television(scene,canvas){
 const g=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter
 const screen=new T.Mesh(new T.PlaneGeometry(1.39,1.043),new T.MeshBasicMaterial({map,toneMapped:false}))
 screen.userData.tv=true
 screen.position.set(24.87,1.32,5.492);scene.add(screen)
 const files=new Map(),video=document.createElement('video')
 video.onerror=()=>{if(video.hasAttribute('src'))error='Video unavailable. Choose another file'}
 video.playsInline=true;video.loop=true;video.volume=.65
 let started=null,channel=0,seat=null,origin=null,error='',last=-1,active=false
 const play=()=>video.play().catch(e=>{if(e.name!=='AbortError')error='Tap Play or choose another video'})
 function tune(i,file){
  if(!Number.isInteger(i)||i<0||i>=stations.length)return
  video.pause();video.removeAttribute('src');video.load()
  if(file&&i===localChannel){
   if(files.has(i))URL.revokeObjectURL(files.get(i))
   files.set(i,URL.createObjectURL(file))
  }
  channel=i;started=null;error='';last=-1
  if(files.has(i)){video.src=files.get(i);play()}
 }
 function pause(){active=false;video.pause()}
 return {
  snapshot:()=>({seat,origin,channel}),
  restore(p,data){
   if(!data||!tvZone(p.x,p.z))return
   if(data.channel!==localChannel)tune(data.channel)
   if(data.seat==='floor'||nearCharpai(p)&&['lie','bed'].includes(data.seat)){
    seat=data.seat;origin=data.origin
   }
  },
  get seated(){return !!seat},get seat(){return seat},
  status(p){
   const zone=tvZone(p.x,p.z)
   return zone?{zone,seated:!!seat,seat,bed:nearCharpai(p),channel,local:channel===localChannel,loaded:files.has(channel),error}:null
  },
  action(p,cmd,i,file){
   const zone=tvZone(p.x,p.z)
   if(!zone)return
   if(cmd==='stand'){
    if(origin){p.x=origin.x;p.z=origin.z}
    seat=origin=null
   }else if(cmd==='sit'&&!seat){
    seat='floor'
   }else if((cmd==='bed'||cmd==='lie')&&nearCharpai(p)){
    if(!origin)origin={x:p.x,z:p.z}
    seat=cmd;p.x=22.89;p.z=cmd==='lie'?7.14:8.7
   }else if(cmd==='play'){error='';play()}
   else if(cmd==='remote'||cmd==='tune'&&!seat&&zone==='tune')tune(i,file)
  },
  draw(now,p,camera,muted){
   const inside=!!tvZone(p.x,p.z)
   video.muted=muted||!inside||document.hidden
   if(!inside||document.hidden){if(active)pause()}
   else if(!active){active=true;if(files.has(channel))play()}
   if(seat)seatCamera(camera,p,seat)
   if(Math.hypot(p.x-25,p.z-8)>16||now-last<50&&last>=0)return
   last=now
   started??=now
   if(channel<localChannel)broadcast(g,channel,(now-started)/1000)
   else{
    g.fillStyle='#101324';g.fillRect(0,0,400,300)
    if(files.has(channel)&&video.readyState>=2){
     const scale=Math.min(400/video.videoWidth,300/video.videoHeight)
     const w=video.videoWidth*scale,h=video.videoHeight*scale
     g.drawImage(video,(400-w)/2,(300-h)/2,w,h)
    }else{
     g.fillStyle='#fff3bf';g.textAlign='center';g.font='bold 24px Georgia'
     g.fillText(stations[channel],200,137);g.font='16px system-ui'
     g.fillText(error||(files.has(channel)?'Loading…':'Select a video from your device'),200,176)
    }
   }
   map.needsUpdate=true
  },
  pause,dispose(){pause();video.removeAttribute('src');video.load();for(const url of files.values())URL.revokeObjectURL(url)}
 }
}
