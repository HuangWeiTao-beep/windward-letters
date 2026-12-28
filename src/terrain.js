import * as T from 'three'
import {useSurface} from './solids.js'
import {Batch,group,meshMat,shadowMat,navy,red,cream,wood,woodL,gold,teal,arch,C,V,halo} from './geo.js'
import {path,height,profile,islands,lands,shells,bottles,clamp,smooth,rng,TAU,dist,mix,ground,LIMIT} from './world.js'
const {abs,floor,sin,cos,max,min,pow,sqrt,PI}=Math
const tones={
 port:[0x8fbd48,0xc2d951,0x468f4c,0x75b738,0x397451,0x9acf40],
 sakura:[0x92bd5e,0xd8da72,0xba5976,0xed7698,0xffadd0,0xffcbd4],
 snow:[0xaccfc7,0xe6f4f4,0x1f5962,0x327573,0x48836f,0x73a796],
 mesa:[0xd88046,0xeeb05d,0x639351,0x95aa46,0xc1aa3c,0xe29542],
 glow:[0x477e8c,0x799e99,0x734da5,0x926bc6,0x405ca2,0x5491ba],
 field:[0xb5c84a,0xf3cd4b,0x739b3b,0x9ab738,0x498c3f,0x77b14a],
 ruin:[0xb7b35f,0xe1d379,0x378e6b,0x9bb739,0x69ad56,0x8dc048],
 bone:[0x839f75,0xcac57c,0x427264,0x508375,0x446c5b,0x88ad75],
 fall:[0x41945b,0x92cc4e,0x14684f,0x1b9958,0x4dba54,0x89d547],
 tiny:[0x76b85d,0xa8d255,0x1e845b,0x58a647,0x418b52,0x96ca3d]
}
export function terrain(i,root){
 const r=i.r*1.32,N=i.type==='tiny'?32:(i.id===0?142:112),s=2*r/N
 const ps=[],cs=[],indices=[],hs=[],ns=N+1,rand=rng(i.seed*5),[p1,p2]=tones[i.type].map(C)
 for(let j=0;j<=N;j++)for(let k=0;k<=N;k++) {
    let x=k*s-r,z=j*s-r,u=j*ns+k
    x+=(rand()-.5)*s*.43;z+=(rand()-.5)*s*.43
    let h=height(i,x,z)
    hs.push(h);ps.push(x,h,z)
    const hill=max(abs(height(i,x+1,z)-h),abs(height(i,x,z+1)-h))
    let g=.41+.22*sin(x*.18+i.id)*sin(z*.31)+.12*sin(.44*x+.34*z)+rand()*.16
    let col=p1.clone().lerp(p2,g)
    const sand=i.type==='mesa'?0xffce79:i.type==='snow'?0xc6d5c7:i.type==='glow'?0xccbdad:0xffdf9e
    const rock=C(i.type==='mesa'?0xa04b35:i.type==='snow'?0x577382:i.type==='glow'?0x444570:0x82796c)
    const d=path(i,x,z)
    col.lerp(rock,smooth(.64,1.2,hill))
    if(i.type==='snow')col.lerp(C(0xf6fbff),smooth(16,26,h)*(1-smooth(.9,1.6,hill)))
    col.lerp(C(sand),smooth(2.88,1.68,h+g*.53))
    if(i.id<9)col.lerp(C(i.id===2?0xbacdd2:i.id===3?0xf7bd6e:0xf4cd7c),smooth(2.4,.91,d)*.9)
    col.lerp(C(0xc5cfa1),smooth(.65,-.32,h)*.52)
    col.multiplyScalar(.94+rand()*.085)
    cs.push(col.r,col.g,col.b)
    if(k&&j&&max(h,hs[u-1],hs[u-ns],hs[u-1-ns])>-.6) {
       if(rand()<.5)indices.push(u-1-ns,u-1,u,u-1-ns,u,u-ns)
       else indices.push(u-ns,u-1-ns,u-1,u,u-ns,u-1)
    }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('color',new T.Float32BufferAttribute(cs,3))
 g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere()
 useSurface(i,g,r,s,N)
 const obj=new T.Mesh(g,meshMat)
 root.add(obj);obj.receiveShadow=true;obj.castShadow=i.id===2||i.id===8
 return obj
}
export function palm(b,x,y,z,s,rand){
 const bend=(rand()-.5)*s*.6,side=(rand()-.5)*s*.42
 let last=[x,y-.26,z]
 for(let j=1;j<=5;j++){
   const u=j*.2,end=[x+bend*Math.sin(u*1.67),y+s*(u*.91),z+side*u]
   b.beam(last,end,s*(.043-u*.017),j%2?0x9e5b35:0xb97e44,7,s*(.04-u*.017))
   b.parts?.round((last[0]+end[0])*.5,(last[2]+end[2])*.5,s*.044+.28*Math.hypot(last[0]-end[0],last[2]-end[2]),last[1],end[1],'palm')
   last=end
 }
 let [xx,yy,zz]=last
 const a0=rand()*TAU
 for(let j=0;j<10;j++){
   const a=TAU*j/10+a0,q=cos(a),r=sin(a),k=s*(.43+rand()*.19),w=k*(.14+rand()*.1),rise=k*(j%2?.24:.48)
   const p=(t,h,d=0)=>[xx+q*k*t-r*d,yy+h,zz+r*k*t+q*d]
   let p0=p(0,0),p1=p(.52,rise),p2=p(.58,rise-k*.11,-w),p3=p(.58,rise-k*.1,w),p4=p(1,rise-k*(.32+rand()*.46)),col=[0x248451,0x7db833,0x11965b,0x97cc36,0x49ab38][j%5]
   b.tri(p0,p1,p2,col);b.tri(p0,p3,p1,col,.88);b.tri(p1,p4,p2,col);b.tri(p1,p3,p4,col,.93)
 }
 b.parts?.crown(xx,yy+.25,zz,s*.38,s*.135)
 b.blob(xx,yy-.22,zz,.4,.35,.4,0x9b5b25)
}
export function oak(b,x,y,z,s,tone,rand,fancy=false){
 let c0=0x6e4231,dx=rand()*.21-.105,zz=rand()-.5
 const top=[x+dx*s,y+s*.64,z+zz*.18*s]
 b.beam([x,y-.38,z],top,s*.092,c0,7,s*.042)
 for(let n=0;n<4;n++){
   const t=(n+.5)/4
   b.parts?.round(mix(x,top[0],t),mix(z,top[2],t),s*(.105-.047*t),mix(y-.38,top[1],n/4),mix(y-.38,top[1],n/4+.25),'trunk')
 }
 const count=fancy?9:4
 for(let j=0;j<count;j++){
   const a=TAU*j/count+rand()*.5,d=s*(j===0?0:(.21+rand()*.13))*(fancy?1.32:1)
   let X=x+dx*s+cos(a)*d,Z=z+sin(a)*d,Y=y+s*(j===0?.91:.59+rand()*.21)
   let w=s*(.26+rand()*.115)
   if(j>0)b.beam([x+dx*s*.6,y+s*.32,z], [X,Y,Z],s*.046,c0,5,s*.02)
   b.parts?.crown(X,Y,Z,w*1.19,w*.86)
   b.blob(X,Y,Z,w*1.24,w*.88,w*1.2,tone[2+floor(rand()*4)],fancy?2:1,a,0,0,.18)
 }
}
export function pine(b,x,y,z,s,rand,snow){
 b.parts?.round(x,z,s*.067,y-.5,y+s*.65,'trunk')
 b.cyl(x,y+s*.26,z,s*.062,s*.036,s*.7,wood,6)
 for(let j=0;j<3;j++){
    let w=s*(.285-.054*j),h=s*(.5-.045*j),p=y+s*(.44+.19*j),q=rand()
    b.parts?.round(x,z,w,p-h*.5,p+h*.5,'leaves',.04)
    b.cyl(x,p,z,w,0,h,[0x215361,0x2f7377,0x478c80][j],7,q)
    if(snow)b.cyl(x,p+.066*s,z,w*.89,0,h*.83,[0xc8e1ea,0xd7e9ef,0xfafafa][j],7,q)
 }
}
function mushroom(b,l,x,y,z,s,rand){
 b.parts?.round(x,z,s*.106,y-.28,y+s*.77,'mushroom',s*.065)
 b.parts?.round(x,z,s*.419,y+s*.74,y+s*1.1,'cap',s*.14,s*.15)
 b.cyl(x,y+s*.38,z,s*.105,s*.06,s*.91,0xd7c7e0,8)
 b.cyl(x,y+s*.77,z,s*.19,s*.39,s*.09,0xffd8dc,10)
 const c=[0x7543c9,0xc042ad,0x3174c4][floor(rand()*3)]
 b.cyl(x,y+s*.93,z,s*.42,s*.19,s*.26,c,10);b.cyl(x,y+s*1.08,z,s*.19,s*.06,s*.04,c,10)
 for(let j=0;j<6;j++){
   let a=j*TAU/6,v=s*(.23+rand()*.15)
   l.blob(x+cos(a)*v,y+1.06*s-(v-.19*s)*1.02,z+sin(a)*v,s*.043,s*.049,s*.044,j%2?0x82ffff:0xffcc74)
 }
}
function cactus(b,x,y,z,s){
 b.parts?.round(x,z,s*.115,y-.17,y+s*.9,'cactus')
 b.cyl(x,y+s*.39,z,s*.095,s*.071,s*.87,0x49855c,7)
 for(let j of [-1,1]){
   let Y=y+s*(j>0?.49:.29),X=x+s*.24*j
   b.beam([x,Y,z],[X,Y+s*.04,z],s*.066,0x619544)
   b.cyl(X,Y+s*.15,z,s*.069,s*.06,s*.26,0x549357,7)
 }
 b.blob(x,y+s*.86,z,s*.068,s*.06,s*.072,0xfd476c)
}
export function stones(b,x,y,z,s,t,rand){
 let colors=t==='mesa'?[0xae4930,0xce6843,0xe48849]:t==='glow'?[0x5d5582,0x617397,0x434569]:t==='snow'?[0x637c8e,0x8495a5,0x6d8996]:[0x7a7777,0x727379,0x989083,0x767b71]
 let col=colors[floor(rand()*colors.length)]
 let h=s*(.55+rand()*.67),d=s*(.73+rand()*.41),rot=rand()*5,tilt=rand()*.27,lean=rand()*.56
 b.blob(x,y+.07*s,z,s*.98,h,d,col,1,rot,tilt,lean,.12)
 if(s>.42)b.parts?.crown(x,y+.07*s,z,max(s*.95,d*.96),Math.hypot(h*cos(lean),s*sin(lean))*.98,'stone')
}
export function plantIsland(i,root,detail,lights,obstacles,parts) {
 let rand=rng(i.seed+4),b=new Batch(),fine=new Batch(),shade=new Batch(),t=i.type,r=i.r,tone=tones[t]
 b.parts=fine.parts=parts
 const small=t==='tiny',loc=(x,z)=>height(i,x,z),free=[]
 const excludes=shells.concat(bottles).filter(o=>o.isle===i.id).map(o=>({x:o.x-i.x,z:o.z-i.z,r:2.3}))
 excludes.push(...obstacles.filter(o=>o.isle===i.id).map(o=>({x:o.x-i.x,z:o.z-i.z,r:o.r+.6})))
 function vacant(x,z,s){
   if(i.id===0&&x>10-s&&x<27+s&&z>28-s&&z<45+s)return false
     if(i.id===0&&x>-12&&x<15&&z>5&&z<55&&Math.abs(x-3)<5)return false
   if(i.id===8&&Math.abs(x)<10&&z>-18)return false
   if(i.id===7&&Math.abs(x)<17&&Math.abs(z)<20)return false
   if(i.id===6&&Math.abs(x)<22&&Math.abs(z)<22)return false
   if(!small&&Math.hypot(x-i.tx,z-i.tz)<9.5)return false
   return !excludes.some(p=>(p.x-x)**2+(p.z-z)**2<(p.r+s)**2)&&!free.some(p=>(p.x-x)**2+(p.z-z)**2<(p.r+s)**2)
 }
 function shadow(x,z,w){
   const h=loc(x,z)+.09,n=8,get=a=>[x+w*cos(a),loc(x+w*cos(a),z+w*.76*sin(a))+.08,z+w*.76*sin(a)]
   for(let k=0;k<n;k++)shade.tri([x,h,z],get(k*TAU/n),get((k+1)*TAU/n),0x17374c)
 }
 for(let j=0;j<(small?11:i.id===0?170:215);j++){
   let x=(rand()*2-1)*r,z=(rand()*2-1)*r,y=loc(x,z),a=rand()*TAU
   if(y<.63||path(i,x,z)<3.85)continue
   let s=3+rand()**1.4*6.7
   if(small)s=2.9+rand()*3.2
   if(!vacant(x,z,s*.245))continue
   if(t==='snow'&&y>32||t==='mesa'&&rand()<.44)continue
   if((t==='port'&&z>r*.47&&rand()<.54)||t==='field'&&rand()<.48)continue
   free.push({x,z,r:s*.19})
   if(t==='glow')mushroom(b,lights,x,y,z,s*(.74+rand()*.8),rand)
   else if(t==='snow'||t==='bone')pine(b,x,y,z,s*1.19,rand,t==='snow')
   else if(t==='mesa')cactus(b,x,y,z,s*.57)
   else if(t==='tiny'||t==='ruin'||t==='fall'||y<3.3&&t==='port')palm(b,x,y,z,s,rand)
   else oak(b,x,y,z,s*(t==='sakura'?1.24:.95),tone,rand)
   shadow(x,z,s*.35)
   if(s>3.2)obstacles.push({x:x+i.x,z:z+i.z,r:s*.07,top:y+s*.73,bottom:y-.5,isle:i.id})
 }
 // Wind-shaped rocks at the tide line.
 for(let j=0;j<(small?7:35);j++) {
   let a=rand()*TAU
   const v=r*(.86+rand()*.18),x=v*sin(a),z=v*cos(a),y=loc(x,z)
   if(y<-.35||!vacant(x,z,1.3)||path(i,x,z)<4.6||i.id===0&&abs(x+6)<13&&z>8)continue
   let s=rand()**2*(small?2.2:3.4)+.6
   stones(b,x,y-.1,z,s,t,rand)
   for(let j=0;j<2;j++){
     let X=x+(rand()-.5)*s*2.5,Z=z+(rand()-.5)*s*2.5
     stones(fine,X,loc(X,Z),Z,s*(.17+rand()*.21),t,rand)
   }
   if(s>1.4)obstacles.push({x:x+i.x,z:z+i.z,r:s*.76,top:y+s*.7,bottom:y-.5,isle:i.id})
 }
 for(let k=0;k<(small?60:740);k++){
    let x=(rand()*2-1)*r,z=(rand()*2-1)*r,y=loc(x,z),p=path(i,x,z)
    if(y<.47||i.id===0&&x>10.6&&x<26.7&&z>29&&z<44)continue
    if(y<2.1||p<1.7||t==='mesa'&&rand()<.61||t==='snow'&&rand()<.71){
       if(rand()<.56)fine.blob(x,y+.03,z,.12+rand()*.31,.04+rand()*.11,.16+rand()*.24,t==='snow'?0x95b4bf:rand()<.5?0xf5e0ae:0xc69b63)
       continue
    }
    let color=t==='glow'?0x5ac8b2:t==='snow'?0x699396:t==='mesa'?0xba963a:rand()<.5?0x75a632:0xaabd30
    let s=.18+rand()*.41
    if(rand()<.09&&p>2.4&&Math.hypot(x-i.tx,z-i.tz)>5){
       fine.blob(x,y+.3,z,s*2.4,s*1.7,s*2,tone[2+floor(rand()*4)],1,rand()*2)
       continue
    }
    const bloom=rand()<.26||t==='field',c=t==='sakura'?0xff7a9c:t==='glow'?0x81ffdb:[0xfff9db,0xffbf18,0xff7b47,0xfbfcdf][floor(rand()*4)]
    for(let j=0;j<5;j++){
      let X=x+(rand()-.5)*1.34,Z=z+(rand()-.5)*1.28,Y=loc(X,Z)-.1,h=s*(.74+rand()*.73)
      fine.tri([X-.118,Y,Z],[X+.12,Y,Z+.15],[X+rand()*.53-.085,Y+h,Z-.09],color,.8+rand()*.38)
      if(bloom&&j%2===0)fine.blob(X+.06,Y+h,Z,.137,.125,.14,c)
    }
 }
 b.finish(root);fine.finish(detail,meshMat,false);shade.finish(detail,shadowMat,false)
}
export function makeBackdrops(scene) {
 const b=new Batch(),rand=rng(947)
 for(let k=0;k<58;k++) {
    const a=TAU*k/58,far=640+rand()*180,h=30+rand()**2*130
    const d=max(far,(LIMIT+max(169,h*1.15)+28)/max(abs(sin(a)),abs(cos(a)))),x=sin(a)*d,z=cos(a)*d
    let c=k%4===0?0x667989:0x628598
    b.blob(x,-10,z,75+rand()*66,h*1.15,67+rand()*47,c,1,rand()*TAU,0,rand()*.64)
    if(h>95)b.cyl(x,h*.76,z,53,3,h*.49,0xd2e6ef,7)
 }
 b.finish(scene,meshMat,false)
}
