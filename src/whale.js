import * as T from 'three'
import {Batch,group,V,plainMat,star,halo,gold,cream,red,woodL,wood,navy,teal,meshMat} from './geo.js'
import {TAU,rad,rng,sat,clamp,mix,dist,ground} from './world.js'
const {abs,cos,sin,PI,max,min,sqrt}=Math
export function whaleAt(t) {
 const a=t*.041+.39
 return {x:112*sin(a),z:101*cos(a)-44,y:76+8*sin(a*2.1)+1.46*sin(t*.86),yaw:Math.atan2(112*cos(a),101*sin(a))}
}
export function createWhale(scene){
 const root=group(scene),body=new Batch(),marks=new Batch(),nav=0x213a67,skin=0x286386,blue=0x367ca2,light=0x60b5be,belly=0xffedd0
 const shape=[
   [-14.6,.23,.09,.06],[-14.1,.16,2.23,1.18],[-13,.12,3.79,2.32],[-11.6,.21,4.68,3.53],[-9.4,.28,5.34,4.44],[-6.8,.37,5.64,4.96],[-3.9,.34,5.65,5.05],[-1,.16,5.41,4.94],[2.2,-.23,4.68,4.36],[5.3,-.72,3.65,3.45],[8.1,-1.08,2.77,2.72],[10.4,-1.29,2.16,2.18],[13,-1.32,1.49,1.67],[15.7,-1.09,.98,1.19],[18,-.74,1.32,.86],[19,-.5,.99,.36],[19.8,-.48,.2,.07]]
 const point=(i,a,offset=0)=>{
   const [z,y,w,h]=shape[i],k=a/24*TAU
   return [(w+offset)*sin(k),y+(h+offset)*cos(k),z]
 }
 for(let i=1;i<shape.length;i++){
   for(let j=0;j<24;j++){
      let k=min(j,23-j)
      let c=k<2?nav:k<5?skin:k<7?blue:k===7?light:belly
      if(i<=4&&k>=7)c=belly
      const a=point(i-1,j),b=point(i-1,j+1),d=point(i,j),e=point(i,j+1)
      body.face(a,b,e,d,c)
      if(j>=9&&j<=15&&i<10)body.beam(point(i-1,j,.021),point(i,j,.021),.035,0xc89c81,4)
      if((j===7||j===17)&&i<=4)body.beam(point(i-1,j,.046),point(i,j,.045),.07,nav,5)
   }
 }
 const fins=[],rand=rng(44)
 for(let s of [-1,1]){
   const sign=s===1?1:-1
   body.blob(s*5.195,-.29,-9.49,.285,.611,.61,0x14203a,2)
   body.blob(s*5.412,-.133,-9.62,.124,.196,.177,0xfff7de,1)
   body.blob(s*5.449,-.39,-9.39,.058,.078,.08,0x9ddbc8,1)
   for(let j=0;j<9;j++){
     const t=(j+2)/13+.034*rand(),a=(.38+rand()*.247)*s*PI
     const [z,y,w,h]=shape[Math.floor(t*13)+1]
     let X=(w+.01)*sin(a),Y=y+(h+.01)*cos(a),k=.18+rand()*.29
     body.blob(X,Y,z,k,k,k*(1+rand()),j%2?0x7bc8cb:0x477ea2,1)
   }
   for(let j=0;j<4;j++){
     let a=s*(.74+.22*j)
     body.beam([5.65*sin(a),.34+5.13*cos(a),-4.1],[5.76*sin(a+.18*s),.34+5.21*cos(a+.18*s),-4.1],.083,gold)
   }
   const wing=group(root,4.02*s,-1.14,-5.6),paddle=new Batch(),feather=new Batch()
   const cross=[[0,0,0,2.6,.73],[2,.09,.64,2.96,.83],[5,.33,2.12,2.57,.69],[8,.24,4.2,1.98,.53],[10.1,.52,6.29,1.47,.39],[11.8,.81,8.81,.74,.23],[12.32,1.18,10.54,.04,.05]]
   const p=(j,a)=>{let [x,y,z,w,h]=cross[j];return [s*x,y+h*cos(a),z+w*sin(a)]}
   for(let j=1;j<cross.length;j++)for(let k=0;k<10;k++){
     let a=TAU*k/10,b=TAU*(k+1)/10
     paddle.face(p(j-1,a),p(j,a),p(j,b),p(j-1,b),j===6?gold:(k<2||k>7)?(j===4?0xf4cc78:blue):k===2||k===7?light:belly)
   }
   for(let j=2;j<6;j++){
     const a=p(j,0);paddle.blob(...a,.31,.12,.29,cream)
   }
   paddle.finish(wing)
   fins.push({wing,s})
   const fluke=[[0,-.29,16.46],[s*3.16,.04,16.68],[s*6.31,.8,17.84],[s*8.31,1.32,21.66],[s*5.39,.01,20.79],[s*3.41,-.45,21.17],[s*1.15,-.53,20.44],[0,-.72,19.23]]
   for(let k=0;k<fluke.length;k++){
     const a=fluke[k],b=fluke[(k+1)%fluke.length]
     body.tri(a,b,[s*2.97,.46,18.99],k===2?light:blue)
     body.tri(a,b,[s*2.97,-1.13,18.99],k>2&&k<6?belly:light)
   }
   // Brass plates, star marks and two fine golden reins.
   body.beam([s*2.31,4.72,-7.2],[s*2.31,5.97,-6.42],.098,wood,7)
   body.beam([s*2.31,5.97,-6.42],[s*.85,5.59,-4.79],.06,gold)
   body.blob(s*2.31,6.1,-6.42,.21,.21,.21,gold,1)
   marks.scope(s*4.47,.18,2.64,PI/2*s,()=>{
     star(marks,0,0,0,.95,0xffda7e);star(marks,-1.54*s,.2,-.38,.36,0xffe9a6)
   })
 }
 body.cyl(0,5.31,-4.81,1.94,1.88,.27,wood,12)
 body.cyl(0,5.47,-4.81,1.7,1.7,.12,0xa52d33,12)
 body.ring(0,5.52,-4.81,1.53,.065,gold,PI/2)
 for(let j=0;j<3;j++){
   let t=j-1
   body.blob(0,3.66+t*.61,5.18-t*2.01,.48,1.23-.19*j,1.82,nav,1,0,.34)
 }
 for(let j=0;j<2;j++){
    let z=j===0?-2:-2.7
    for(let k=0;k<24;k++){
       let a=k*TAU/24,b=(k+1)*TAU/24
       body.beam([5.64*sin(a),5.16*cos(a)+.25,z],[5.64*sin(b),5.16*cos(b)+.25,z],.133,j===0?gold:0xb7693d,6)
    }
 }
 for(let d of [-1,1]){
    body.ring(5.74*d,.06,-2.36,.73,.12,gold,0,PI/2)
    body.blob(d*5.81,-1.34,-2.36,.273,.66,.35,gold,1)
 }
 const shell=body.finish(root),base=shell.geometry.attributes.position.array.slice(),attr=shell.geometry.attributes.position
 marks.finish(root,plainMat)
 const spark=new Batch()
 for(let i=0;i<44;i++){
    let x=rand()*12-6,y=rand()*3.9-2,z=17+rand()*27
    spark.blob(x,y,z,.025+rand()*.079,.07,.53+rand()*.39,0xffeca8)
 }
 const trail=spark.finish(root,plainMat)
 const lights=[]
 for(let i=0;i<9;i++){
   let h=halo(0xffdc73,2.3,.83);root.add(h);lights.push(h)
 }
 function update(p,t,bank=0,paused=false){
    root.position.set(p.x,p.y,p.z)
    root.rotation.set(.062*sin(t*.91),-p.yaw,.043*sin(t*.84)-bank*.18,'YXZ')
    for(let {wing,s} of fins)wing.rotation.z=s*(.265*sin(t*1.26)-.09)
    if(!paused){
      for(let j=0;j<base.length;j+=3){
        const z=base[j+2]
        if(z>4){
          let k=(z-4)/16
          attr.array[j+1]=base[j+1]+k*k*3.06*sin(1.55*t-k*1.47)
        }
      }
      attr.needsUpdate=true
    }
    trail.position.z=sin(t*2)*1.61;trail.position.y=sin(t*1.09)
    for(let k=0;k<9;k++){
       let a=(t*.33+k*.152)%1
       lights[k].position.set(sin(k*5.7)*(1+8*a),1.33*cos(k*15.24+t),19+a*25)
       lights[k].material.opacity=.8*sin(PI*a)
    }
 }
 return {root,update}
}
