import * as T from 'three'
import {Batch,group,V,C,plainMat,meshMat,red,cream,teal,gold,navy,wood,star,halo,chain} from './geo.js'
import {islands,shells,bottles,TAU,sat,rng,ground,nearIsland,dist,bearing,race,mix,clamp} from './world.js'
const {sin,cos,PI,sqrt,max,min,abs,floor}=Math
export function createEffects(scene){
 const rand=rng(7882),birds=[],drops=[],wind=[],tracks=[],gifts=[],schools=[]
 const wing=new Batch()
 wing.face([0,0,.05],[.45,.22,.04],[.54,.19,.27],[0,0,.22],0xfffdf0)
 wing.face([.45,.22,.04],[.94,.09,.21],[.81,.107,.32],[.54,.19,.27],0xf2f2f2)
 wing.tri([.94,.09,.21],[1.13,.02,.35],[.81,.107,.32],0x213749)
 const birdWing=wing.finish(null,meshMat,false)
 let gull=new Batch()
 gull.blob(0,-.01,.11,.101,.102,.326,cream,1);gull.blob(0,.055,-.084,.087,.095,.116,cream,1)
 gull.beam([0,.059,-.128],[0,.033,-.32],.043,gold,5,.003)
 const gullBody=gull.finish(null,meshMat,false)
 for(let k=0;k<17;k++){
    let root=group(scene)
    const a=birdWing.clone(),b=birdWing.clone();b.scale.x=-1;root.add(gullBody.clone(),a,b)
    root.scale.setScalar(.59+rand()*.73)
    birds.push({root,a,b,k,seed:rand()*TAU,r:rand()*35+18})
 }
 const token=new Batch(),acc=new Batch()
 for(let j=-3;j<=3;j++){
    let a=j*.34,w=.73-abs(j)*.047
    token.blob(w*.55*sin(a),w*.61*cos(a)-.2,0,.148,w*.62,.203,j%2===0?0xffb32b:0xffdc74,1,0,0,-a)
    acc.beam([0,-.22,.14],[.76*w*sin(a),.9*w*cos(a)-.24,.144],.017,0xfff2bb,4)
 }
 token.box(0,-.29,0,.46,.128,.195,0xffb22d)
 let shell=group(null);token.finish(shell);acc.finish(shell,plainMat)
 const jar=new Batch(),mail=new Batch()
 jar.cyl(0,.02,0,.24,.24,.68,0x24bcae,9)
 jar.cyl(0,.416,0,.24,.115,.15,0x5ee3d4,9)
 jar.cyl(0,.599,0,.108,.114,.29,0x42c7b9,9)
 jar.cyl(0,.79,0,.133,.13,.167,wood,8)
 jar.cyl(0,.04,0,.249,.249,.296,cream,9)
 jar.cyl(0,.55,0,.125,.125,.071,red,9)
 jar.box(0,1.42,0,1.06,.74,.102,gold)
 mail.box(0,1.42,0,.986,.698,.113,cream)
 for(let d of [-1,1]){
    mail.tri([-.48,1.748,.067*d],[0,1.325,.067*d],[.48,1.748,.067*d],0xed8d36)
    mail.tri([-.45,1.754,.072*d],[0,1.425,.072*d],[.45,1.754,.072*d],cream)
 }
 const msg=group(null);jar.finish(msg);mail.finish(msg,plainMat)
 for(let [kind,a] of [['mail',bottles],['shells',shells]])for(let o of a){
   let root=(kind==='mail'?msg:shell).clone()
   root.position.set(o.x,o.y+.96,o.z)
   const g=halo(kind==='mail'?0x6dffff:0xffbb24,kind==='mail'?5.6:3.84,.9)
   g.position.y=kind==='mail'?1.2:.0
   root.add(g);scene.add(root)
   gifts.push({root,g,o,kind})
 }
 for(let [k,pt] of race.entries()){
    const root=group(scene,pt.x,.21,pt.z)
    const ring=new Batch(),g=new Batch(),w=7.48
    root.rotation.y=-bearing(race[max(0,k-1)],race[min(race.length-1,k+1)])
    for(let j=0;j<24;j++){
       let a=PI*j/24,b=PI*(j+1)/24
       ring.beam([w*cos(a),w*sin(a),0],[w*cos(b),w*sin(b),0],.23,j%3===0?cream:0xf98b2c,7)
       g.beam([7*cos(a),7*sin(a),0],[7*cos(b),7*sin(b),0],.125,0xffeb7f,6)
    }
    for(let n of [-1,1]){
       ring.cyl(w*n,.72,0,.72,.62,2.14,teal)
       ring.cyl(w*n,.53,0,.756,.756,.47,gold)
       ring.cyl(w*n,2.46,0,.077,.077,4.31,wood,7)
       ring.tri([n*w,4.59,0],[n*w,3.52,0],[n*(w+2.11),4.13,.25],red)
    }
    star(g,0,7.56,.3,1.1,0xffffa5)
    if(k===0){
      for(let j=0;j<14;j++)for(let i=0;i<2;i++)ring.box(j*.76-4.94,8.66+i*.76,.0,.766,.77,.12,(i+j)%2?navy:cream)
    }
    ring.finish(root);g.finish(root,plainMat);tracks.push(root)
 }
 const pt=new T.Object3D(),sparkleGeometry=new T.OctahedronGeometry(1,0)
 const material=new T.MeshBasicMaterial({color:0xffffff,depthWrite:false,transparent:true,opacity:.84})
 const particles=new T.InstancedMesh(sparkleGeometry,material,420)
 particles.instanceMatrix.setUsage(T.DynamicDrawUsage);particles.frustumCulled=false;scene.add(particles)
 let slots=0,tmp=new T.Color()
 function particle(x,y,z,w,h,d,rot,c,rz=0){
    if(slots>=420)return
    pt.position.set(x,y,z);pt.scale.set(w,h,d);pt.rotation.set(0,rot,rz)
    pt.updateMatrix();particles.setMatrixAt(slots,pt.matrix);particles.setColorAt(slots++,tmp.setHex(c))
 }
 function burst(p,count=26){
    for(let k=0;k<count;k++){
      let a=rand()*TAU,r=rand()*8.6
      drops.push({x:p.x,y:(p.y||0)+1,z:p.z,vx:r*sin(a),vy:5+rand()*9,vz:r*cos(a),life:1.05+rand()*.87,clr:[0xfff7ac,0xffb941,0xffffff,0x84faff][k%4]})
    }
 }
 // Shimmer, petals and spindrift use a single particle draw call.
 for(let k=0;k<158;k++)wind.push({a:rand()*TAU,u:rand()*56,v:rand()*56,h:rand()*19,q:rand()})
 const rod=new Batch()
 rod.beam([.4,2.19,1.26],[3.54,4.25,1.31],.043,0x58371a,6,.019)
 rod.beam([3.54,4.25,1.31],[6.6,.28,1.46],.014,cream,4)
 rod.cyl(6.6,.25,1.46,.121,.128,.33,red)
 const fishing=rod.finish(scene)
 const fish=new Batch()
 fish.blob(0,0,0,.225,.354,.789,0x177c98,1);fish.blob(0,-.15,-.02,.199,.229,.585,0xbceee6,1)
 fish.tri([0,0,.51],[0,.31,1.03],[0,-.32,1.01],0x176791)
 fish.tri([0,.23,.1],[0,.46,.43],[0,.19,.42],0x175379)
 for(let s of [-1,1])fish.blob(s*.142,.04,-.36,.078,.078,.072,navy)
 const fishM=fish.finish(null,meshMat,false)
 for(let k=0;k<7;k++){
    let obj=fishM.clone();scene.add(obj);obj.scale.setScalar(.7+rand()*1.1)
    schools.push({obj,k,r:3+rand()*11})
 }
 function update(t,dt,g,cam,title){
   const {s,p}=g,boat=s.boat
   for(let {root,a,b,k,seed,r} of birds){
     const phase=seed+t*(.158+.071*(k%3))
     const x=k<8?-18:k<12?32:p.x,z=k<8?32:k<12?66:p.z,y=k<8?22:k<12?8:max(10,p.y+7)
     root.position.set(x+sin(phase)*r,y+sin(t*.51+seed)*3.61+sin(seed)*4,z+cos(phase)*r)
     root.rotation.set(.07*cos(t+seed),-(PI/2+phase),.12*sin(seed+t),'YXZ')
     a.rotation.z=.09+sin(t*4.24+seed)*(.31+.26*sin(t*.95+seed));b.rotation.z=-a.rotation.z
     root.visible=dist(root.position,cam)<123
   }
   for(let {root,o,kind,g:gl} of gifts){
      root.visible=!s[kind].includes(o.id)&&dist(o,p)<86
      if(!root.visible)continue
      root.position.y=o.y+(kind==='mail'?.69:.97)+.162*sin(t*2.26+o.x)
      root.rotation.y=kind==='mail'?Math.atan2(cam.x-o.x,cam.z-o.z):1.87*t+o.x
      const screen=sat((Math.hypot(cam.x-o.x,cam.y-root.position.y-(kind==='mail'?1.06:0),cam.z-o.z)-.88)/1.28)
      root.scale.setScalar(screen)
      gl.material.opacity=(.72+.245*sin(t*3.6+o.x))*screen
   }
   for(let [j,root] of tracks.entries()){
      root.visible=!title&&(g.route?j>=g.route.index&&j<g.route.index+3:j===0)&&dist(root.position,p)<244
      root.position.y=.16+.082*sin(t*1.82+j)
   }
   slots=0
   for(let k=drops.length-1;k>=0;k--){
      let d=drops[k]
      d.life-=dt
      if(d.life<0){drops.splice(k,1);continue}
      d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.vy-=dt*15
      let sz=min(.127,d.life*.32)
      particle(d.x,d.y,d.z,sz*.6,sz*1.3,sz,t*4,d.clr,d.life*6)
   }
   let cur=nearIsland(p),snow=cur.id===2,pink=cur.id===1,glow=cur.id===4
   const near=dist(cur,p)-cur.r
   if(near<22&&(glow||snow||pink||p.y>2)){
     // Periodically tile in world space. Moving past a petal does not carry it along.
     const tile=(d,k)=>d-k*floor(d/k+.5)
     const strength=sat((22-near)*.071)*sat((cur.flat+(snow?49:34)-p.y)*.063)
     for(let {a,u,v,h,q} of wind){
       const phase=t*(.78+q*.41)+a,wx=cos(phase)*1.93+.67*sin(phase*1.37)
       let dx=tile(u-p.x+wx+t*(snow?1.36:glow?.29:.77),56)
       let dz=tile(v-p.z+sin(phase*.69)*1.47+t*(snow?.48:.23),56)
       let dy=tile(h-t*(snow?2.65:glow?-.42:1.43)*(.75+q*.54)-p.y+sin(phase)*.48-4,19)
       let x=p.x+dx,z=p.z+dz,y=p.y+dy+4
       let k=strength*sat((28-max(abs(dx),abs(dz)))*.2)*sat((9.45-abs(dy))*.61)
       if(k<.02||y<.39)continue
       let color=snow?0xf3fcff:glow?q<.67?0x83ffff:0xffe392:pink?q<.7?0xffb9d1:0xffeff4:0xffeb99
       let sz=k*(glow?.082+.034*sin(t*2.31+h):pink?.145:snow?.088:.041)*(.62+.69*q)
       particle(x,y,z,sz,sz*(pink?.29:1),sz*(pink?.57:.78),a+t*1.41,color,phase*2.48)
     }
   }
   fishing.visible=!!g.fishing;fishing.position.set(boat.x,0,boat.z);fishing.rotation.y=-boat.yaw
   for(let {obj,k,r} of schools){
      let a=(t*1.63+k*1.75+4.93)%(TAU*4),jump=sin(a)
      let x=boat.x+18*sin(t*.09+2.13)+cos(k*12)*r,z=boat.z-23+cos(t*.19)*6+sin(k*2.5)*6
      obj.visible=a<PI&&jump>.05&&ground(x,z)<-1.1&&s.mode==='boat'&&abs(g.speed)<5
      if(obj.visible){
         obj.position.set(x+cos(a)*3.1,jump*1.21-.28,z)
         obj.rotation.set(cos(a)*1.23,1.57,0,'YXZ')
      }
   }
   particles.count=slots;particles.instanceMatrix.needsUpdate=true;if(particles.instanceColor)particles.instanceColor.needsUpdate=true
 }
 return {update,burst}
}
