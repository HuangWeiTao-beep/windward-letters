import {ground,landAt,clamp,LIMIT,dist,TAU,race,bearing} from './world.js'
const {sin,cos,abs,max,min,floor,hypot,sqrt}=Math

// Keep the same jittered vertices and diagonal as the terrain that was drawn.
// At most nine cells have to be checked, even on the largest island.
export function useSurface(i,g,r,s,n){
 const a=g.attributes.position.array,index=g.index.array,stride=n+1
 // A coarse upper envelope for the flying whale. Each point conservatively
 // covers its grid cell and the width of an adjacent terrain triangle.
 const high=new Map()
 for(let j=0;j<a.length;j+=3)if(a[j+1]>17){
    const x=floor(a[j]/5),z=floor(a[j+2]/5),key=x*512+z
    if(!high.has(key)||high.get(key).top<a[j+1])high.set(key,{x:i.x+5*x+2.5,z:i.z+5*z+2.5,top:a[j+1],r:4+2*s})
 }
 i.ridges=[...high.values()]
 const diagonal=new Uint8Array(n*n)
 for(let j=0;j<index.length;j+=6){
   const v=index[j+3],flip=index[j]>index[j+1],base=flip?v-1-stride:v
   diagonal[floor(base/stride)*n+base%stride]=flip?2:1
 }
 const tri=(x,z,u,v,w)=>{
    const ax=a[u],az=a[u+2],dx=x-ax,dz=z-az,bx=a[v]-ax,bz=a[v+2]-az,cx=a[w]-ax,cz=a[w+2]-az
    const det=bx*cz-bz*cx,b=(dx*cz-dz*cx)/det,c=(dz*bx-dx*bz)/det
    return b>=-.00001&&c>=-.00001&&b+c<=1.00001?a[u+1]*(1-b-c)+a[v+1]*b+a[w+1]*c:null
 }
 i.surface=(x,z)=>{
    let X=(x+r)/s,Z=(z+r)/s,m=floor(X),l=floor(Z),ns=stride*3
    for(let j=max(0,floor(Z-.22));j<=min(n-1,floor(Z+.22));j++){
      for(let k=max(0,floor(X-.22));k<=min(n-1,floor(X+.22));k++){
        let d=diagonal[j*n+k];if(!d)continue
        let u=3*(j*stride+k),v=u+ns
        let y=d===1?(tri(x,z,u,v,v+3)??tri(x,z,u,v+3,u+3)):(tri(x,z,u+3,u,v)??tri(x,z,v+3,u+3,v))
        if(y!==null)return y
      }
    }
    return null
 }
}
export function floorAt(x,z){
 const island=landAt(x,z,6)
 let y=island?(island.surface?.(x-island.x,z-island.z)??ground(x,z)):-5
 if(x>=-17.4&&x<=-12.6&&z>=50.65&&z<=73.69)y=max(y,1.213)
 return y
}
export const BODY=.525,HEAD=2.19
const EMPTY=[],cell=(x,z)=>floor(x/6)*512+floor(z/6)
function signed(o,x,z){
 const ax=x-o.x,az=z-o.z
 if(o.round)return sqrt(ax*ax+az*az)-o.w
 const u=abs(ax*o.c-az*o.s)-o.w,v=abs(ax*o.s+az*o.c)-o.d
 return u>0&&v>0?sqrt(u*u+v*v):max(u,v)
}
function surface(o,x,z,margin=.12){
 if(o.slope)return o.top-o.slope*min(o.w,abs((x-o.x)*o.c-(z-o.z)*o.s))
 if(o.taper>0){
    const d=max(0,hypot(x-o.x,z-o.z)-margin)
    return o.bottom+(o.top-o.bottom)*clamp((o.w-d)/o.taper,0,1)
 }
 if(o.dome){
    const f=(max(0,hypot(x-o.x,z-o.z)-margin)/o.w)**2
    return o.top-o.dome*(1-sqrt(max(0,1-f)))
 }
 return o.top
}
function radiusAt(o,feet,head){
 if(o.taper)return o.w-o.taper*clamp(((o.taper>0?feet:head)-o.bottom)/(o.top-o.bottom),0,1)
 if(o.dome){
    let m=o.top-o.dome,f=max(0,m-head,feet-m)/o.dome
    return o.w*sqrt(max(0,1-f*f))
 }
 return o.w
}
// Signed horizontal clearance from an upright capsule's centre to a solid.
// Narrowing the cross section near rounded tops lets the player step off a rock.
function gap(o,x,z,feet,head){
 if(!o.round)return signed(o,x,z)
 return sqrt((x-o.x)**2+(z-o.z)**2)-radiusAt(o,feet,head)
}
function pushOut(p,o,penetration,dx,dz){
 const x=p.x-o.x,z=p.z-o.z
 if(o.round){
   let d=sqrt(x*x+z*z),nx=x,nz=z
   if(d<1e-6){nx=-dx;nz=-dz;d=hypot(dx,dz);if(d<1e-6){nx=1;d=1}}
   p.x+=nx*penetration/d;p.z+=nz*penetration/d
 }else{
   let u=x*o.c-z*o.s,v=x*o.s+z*o.c
   let nx=u-clamp(u,-o.w,o.w),nz=v-clamp(v,-o.d,o.d),d=sqrt(nx*nx+nz*nz)
   if(d<1e-6){
     if(abs(u)-o.w>abs(v)-o.d){nx=u<0?-1:1;nz=0}
     else{nx=0;nz=v<0?-1:1}
     d=1
   }
   p.x+=(nx*o.c+nz*o.s)*penetration/d
   p.z+=(nz*o.c-nx*o.s)*penetration/d
 }
}
const floats=race.map(({x,z},i)=>{
   const yaw=bearing(race[max(0,i-1)],race[min(race.length-1,i+1)])
   return [-7.48,7.48].flatMap(d=>{
     const post={x:x+d*cos(yaw),z:z+d*sin(yaw),round:true,tag:'buoy'}
     return [{...post,bottom:-.63,top:2.06,w:.77},{...post,bottom:2.06,top:4.87,w:.165}]
   })
})
export class Solids{
 constructor(){this.cells=new Map();this.all=[];this.tall=[]}
 // The terrain is immutable. Each save/session has one additional moving
 // layer, so an anchored boat never becomes an obstacle to its own sailing.
 session(){
    const local=Object.create(this)
    local.gates(0)
    return local
 }
 gates(i){
    if(this.gateIndex===i)return
    this.gateIndex=i
    this.pylons=i?floats.slice(i,i+3).flat():floats[0]
 }
 atBuoy(x,z){
    if(!this.pylons)return false
    for(let j=0;j<this.pylons.length;j+=2)if(abs(this.pylons[j].x-x)<7&&abs(this.pylons[j].z-z)<7)return true
    return false
 }
 anchor(b){
    if(!b){this.moored=null;return}
    const old=this.moored
    if(old&&old.x===b.x&&old.z===b.z&&old.yaw===b.yaw)return
    const shapes=[],ca=cos(b.yaw),sa=sin(b.yaw)
    const post=(x,z,w,bottom,top,tag)=>shapes.push({
        round:true,parked:true,x:b.x+ca*x-sa*z,z:b.z+sa*x+ca*z,w,top,bottom,tag
    })
    for(const [z,w] of hull)post(0,z,w,-.82,z<-2.4?1.44:z>1.8?1.08:1.025,'hull')
    post(0,-.66,.255,.58,6.83,'mast')
    post(0,-3.5,.22,.44,2.16,'prow')
    post(-.72,1.79,.41,.78,1.82,'gear')
    post(-.92,2.03,.19,.77,2.53,'lamp')
    // Five overlapping curved sections follow the idle boom and mainsail.
    for(let j=1;j<=5;j++){
       const a=j/5,u=-3.43*a,v=-.31*sin(Math.PI*a)
       post(.852*u-.522*v,-.66+.522*u+.852*v,.47,1.52+.25*a,6.42-a*3.73,'sail')
    }
    this.moored={x:b.x,z:b.z,yaw:b.yaw,shapes}
 }
 near(x,z){
    const items=this.cells.get(cell(x,z))||EMPTY,b=this.moored
    let set=b&&abs(x-b.x)<7&&abs(z-b.z)<7?items.concat(b.shapes):items
    if(this.away?.size){
      if(set.some(o=>o.person!==undefined&&this.away.has(o.person)))set=set.filter(o=>!this.away.has(o.person))
      if(abs(x-18.5)<14&&abs(z-34)<10)set=set.concat(this.visitors)
    }
    return this.atBuoy(x,z)?set.concat(this.pylons):set
 }
 add(o){
   const e=(o.round?o.w:hypot(o.w,o.d))+2
   this.all.push(o)
   if(o.top>17)this.tall.push({x:o.x,z:o.z,top:o.top,r:e-2})
   for(let x=floor((o.x-e)/6);x<=floor((o.x+e)/6);x++)
    for(let z=floor((o.z-e)/6);z<=floor((o.z+e)/6);z++){
      const k=512*x+z
      if(!this.cells.has(k))this.cells.set(k,[])
      this.cells.get(k).push(o)
    }
   return o
 }
 forIsland(i){
   const box=(x,z,width,depth,bottom,top,rot=0,tag='wall',slope=0)=>this.add({x:i.x+x,z:i.z+z,w:width*.5,d:depth*.5,top,bottom,c:cos(rot),s:sin(rot),tag,slope})
   const round=(x,z,r,bottom,top,tag='post',rt=r,dome=0)=>this.add({x:i.x+x,z:i.z+z,w:r,top,bottom,round:true,tag,taper:r-rt,dome})
   const beam=(x,z,X,Z,w,bottom,top,tag)=>box((x+X)*.5,(z+Z)*.5,hypot(x-X,z-Z)+w,w,bottom,top,Math.atan2(z-Z,X-x),tag)
   const crown=(x,y,z,r,h,tag='leaves')=>round(x,z,r,y-h,y+h,tag,r,h)
   return {box,round,beam,crown}
 }
 blocked(x,z,y,h,r,filter){
    for(const o of this.near(x,z)){
       if(o.top<=y||o.bottom>=y+h||filter&&!filter(o))continue
       if(gap(o,x,z,y,y+h)<r&&surface(o,x,z,r*.73)>y)return o
    }
    return null
 }
 // Resolve intersections repeatedly so two adjoining walls form a corner.
 slide(p,dx,dz,r=BODY,h=HEAD,step=.44,boat){
   let moved=false
   const y=p.y
   for(let pass=0;pass<5;pass++){
     let hit=false
     for(const o of this.near(p.x,p.z)){
        if(y+step>=o.top||y+h<=o.bottom)continue
        const gapX=gap(o,p.x,p.z,y,y+h)
        if(gapX>=r||surface(o,p.x,p.z,r*.73)<=y+step)continue
        pushOut(p,o,r-gapX+.0005,dx,dz)
        hit=true
     }
     if(!this.moored&&boat&&y<1.24&&abs(boat.x-p.x)<6&&abs(boat.z-p.z)<6){
       const c=cos(boat.yaw),s=sin(boat.yaw)
       for(const [z,w] of hull){
         const o={round:true,x:boat.x-s*z,z:boat.z+c*z}
         const d=hypot(p.x-o.x,p.z-o.z)
         if(d<w+r){pushOut(p,o,w+r-d+.001,dx,dz);hit=true}
       }
     }
     if(!hit)break
     moved=true
   }
   return moved
 }
 support(x,z,at,r=.36){
    let base=floorAt(x,z)
    for(const o of this.near(x,z)){
       if(o.top<=base||o.bottom>at||signed(o,x,z)>r)continue
       const top=surface(o,x,z,r)
       if(top<=at+.001)base=max(base,top)
    }
    return base
 }
 ceiling(x,z,y,end,r=BODY){
    let h=end
    for(const o of this.near(x,z)){
       if(o.bottom>=y-.01&&o.bottom<h&&signed(o,x,z)<r)h=o.bottom
    }
    return h
 }
 highest(x,z,pad=0){
    let h=max(0,floorAt(x,z))
    for(const o of this.near(x,z))if(o.top>h&&signed(o,x,z)<pad)h=o.top
    return h
 }
 // Walk the camera boom in world space, allowing it to pass under a bridge.
 boom(p,dx,dy,dz,limit=1){
    const length=hypot(dx,dy,dz)
    const n=max(4,Math.ceil(length*limit/.16))
    for(let i=1;i<=n;i++){
      const f=limit*i/n,x=p.x+dx*f,y=p.y+dy*f,z=p.z+dz*f
      if(y<.36||floorAt(x,z)>y-.22||this.blocked(x,z,y-.16,.32,.19,o=>!o.parked))
         return max(.025,(i-1.2)*limit/n)
    }
    return limit
 }
}
// Six waterline sections, plus the raised tip and the overhanging sail.
// Positive local Z is aft. Rotation follows the same convention as createBoat.
export const hull=[[-2.76,.51],[-2.02,.97],[-1.12,1.23],[0,1.42],[1.19,1.38],[2.12,1.053]]
const keel=[[-3.84,.23,.88],[-2.82,.53,-.08],[-2.13,.94,-.28],[-1.1,1.25,-.42],[0,1.42,-.45],[1.25,1.38,-.39],[2.24,1.07,-.2]]
export function boatClear(world,x,z,a){
 const filter=world.moored?o=>!o.parked:undefined
 if(abs(x)>LIMIT||abs(z)>LIMIT)return false
 const c=cos(a),s=sin(a)
 if(!world.atBuoy(x,z)&&!landAt(x,z,12)&&!(x>-23&&x< -7&&z>45&&z<81))return true
 for(let [i,r,draft] of keel){
   const X=x-i*s,Z=z+i*c
   if(floorAt(X,Z)>draft||world.blocked(X,Z,draft,2.13-draft,r,filter))return false
   if(r>.5){
      let l=c*r*.8,k=s*r*.8
      if(floorAt(X+l,Z+k)>draft+.15||floorAt(X-l,Z-k)>draft+.15)return false
   }
 }
 if(world.blocked(x+s*.66,z-c*.66,1.23,5.52,.22,filter))return false
 for(let j=0;j<=3;j++){
    let u=-3.54*cos(.54+.26*j),v=-.66-3.54*sin(.54+.26*j)
    if(world.blocked(x+c*u-s*v,z+s*u+c*v,1.8,1.28,.35,filter))return false
 }
 return true
}
export function freeSea(world,p){
 if(boatClear(world,p.x,p.z,p.yaw))return true
 for(let r=.38;r<29;r+=.38)for(let j=0;j<32;j++){
    const a=p.yaw+Math.PI+TAU*(j%2?1:-1)*Math.ceil(j/2)/32
    let x=p.x+sin(a)*r,z=p.z-cos(a)*r
    if(boatClear(world,x,z,p.yaw)){p.x=x;p.z=z;p.y=0;return true}
 }
 return false
}
