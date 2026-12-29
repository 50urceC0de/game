export function floorAt(x,z){
 if(Math.abs(x-34)<9.5&&z>-43.5&&z<-26)return 4
 if(Math.abs(x-34)<1.75&&z>=-26&&z<-18)return (-18-z)*.5
 if(Math.abs(x-34)<5&&Math.abs(z-34)<1.4)return .32
 return .08
}
export const range=6
export function nearby(a,b){
 const y=p=>floorAt(p.x,p.z)+(p.j||0)
 return Math.hypot(a.x-b.x,a.z-b.z,y(a)-y(b))<range
}
