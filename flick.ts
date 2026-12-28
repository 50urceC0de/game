import * as T from "three";

// Dimensions in board units. Fingertip starts one marble radius behind the shot.
export function flickHand(scene:T.Scene) {
 const hand=new T.Group();
 scene.add(hand);
 const skin=new T.MeshStandardMaterial({color:0xbd714b,roughness:.78});
 const nail=new T.MeshStandardMaterial({color:0xf2b998,roughness:.46});
 const joint=new T.SphereGeometry(1,20,14);
 function oval(parent,mat,x,y,z,w,h,d){
   const m=new T.Mesh(joint,mat);
   m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);
   return m;
 }
 // A continuous tapered surface follows the knuckles down to the pad.
 function finger(parent,points:number[][]){
   const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)));
   const steps=points.length*5;
   const geo=new T.TubeGeometry(path,steps,1,12,false);
   const pos=geo.attributes.position,normal=geo.attributes.normal;
   for(let k=0;k<=steps;k++){
     const t=k/steps,base=path.getPointAt(t),u=t*(points.length-1);
     const j=Math.min(points.length-2,Math.floor(u));
     const r=T.MathUtils.lerp(points[j][3],points[j+1][3],u-j);
     for(let i=0;i<=12;i++){
       const n=k*13+i;
       pos.setXYZ(n,base.x+r*normal.getX(n),base.y+r*normal.getY(n),base.z+r*normal.getZ(n));
     }
   }
   geo.computeVertexNormals();
   parent.add(new T.Mesh(geo,skin));
   const [x,y,z,r]=points.at(-1)!;
   oval(parent,skin,x,y,z,r,r,r);
 }
 oval(hand,skin,.051,.096,.293,.117,.05,.092).rotation.z=.24;
 for(let i=0;i<4;i++){
   const x=.106-.046*i;
   oval(hand,skin,x,.12-i*.009,.257+i*.01,.034,.029,.048).rotation.z=.15;
 }
 // Planted thumb and three supporting fingers leave the centre finger free.
 finger(hand,[[.123,.112,.31,.055],[.191,.088,.273,.043],[.232,.039,.206,.035],[.248,.026,.158,.026]]);
 oval(hand,nail,.25,.049,.15,.019,.005,.024);
 finger(hand,[[.108,.115,.245,.036],[.129,.1,.177,.029],[.126,.05,.14,.025],[.115,.021,.143,.021]]);
 for(const side of [0,1]){
   const x=-.011-side*.045,z=.193+side*.052;
   finger(hand,[[x,.092,.29,.03],[x-.03,.079,z,.025],[x-.035,.036,z-.018,.021],[x-.022,.019,z+.009,.019]]);
 }
 const flick=new T.Group();hand.add(flick);flick.position.set(.042,.113,.242);
 finger(flick,[[0,0,0,.034],[-.018,-.008,-.069,.029],[-.038,-.046,-.123,.024],[-.042,-.079,-.187,.021]]);
 oval(flick,nail,-.042,-.056,-.178,.015,.004,.022).rotation.x=-.43;
 const meshes:T.Mesh[]=[];
 hand.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;meshes.push(o)}});
 return {
  pose(anchor,dir,bend,release){
    hand.visible=!!anchor&&release<1;
    if(!hand.visible)return;
    hand.position.set(anchor[0],release*.16,anchor[1]);
    hand.rotation.y=Math.PI+dir;
    flick.rotation.y=-.57*bend+.07*release;
    flick.rotation.x=.13*bend+.48*release;
  },
  dispose(){new Set(meshes.map(m=>m.geometry)).forEach(g=>g.dispose());skin.dispose();nail.dispose()}
 };
}
