// Character-specific palettes and silhouettes based on the eight supplied models.
// Mesh coordinates are in millimetres, with the same pivots as the two original rigs.
const palettes=[
 [0xefa474,0x201c36,0x7636cf,0x251f35,0x36e4df],
 [0xc8784a,0x525236,0x26262c,0x826e54,0xd3b471],
 [0xf4ad78,0xfaf6de,0xe63838,0x385981,0x197b88],
 [0xe59160,0x24202c,0x302735,0x384d73,0xee4840],
 [0xcb7b50,0x252739,0x252739,0x242532,0xc89049],
 [0xd58656,0x191c25,0x222630,0x1d2029,0xf6c422],
 [0xe59b6d,0x191b2e,0x202139,0x202337,0x31cfff],
 [0xd68a61,0x292634,0x292634,0x354964,0xd9ac73]
]
const dark=0x211b24,white=0xffffff
export function cartoon(id){
 const [skin,top,sleeve,pants,trim]=palettes[id-6]
 const parts={head:[],body:[]}
 let part=parts.head
 // Closed horizontal rings. Split the front from the back for the face and shirt
 // artwork, leaving a solid tint on the reverse instead of mirroring a face.
 function rings(color,rows,n=12,print=0,roll=0){
  const pivot=rows[Math.floor(rows.length/2)]
  for(let side=0;side<(print?2:1);side++){
   const v=[],f=[],uv=[],steps=print?n/2:n
   for(const [y,w,d,x=0,z=0] of rows){
    for(let i=0;i<=steps;i++){
     const a=(i+side*steps)*2*Math.PI/n-Math.PI/2
     const dx=Math.sin(a)*w,dz=Math.cos(a)*d
     const u=x+dx-pivot[3],h=y-pivot[0]
     v.push(roll?pivot[3]+u*Math.cos(roll)-h*Math.sin(roll):x+dx,
            roll?pivot[0]+h*Math.cos(roll)+u*Math.sin(roll):y,z+dz)
     if(print&&!side){
      const t=print===1?(1810-y)/416:(1370-y)/580
      uv.push((.5+dx/(print===1?340:438))*1024,1024-(print-1+Math.max(.01,Math.min(.99,t)))*512)
     }
     const k=v.length/3-1
     if(i&&k>steps)f.push(k-steps-2,k-steps-1,k,k-steps-2,k,k-1)
    }
   }
   part.push([uv.length?white:color,v,f,uv.length?uv:null])
  }
 }
 function oval(c,x,y,z,w,h,d,roll=0,n=10){
  const rows=[]
  for(let i=0;i<=6;i++){
   const t=i*Math.PI/6
   rows.push([y-h*Math.cos(t),w*Math.sin(t),d*Math.sin(t),x,z])
  }
  rings(c,rows,n,0,roll)
 }
 const sides=[-1,1]
 // Chin height and half widths at chin, jaw, cheeks and temples.
 const [chin,tip,jaw,cheek,temple]=[
  [1392,46,94,143,155], [1402,72,124,150,160],
  [1418,53,107,149,155], [1396,70,130,166,170],
  [1379,91,153,165,157], [1395,59,115,146,155],
  [1410,68,109,137,146], [1399,57,110,145,161]
 ][id-6]
 const wide=temple/158
 rings(skin,[[chin,0,0],[chin+12,tip,85],[1448,jaw,117],[1500,cheek,139],
  [1570,temple,149],[1640,temple,147],[1710,145,131],[1760,94,93],[1790,0,0]],32,1)
 const hair=id===10?0x221e23:0x251c25,lock=0x382932
 oval(hair,0,1650,-67,174,158,120,0,16)
 for(const s of sides){
  oval(skin,s*158*wide,1560,0,34,49,32)
  oval(0xb9614a,s*172*wide,1559,22,14,27,11)
  oval(hair,s*147*wide,1652,0,25,82,78,s*.14)
 }
 oval(hair,0,1730,0,182,92,151,0,18)
 // Layer the locks in depth so the front and profile have the same silhouette.
 if(id===13){
  for(let i=0;i<23;i++){
   const a=i*2.4,x=159*Math.sin(a)
   oval(i%3?hair:lock,x,1783-79*(x/160)**2+22*Math.cos(a*3),83+48*Math.cos(a),47,58,60,a,14)
  }
 }else if(id===9){
  for(let i=-3;i<=3;i++){
   oval(i%2?hair:lock,i*44,1776-8*i*i,74-9*Math.abs(i),58,86,86,-.72-i*.08)
  }
  oval(lock,-109,1717,94,101,40,49,.85)
  oval(hair,-141,1671,78,84,39,58,1.08)
 }else if(id===11){
  for(let i=0;i<6;i++)oval(i%2?hair:lock,-101+i*26,1743+i*8,93,111-i*6,33,62,.56-i*.11)
  oval(hair,99,1741,53,65,47,83,-.34)
 }else if(id===8){
  for(let i=0;i<7;i++)oval(i%2?hair:lock,79-i*28,1693+14*i,122-i*8,105-i*7,40,43,-.57+i*.034)
  oval(hair,-121,1701,77,44,112,61,-.44)
 }else if(id===12){
  for(let i=0;i<6;i++)oval(i%2?lock:hair,-74+28*i,1686+i*18,117-i*9,110-i*9,36,52,.35+i*.05)
  oval(hair,113,1714,63,56,83,54,.64)
 }else if(id===6){
  for(let i=0;i<7;i++){
   oval(i%2?lock:hair,-125+39*i,1750+48*Math.sin(i*.58),93-7*i,84,69,72,.37+i*.18)
  }
  oval(hair,-115,1717,106,104,46,53,.54)
 }else if(id===10){
  for(let i=0;i<6;i++)oval(i%2?hair:lock,-20+6*i,1727+i*15,108-i*14,156-4*i,35,56,.24)
 }else{
  for(let i=0;i<5;i++)oval(i%2?lock:hair,-64+29*i,1738+i*14,85-i*15,128-i*9,47,70,.28-i*.07)
 }
 if(id===7){
  oval(dark,0,1730,140,48,16,12)
  for(const s of sides){
   oval(0x524c55,s*73,1739,131,85,52,33,-s*.12)
   oval(0x273443,s*73,1739,151,68,40,24,-s*.12)
   oval(0xa5cee0,s*73-12,1753,173,28,6,4,.22)
  }
 }
 if(id===12)for(const s of sides){
  oval(0x111829,s*184,1580,0,43,80,68)
  oval(trim,s*189,1580,11,42,66,62)
  oval(0x232640,s*201,1580,10,37,57,57)
  oval(dark,s*147,1714,-17,20,126,23,s*.43)
 }
 part=parts.body
 rings(skin,[[1290,78,74],[1470,74,69]])
 rings(top,[[796,0,0],[797,161,99],[848,176,110],[1040,166,105],[1200,201,117],[1280,202,103],[1326,152,92],[1366,70,69],[1367,0,0]],16,2)
 rings(pants,[[745,0,0],[753,157,89],[836,167,103],[852,0,0]])
 rings(top,[[811,174,110],[852,180,113]])
 if([6,8,9,12].includes(id)){
  oval(sleeve,0,1326,-54,190,94,121)
  for(const s of sides){
   oval(sleeve,86*s,1320,41,96,54,81,.34*s)
   oval(white,44*s,1267,112,5,60,5,.09*s)
  }
 }
 if(id===7)for(const s of sides){
  oval(0x303321,134*s,1186,76,32,156,34,-s*.15)
  oval(0x686542,81*s,944,101,78,73,29)
  oval(0x282821,81*s,980,132,63,12,6)
 }
 if(id===11)for(const s of sides){
  oval(dark,102*s,1315,93,61,65,42)
  oval(trim,102*s,1315,121,44,47,23)
  oval(dark,102*s,1315,130,37,39,22)
 }
 for(const s of sides){
  part=parts['arm'+s]=[]
  const cloth=id===8?(s<0?0x1658be:0xffb024):id===6?top:sleeve
  const arm=(c,rows)=>rings(c,rows.map(([y,w,d,x])=>[y,w,d,x*s]))
  arm(id===13?skin:cloth,[[1009,0,0,248],[1010,58,63,248],[1150,67,73,234],[1248,73,81,212],[1294,58,63,199],[1320,0,0,179]])
  arm(id===13?skin:cloth,[[813,47,50,263],[888,56,61,263],[991,61,65,250],[1036,56,62,247]])
  if(id===13)arm(top,[[1091,0,0,244],[1093,79,82,244],[1240,83,84,212],[1300,62,63,200],[1324,0,0,180]])
  else arm(trim,[[816,52,54,264],[846,55,59,264]])
  oval(skin,262*s,781,7,49,77,52)
  oval(skin,228*s,788,41,21,42,22,s*.38)
  part=parts['leg'+s]=[]
  const leg=(c,rows)=>rings(c,rows.map(([y,w,d,x,z])=>[y,w,d,x*s,z||0]))
  leg(pants,[[429,0,0,122],[430,73,75,122],[558,82,85,116],[742,93,98,98],[803,85,90,93],[827,0,0,90]])
  leg(pants,[[104,70,71,145],[223,68,73,141],[400,75,79,124],[430,73,76,120],[430,0,0,120]])
  leg(id===7?0x513a32:dark,[[16,80,146,145,53],[68,86,143,145,52],[130,72,78,145],[140,0,0,145]])
  leg(0xf8eddd,[[0,0,0,145,53],[1,84,150,145,53],[30,86,151,145,53]])
  oval(trim,s*145,60,193,54,11,7)
  for(const y of [93,107])oval(white,s*145,y,195-y*.69,49,6,11)
  if(id===7||id===6)oval(top,s*186,599,21,28,93,67)
  if(id===11||id===12)leg(trim,[[147,74,76,145],[169,74,77,144]])
 }
 return parts
}
