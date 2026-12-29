import {thread,cutMotion} from './kiteThread.js'
import {pixelRatio} from './renderBudget'
import {character} from './arin'
import {resolveLook} from './gear'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {cord,terrace,rotateToward,tension} from './kite'
const V=(...a:number[])=>new T.Vector3(...a)
const group=(parent:any)=>{const g=new T.Group(); parent.add(g);return g}
function mesh(parent,geo,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z);return m
}
function stone(color){
 return new T.MeshStandardMaterial({color,roughness:.86})
}
function sky(scene){
 const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;
 float hash(vec2 p){return fract(sin(dot(mod(p,500.),vec2(71.7,25.3)))*4532.5);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec3 d=normalize(v);float h=max(d.y,0.);
 float r=distance(d,normalize(vec3(.56,.19,-1.)));
 vec3 col=mix(vec3(1.,.79,.63),vec3(.22,.55,.84),pow(smoothstep(.0,.85,h),.55));
 vec2 p=d.xz/max(.05,h)*vec2(1.4,3.5);
 float n=.52*noise(p)+.27*noise(p*2.1)+.14*noise(p*4.2)+.07*noise(p*9.);
 col=mix(col,vec3(1.,.94,.88),smoothstep(.51,.8,n)*smoothstep(.05,.38,h)*.67);
 col+=vec3(1.,.68,.33)*(.49*exp(-5.*r)+.45*exp(-24.*r));
 gl_FragColor=vec4(mix(col,vec3(1.,1.,.89),1.-smoothstep(.037,.041,r)),1.);}`})
 mesh(scene,new T.SphereGeometry(220,40,24),mat)
}
// Bake static architecture into one draw call. Vertex colour varies by facade.
function city(scene,n){
 let seed=846
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const parts:T.BufferGeometry[]=[]
 const cube=new T.BoxGeometry(), tube=new T.CylinderGeometry(.5,.5,1,16)
 function add(x,y,z,w,h,d,c,shape=cube,tilt=0){
   const g=shape.clone().scale(w,h,d).rotateZ(tilt).translate(x,y,z)
   const count=g.attributes.position.count,cols=new Float32Array(count*3)
   const color=new T.Color(c)
   for(let i=0;i<count;i++)color.toArray(cols,i*3)
   g.setAttribute('color',new T.BufferAttribute(cols,3));parts.push(g)
 }
 const pale=0xe8d8bd, dark=0x29333d
 const paint=[0xaac8c3,0xd7a982,0x9eb6c9,0xe5d6bb,0xd39586,0x88a8aa,0xd3b9a6]
 function house(x,y,z,w,d,near=false){
  const c=paint[Math.floor(rand()*paint.length)]
  add(x,y-8,z,w,16,d,c)
  add(x,y-.09,z,w+.23,.18,d+.23,pale)
  for(const k of [-1,1]){
   add(x+k*(w/2-.09),y+.24,z,.18,.48,d,c)
   add(x,y+.24,z+k*(d/2-.09),w,.48,.18,c)
  }
  if(z<-50)return
  for(let i=-1;i<=1;i++){
   const wx=x+i*w*.29
   add(wx,y-1.64,z+d/2,1.14,1.63,.12,dark)
   add(wx,y-1.62,z+d/2+.09,.065,1.65,.07,pale)
   add(wx,y-.78,z+d/2+.18,1.42,.1,.53,pale)
  }
  if(rand()<.56){
   const tx=x-w*.32
   add(tx,y+.89,z-1,1.5,1.73,1.5,dark,tube)
   for(let i=0;i<5;i++)add(tx,y+.24+i*.33,z-1,1.56,.074,1.56,0x41474c,tube)
   add(tx,y+1.8,z-1,.83,.14,.83,dark,tube)
   add(tx+.88,y+.6,z-1,.1,1.4,.1,pale,tube)
  }
  if(rand()<.42){
   // Cotton drying on a rooftop line
   for(const side of [-1,1])add(x+side*1.88,y+.84,z+2,.045,1.7,.045,dark)
   add(x,y+1.57,z+2,3.8,.025,.025,dark)
   for(let k=0;k<3;k++){
    const tint=[0xbc4945,0xf0e5bc,0x347899,0xebaa40][Math.floor(4*rand())]
    const fx=x-1.26+k*1.17
    add(fx,y+1.09,z+2,.94,.97,.045,tint)
    add(fx,y+.69,z+2,.94,.055,.068,pale)
   }
  }
  if(near||rand()<.55){
   add(x+w*.32,y+.63,z-.8,.07,1.24,.07,dark)
   add(x+w*.32,y+1.18,z-.8,1.04,.21,1.04,0xcac5bc,tube,-.78)
   add(x+w*.32-.38,y+1.55,z-.8,.06,1.1,.06,dark,tube,.76)
  }
  if(rand()<.32){
   add(x,y+1.65,z-1,.05,3.3,.05,dark)
   for(let i=0;i<3;i++)add(x,y+3-i*.24,z-1,1.25-i*.22,.04,.04,dark)
  }
 }
 for(let row=2;row<=10;row++)for(let j=-10;j<=10;j++){
   house(j*8+(row%2)*4,rand()*Math.min(row*1.6,7)-3,-row*8-2,6+rand()*1.9,6.6)
 }
 for(const sign of [-1,1])house(sign*14,-1,0,6,6,true)
 // Sandstone pavilion and flanking chhatris
 for(const [x,s] of [[-17,1],[-21,.44],[-13,.44]]){
   const col=0xb56a4a
   add(x,-1,-22,5*s,10,5*s,col)
   for(let k=-1;k<=1;k++){
    const dx=x+k*1.52*s
    add(dx,2.15,-22+2.51*s,1.03*s,1.65,.09,0x512f26)
    add(dx,2.95,-22+2.51*s,.517*s,.65,.07,0x512f26,new T.SphereGeometry(1,14,8))
    add(dx,1.23,-22+2.52*s,1.34*s,.13,.16,pale)
   }
   add(x,3.86,-22,5.17*s,.38,5.17*s,0x85412d)
   add(x,4,-22,5.7*s,.3,5.7*s,pale)
   for(let i=-2;i<=2;i++)add(x+i*s,4+1.1*s,-20*s-22*(1-s),.22*s,2.2*s,.22*s,col,tube)
   add(x,4+2.2*s,-22,5.6*s,.24,5.6*s,col)
   add(x,4+2.2*s,-22,2.47*s,2.8*s,2.47*s,pale,new T.SphereGeometry(1,24,12,0,Math.PI*2,0,Math.PI/2))
   add(x,4+5.4*s,-22,.16,1.6*s,.16,0xa47136,tube)
 }
 // Independent houses separated by alleys, each with its own roof finish.
 for(let i=0;i<n;i++){
   const [x,y,z]=terrace(i),w=3.45+.25*(i%3),d=3.05+.3*(i%2)
   const wall=paint[(i*3+2)%paint.length],trim=i%2?0xe6b994:pale
   add(x,y-5.1,z,w,10,d,wall)
   add(x,y-.09,z,w+.17,.18,d+.17,trim)
   for(const sign of [-1,1]){
     add(x+sign*(w/2-.07),y+.2,z,.14,.4,d,wall)
     add(x+sign*(w/2-.07),y+.42,z,.18,.055,d,trim)
     add(x+sign*.83,y-1.34,z+d/2,.82,1.55,.08,dark)
     add(x+sign*.83,y-1.34,z+d/2+.05,.055,1.55,.06,trim)
     add(x+sign*.83,y-.54,z+d/2+.12,1.04,.08,.32,trim)
   }
   add(x,y+.19,z-d/2,w,.38,.12,wall)
   for(let j=-4;j<=4;j++){
     add(x+j*w/9,y+.14,z+d/2,i%2?w/9:.17,.28,.13,wall)
     add(x+j*w/9,y+.002,z,.009,.004,d,0x967665)
   }
   add(x,y+.29,z+d/2,w,.06,.2,trim)
   for(let j=-3;j<=3;j++)add(x,y+.002,z+j*d/7,w,.004,.009,0x967665)
 }
 add(0,-1,8,24,2,6,0xba9982)
 add(0,.3,5,24,.6,.24,0xcf997d)
 add(0,.62,5,24,.07,.34,pale)
 const geo=mergeGeometries(parts)
 const tex=new T.DataTexture(new Uint8Array(128*128*4),128,128)
 for(let i=0;i<tex.image.data.length;i+=4){
   const v=205+rand()*50;tex.image.data.set([v,v,v,255],i)
 }
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(7,7);tex.needsUpdate=true
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter
 const mat=new T.MeshStandardMaterial({vertexColors:true,map:tex})
 // Vary the plaster finish in world space across long walls.
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 wallPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wallPos=position;')
  shader.fragmentShader='varying vec3 wallPos;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec2 coord=vec2(wallPos.x+wallPos.z,wallPos.y);
   float streak=texture2D(map,coord*vec2(.037,.004)).r;
   diffuseColor.rgb*=.42+.62*streak;`)
 }
 const block=mesh(scene,geo,mat);block.receiveShadow=true;block.castShadow=true
}
function oval(parent,material,x,y,z,w,h,d){
 const o=mesh(parent,new T.SphereGeometry(1,16,12),material,x,y,z)
 o.scale.set(w,h,d);return o
}
function limb(parent,material,a,b,r,end=r){
 const axis=b.clone().sub(a),mid=a.clone().lerp(b,.5)
 const obj=mesh(parent,new T.CylinderGeometry(end,r,axis.length(),12),material,mid.x,mid.y,mid.z)
 obj.quaternion.setFromUnitVectors(V(0,1,0),axis.normalize())
 return obj
}
function pilot(scene,[x,y,z],player,seat){
 const {player:g}=character(resolveLook(player.look,seat))
 scene.add(g);g.position.set(x,y,z)
 const arms=[g.children[3],g.children[5]]
 return (p,t)=>{
   g.rotation.y=-Math.atan2((p.xy[0]-500)*.06-x,(p.depth||280)*.11+z)
   arms.forEach((a,i)=>a.rotation.x=1.45+Math.sin(t*3+i*Math.PI)*(p.power>.5?.58:.14))
   g.visible=!p.left
 }
}
// Smooth cross-sections along each digit, from knuckle to nail.
function form(parent,material,sections){
 const pos=[],faces=[],n=16
 sections.forEach(([x,y,z,h,d],i)=>{
  for(let j=0;j<n;j++){
   const a=j*2*Math.PI/n
   pos.push(x,y+h*Math.cos(a),z+d*Math.sin(a))
   if(i){
    const b=(i-1)*n+j,c=(i-1)*n+(j+1)%n
    faces.push(b,c,b+n,c,c+n,b+n)
   }
  }
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(faces);g.computeVertexNormals()
 return mesh(parent,g,material)
}
function hand(camera,side){
 const root=group(camera),g=group(root)
 g.scale.set(-side,1,1)
 const skin=stone(0xce8557),warm=stone(0xdf9163),nail=stone(0xecab87)
 form(g,skin,[[-1.95,-.15,.22,.19,.2],[-.45,-.044,.084,.095,.106],[-.26,-.042,.069,.072,.085],[-.158,-.014,.025,.052,.06],[-.124,-.008,.017,.053,.058],[-.09,0,.006,.064,.052],[-.056,.003,0,.066,.049],[-.021,.005,0,.052,.038],[-.007,.004,0,.003,.003]])
 const fingers=[]
 for(let i=0;i<4;i++){
   const f=group(g);f.position.set(-.052-i*.009,.047-i*.03,-.012)
   const l=1-i*.077
   f.scale.set(l,l,l)
   form(f,warm,[[-.034,0,0,.009,.016],[0,0,0,.018,.027],[.042,0,0,.018,.025],[.061,-.004,.008,.016,.023],[.07,-.01,.019,.011,.013],[.071,-.011,.019,.001,.001]])
   oval(f,skin,.052,-.014,.035,.019,.016,.024).rotation.x=.4
   oval(f,nail,.052,-.011,.056,.011,.009,.0028)
   fingers.push(f)
 }
 const thumb=group(g)
 thumb.position.set(-.09,.017,.036)
 form(thumb,warm,[[-.038,-.014,-.009,.01,.01],[-.013,-.006,0,.034,.022],[.014,.009,.002,.031,.024],[.056,.018,.007,.021,.02],[.084,.024,.005,.019,.018],[.102,.027,.002,.015,.015],[.111,.027,0,.002,.002]])
 oval(thumb,nail,.09,.031,.021,.014,.01,.003).rotation.z=.19
 for(const offset of [0,.008]){
   limb(g,stone(side===1?0x253b50:0xae2d1b),V(-.17+offset,-.017,.028),V(-.164+offset,-.016,.026),.064)
 }
 const pinch=group(g);pinch.position.set(.008,.038,.037)
 return {root,pinch,pose(open){
    fingers.forEach((f,i)=>{f.rotation.z=-open*(.18+i*.18);f.rotation.y=open*.45})
    thumb.rotation.z=.24*open
 }}
}
function patang(scene,color){
 const g=group(scene)
 const verts=[],cols=[]
 const paper=new T.Color(color),ivory=new T.Color(0xffeac5)
 for(let i=0;i<4;i++){
  const points=[[0,1.4],[1.24,.07],[0,-1.23],[-1.24,.07]]
  verts.push(0,0,.23,...points[i],0,...points[(i+1)%4],0)
  for(let j=0;j<3;j++)cols.push(...(i===2?ivory:paper).toArray())
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.computeVertexNormals()
 mesh(g,geo,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,emissive:color,emissiveIntensity:.21}))
 const bamboo=stone(0x633524)
 limb(g,bamboo,V(0,-1.24,.155),V(0,1.4,.155),.018)
 mesh(g,new T.TubeGeometry(new T.QuadraticBezierCurve3(V(-1.24,.07,0),V(0,1.1,.39),V(1.24,.07,0)),16,.018,5),bamboo)
 const tail=mesh(g,new T.ConeGeometry(.29,.54,3),stone(color),0,-1.43,0)
 tail.rotation.y=Math.PI;tail.name="tassel"
 return g
}
export function arena(canvas,s,colors){
 const mobile=matchMedia('(pointer:coarse)').matches
 const renderer=new T.WebGLRenderer({canvas,antialias:!mobile,alpha:false,powerPreference:'high-performance'})
 renderer.setPixelRatio(pixelRatio(mobile?1.25:1.65))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,2,.025,280)
 scene.add(camera)
 scene.fog=new T.FogExp2(0xffdac3,.012)
 scene.add(new T.HemisphereLight(0xfff3e6,0xcbafae,1.78))
 const sun=new T.DirectionalLight(0xffdfb1,2.5)
 sun.position.set(16,21,8);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-19,right:19,top:19,bottom:-19,far:70})
 sun.shadow.mapSize.setScalar(mobile?512:1024);sun.shadow.normalBias=.026
 scene.add(sun)
 sky(scene);city(scene,s.players.some(p=>p.roof!=null)?10:s.n)
 const hands=[hand(camera,-1),hand(camera,1)],bridge=thread(scene,0xfff3df),end=thread(scene,0xfff3df),sever=cutMotion(scene)
 const units=s.players.map((p,i)=>({
  pilot:i===s.seat?null:pilot(scene,terrace(p.roof??i),p,i),
  slack:0,tension:0,heading:null,initial:true,kite:patang(scene,colors[i]),string:thread(scene,i===s.seat?0xfffdf1:colors[i])
 }))
 const fallen=patang(scene,0xec773b)
 const aim=V()
 let width=0,height=0,last=0
 function paint(state,gesture){
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h)return
   if(width!==w||height!==h){
    width=w;height=h;camera.aspect=w/h;renderer.setSize(w,h,false)
   }
   const me=state.players[s.seat],t=performance.now()/1000
   const dt=Math.min(.07,t-last),mix=last?1-Math.exp(-dt*19):1
   last=t
   const cut=state.cut,fall=sever(cut?.crossing?cut:null,t,state.tick)
   fallen.visible=!!fall
   const followCut=fall&&cut.index===s.seat&&fall.age<1.3
   aim.lerp(V(...(followCut?cut.world:cord(me,s.seat,s.n)[2])),mix)
   const target=aim.toArray()
   camera.fov=Math.max(52,2*Math.atan(.92/camera.aspect)*180/Math.PI)
   camera.updateProjectionMatrix()
   const distance=s.n>4?12.8:10
   const yaw=Math.atan2(target[0],distance-target[2]),pitch=Math.atan2(target[1]-2.66,Math.hypot(distance-target[2],target[0]))
   camera.position.set(.6*Math.sin(yaw),2.66+.027*Math.sin(t*2),distance)
   camera.rotation.set(Math.max(.025+.28*pitch,pitch-.31),-.24*yaw,0,'YXZ')
   if(me.roof!=null){
    const [rx,ry,rz]=terrace(me.roof)
    camera.position.set(rx,ry+1.75+.027*Math.sin(t*2),rz+.65)
    camera.lookAt(target[0],target[1],target[2])
   }
   const since=(performance.now()-gesture.at)/1000
   const pulling=gesture.sign>=1
   const tug=pulling?Math.min(1,since/.095)*Math.max(0,1-(since-.095)/.42):0
   const pulse=pulling?tug:Math.sin(Math.PI*Math.min(1,since/.51))*gesture.sign
   const taut=tension(me,state.tick)
   const scale=Math.tan(camera.fov*Math.PI/360)*.84
   hands.forEach(({root,pose},i)=>{
    const sign=i?1:-1,active=Number(gesture.swap)===i
    root.visible=!me.out||!!followCut
    root.scale.setScalar(scale*1.52)
    root.position.set(sign*scale*(.29+(active?.28:-.13)*pulse),
     scale*(-.79-i*.045-(active?.095:-.12)*pulse+.016*Math.sin(t*3+i)), -.84+(active?.066:-.05)*pulse+(i?-.025:.115)*tug)
    root.rotation.z=sign*(.09+.19*pulse)
    pose(pulling?Math.max(tug,taut*.65):active?0:Math.abs(pulse))
   })
   camera.updateMatrixWorld()
   const [left,right]=hands.map(h=>h.pinch.getWorldPosition(V()))
   const first=left,second=right
   const grip=!me.out||followCut
   bridge(grip?first:null,second,t,.4+(me.slack||0)*2,0,1,taut)
   end(grip?second:null,second.clone().add(V(.045*Math.sin(t*6),-.45,.02)),t,.3)
   units.forEach(({pilot,kite,string},i)=>{
    const p=state.players[i]
    pilot?.(p,t)
    const unit=units[i]
    kite.visible=!p.out&&!(fall&&cut.index===i&&fall.age<1.25)
    if(!kite.visible){unit.initial=true;string();return}
    const pts=cord(p,i,s.n).map(v=>V(...v))
    const alpha=unit.initial?1:mix
    if(unit.initial)unit.heading=null
    unit.initial=false
    kite.position.lerp(pts[2],alpha)
    unit.slack+=((p.slack||0)-unit.slack)*alpha
    const heading=p.heading??(i%2?-1:1)
    unit.heading??=heading
    unit.heading=p.manual?rotateToward(unit.heading,heading,dt):unit.heading+(heading-unit.heading)*alpha
    unit.tension+=(tension(p,state.tick)-unit.tension)*(1-Math.exp(-dt*36))
    kite.getObjectByName('tassel').rotation.z=.32*Math.sin(t*11+i)
    kite.rotation.set(.2+.12*Math.sin(t*4+i),-.28*Math.sin(t*3+i),-unit.heading,'ZXY')
    if(i===s.seat){
      pts[0]=first
    }
    string(pts[0],kite.position,t,unit.slack,i,1,unit.tension)
   })
   if(fall){
    const {age}=fall
    const a=cut.index===s.seat?first:V(...cut.origin)
    fallen.position.copy(V(...cut.world)).add(V(age*2.1+Math.sin(age*5)*.55,-age*age*4.3,age))
    fallen.rotation.set(age*3,age*1.4,age*4)
    fall.draw(a,V(...cut.crossing),fallen.position)
   }
   renderer.render(scene,camera)
 }
 return {paint,dispose(){
   scene.traverse((o:any)=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()})
   sun.shadow.dispose();renderer.dispose()
 }}
}
