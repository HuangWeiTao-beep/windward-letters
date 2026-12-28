import * as T from 'three'
import {TAU,clamp,mix} from './world.js'
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const C=c=>new T.Color(c)
export const meshMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})
export const plainMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
export const shadowMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.21,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide})
const CACHE=new Map(),colors=new Map()
function raw(n,f) {
 if(!CACHE.has(n)) {
    const g=f()
    CACHE.set(n,(g.index?g.toNonIndexed():g).getAttribute('position').array)
 }
 return CACHE.get(n)
}
function tint(c){if(typeof c!=='number')return c;if(!colors.has(c))colors.set(c,C(c));return colors.get(c)}
const m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),unitY=V(0,1,0),pos=V(),sca=V(),dir=V()
const cube=raw('box',()=>new T.BoxGeometry(1,1,1))
const ico=raw('ico',()=>new T.IcosahedronGeometry(1,0)),rock=raw('rock',()=>new T.DodecahedronGeometry(1)),round=raw('round',()=>new T.IcosahedronGeometry(1,1))
export class Batch {
 constructor(){this.p=[];this.c=[];this.mx=new T.Matrix4();this.active=false}
 scope(x,y,z,rot,fn){
    const prev=this.mx,active=this.active
    this.mx=prev.clone().multiply(new T.Matrix4().makeRotationY(rot).setPosition(x,y,z))
    this.active=true;fn(this);this.active=active;this.mx=prev
 }
 v(x,y,z,c,f=1){
    if(this.active){const a=this.mx.elements;this.p.push(a[0]*x+a[8]*z+a[12],y+a[13],a[2]*x+a[10]*z+a[14])}
    else this.p.push(x,y,z)
    const col=tint(c)
    this.c.push(col.r*f,col.g*f,col.b*f)
 }
 tri(a,b,c,col,f=1){this.v(a[0],a[1],a[2],col,f);this.v(b[0],b[1],b[2],col,f);this.v(c[0],c[1],c[2],col,f)}
 face(a,b,c,d,col,f=1){this.tri(a,b,c,col,f);this.tri(a,c,d,col,f)}
 shape(data,x,y,z,w,h,d,col,rx=0,ry=0,rz=0,quat=null,bump=0){
    if(!quat)q.setFromEuler(e.set(rx,ry,rz,'YXZ'))
    m4.compose(pos.set(x,y,z),quat||q,sca.set(w,h,d))
    if(this.active)m4.premultiply(this.mx)
    const a=m4.elements,k=tint(col),p=this.p,cl=this.c
    let l=1
    for(let i=0;i<data.length;i+=3){
      let X=data[i],Y=data[i+1],Z=data[i+2]
      p.push(a[0]*X+a[4]*Y+a[8]*Z+a[12],a[1]*X+a[5]*Y+a[9]*Z+a[13],a[2]*X+a[6]*Y+a[10]*Z+a[14])
      if(bump&&i%9===0)l=1+bump*(Math.sin(i*12+3)*.5+Y*.5)
      cl.push(k.r*l,k.g*l,k.b*l)
    }
    return this
 }
 box(x,y,z,w,h,d,c,ry=0,rx=0,rz=0){return this.shape(cube,x,y,z,w,h,d,c,rx,ry,rz)}
 blob(x,y,z,w,h,d,c,detail=0,ry=0,rx=0,rz=0,bump=0){return this.shape(detail===1?rock:detail===2?round:ico,x,y,z,w,h,d,c,rx,ry,rz,null,bump)}
 cyl(x,y,z,rb,rt,h,c,n=10,ry=0,rx=0,rz=0){
    const r=rt/(rb||1)
    const geo=raw('cy'+n+':'+r.toFixed(3),()=>new T.CylinderGeometry(r,1,1,n))
    return this.shape(geo,x,y,z,rb,h,rb,c,rx,ry,rz)
 }
 beam(a,b,r,col,n=6,r2=r){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz)
    if(len<.0001)return
    q.setFromUnitVectors(unitY,dir.set(dx/len,dy/len,dz/len))
    const rat=r2/r
    const geo=raw('cy'+n+':'+rat.toFixed(3),()=>new T.CylinderGeometry(rat,1,1,n))
    this.shape(geo,a[0]+dx/2,a[1]+dy/2,a[2]+dz/2,r,len,r,col,0,0,0,q)
 }
 ring(x,y,z,r,t,col,rx=0,ry=0,rz=0,n=24){
    let ratio=t/r
    const g=raw('tor'+n+':'+ratio.toFixed(4),()=>new T.TorusGeometry(1,ratio,5,n))
    return this.shape(g,x,y,z,r,r,r,col,rx,ry,rz)
 }
 finish(parent,mat=meshMat,casts=true){
    if(!this.p.length) return null
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    g.computeVertexNormals();g.computeBoundingSphere()
    this.p=null;this.c=null
    const m=new T.Mesh(g,mat);m.castShadow=casts&&mat===meshMat;m.receiveShadow=mat===meshMat
    if(parent)parent.add(m)
    return m
 }
}
export function group(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);if(parent)parent.add(g);return g
}
export const gold=0xffbe47,cream=0xfff1ce,red=0xdd4132,navy=0x203b53,wood=0x9c562f,woodL=0xdc9350,teal=0x127483
export function star(b,x,y,z,r,col,arms=4,inner=.36){
 const pts=[]
 for(let i=0;i<arms*2;i++){
    let a=i/arms*Math.PI,w=i%2?r*inner:r
    pts.push([x+Math.sin(a)*w,y+Math.cos(a)*w,z])
 }
 for(let i=0;i<pts.length;i++){
    let a=pts[i],c=pts[(i+1)%pts.length]
    b.tri(c,a,[x,y,z+r*.22],col);b.tri(a,c,[x,y,z-r*.22],col)
 }
}
export function halo(color,scale,alpha=1){
 if(!halo.tex){
   const c=document.createElement('canvas');c.width=c.height=128
   const p=c.getContext('2d'),gr=p.createRadialGradient(64,64,0,64,64,64)
   ;[[0,1],[.07,.94],[.2,.51],[.4,.22],[.75,.048],[1,0]].forEach(([k,a])=>gr.addColorStop(k,'rgba(255,255,255,'+a+')'))
   p.fillStyle=gr;p.fillRect(0,0,128,128)
   halo.tex=new T.CanvasTexture(c)
 }
 const sp=new T.Sprite(new T.SpriteMaterial({map:halo.tex,color,transparent:true,opacity:alpha,depthWrite:false,blending:T.AdditiveBlending,fog:false}))
 sp.scale.setScalar(scale);return sp
}
export function ellipseShadow(parent,w,d,opacity=.34){
 const mat=new T.MeshBasicMaterial({color:0x102c46,map:halo.tex||halo(0xffffff,1).material.map,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 const m=new T.Mesh(new T.PlaneGeometry(w,d),mat)
 m.rotation.x=-Math.PI/2;parent.add(m);return m
}
export function chain(b,from,to,dip,n,color=0x543841,flags=true){
 const get=t=>[mix(from[0],to[0],t),mix(from[1],to[1],t)-dip*Math.sin(Math.PI*t),mix(from[2],to[2],t)]
 for(let i=0;i<n;i++){
   const a=get(i/n),p=get((i+1)/n)
   b.beam(a,p,.032,color,4)
   if(flags){
    const u=get((i+.1)/n),v=get((i+.88)/n),m=get((i+.52)/n)
    b.tri(u,v,[m[0]+.19,m[1]-.87,m[2]+.22],[red,cream,gold,0x168d9b][i%4])
   }
 }
}
export function arch(b,x,y,z,r,w,t,col,rot=0,n=13){
 b.scope(x,y,z,rot,()=>{
   for(let j=0;j<n;j++){
    const a=Math.PI*(j+.5)/n
    if(b.parts){
      // Split each voussoir into short horizontal slices; keep the opening free.
      let len=2*(r+w*.36)*Math.tan(Math.PI/(2*n))
      for(let j=0;j<3;j++){
        const shift=(j-1)*len/3,u=Math.cos(a)*r-Math.sin(a)*shift,v=Math.sin(a)*r+Math.cos(a)*shift
        const W=Math.abs(Math.cos(a))*w+Math.abs(Math.sin(a))*len/3,H=Math.abs(Math.sin(a))*w+Math.abs(Math.cos(a))*len/3
        b.parts.box(x+Math.cos(rot)*u,z-Math.sin(rot)*u,W,t,y+v-H*.5,y+v+H*.5,rot,'arch')
      }
    }
    b.box(Math.cos(a)*r,Math.sin(a)*r,0,w,2*(r+w*.36)*Math.tan(Math.PI/(2*n)),t,typeof col==='function'?col(j):col,0,0,a)
   }
 })
}
export function redUmbrella(root){
 const canopy=new Batch()
 canopy.cyl(0,-.67,0,.035,.035,1.38,0x703924,8)
 for(let i=0;i<10;i++){
   const edge=j=>[1.02*Math.cos(j*TAU/10),-.42,1.02*Math.sin(j*TAU/10)]
   const a=edge(i),c=edge(i+1)
   canopy.tri([0,0,0],a,c,i%2?0xe54c36:0xff6547)
   canopy.tri(a,[(a[0]+c[0])/2,-.56,(a[2]+c[2])/2],c,0xa33326)
   canopy.blob(...a,.045,.045,.045,0xffdb70)
 }
 star(canopy,0,.1,0,.17,0xffdb70)
 return canopy.finish(root)
}
