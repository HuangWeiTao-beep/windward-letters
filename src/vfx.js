import * as T from 'three'
import {rng,TAU,sat,clamp,mix,smooth,islands,dist} from './world.js'
import {floorAt} from './solids.js'
import {V,C} from './geo.js'
const {PI,sin,cos,abs,min,max,sqrt,hypot}=Math
const wave=(x,z,t)=>.072*sin(x*.65+z*.27+t*1.35)+.046*sin(x*.37-z*.62+t*1.62)+.033*sin(z*1.65+t*2.1)
const maxDrops=980,maxRibbon=4600
const colors=new Map()
const rgb=c=>{if(!colors.has(c))colors.set(c,C(c).convertLinearToSRGB());return colors.get(c)}
const attr=(n,k)=>new T.BufferAttribute(new Float32Array(n*k),k).setUsage(T.DynamicDrawUsage)
function flush(g,len){
  for(const a of Object.values(g.attributes)){
    a.clearUpdateRanges();if(len)a.addUpdateRange(0,len*a.itemSize)
    a.needsUpdate=!!len
  }
}
// The points are drawn in screen-facing quads by the GPU. Different radial
// profiles give spray, dust, aurora motes and four-point stars in one draw.
function motes(scene){
 const geo=new T.BufferGeometry(),p=attr(maxDrops,3),tint=attr(maxDrops,4),size=attr(maxDrops,2)
 geo.setAttribute('position',p);geo.setAttribute('tint',tint);geo.setAttribute('style',size)
 const material=new T.ShaderMaterial({depthWrite:false,transparent:true,uniforms:{px:{value:500}},
 vertexShader:`
  attribute vec4 tint;attribute vec2 style;
  uniform float px;varying vec4 col;varying float kind;
  void main(){
    vec4 view=modelViewMatrix*vec4(position,1.);
    float d=-view.z;
    col=vec4(tint.rgb,tint.a*smoothstep(.45,1.4,d)*(1.-smoothstep(80.,245.,d)));
    kind=style.y;gl_PointSize=clamp(style.x*px*projectionMatrix[1][1]/max(.1,d),1.,181.);
    gl_Position=projectionMatrix*view;
  }`,
 fragmentShader:`
  varying vec4 col;varying float kind;
  void main(){
    vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);
    if(r>1.)discard;
    float alpha;vec3 c=col.rgb;
    if(kind<.5){
       alpha=1.-smoothstep(.38,.9,r);
       c+=vec3(.21)*(1.-smoothstep(0.,.19,dot(p+.27,p+.27)));
    }else if(kind<1.5){
       alpha=(1.-r)*(1.-r); 
    }else{
       vec2 q=abs(p);
       float rays=(1.-smoothstep(.0,.056,q.x*q.y+.039*r))*(1.-smoothstep(.04,.96,r));
       alpha=max(rays,.56*pow(1.-r,3.));
       c=mix(c,vec3(1.),1.-smoothstep(.0,.06,r));
    }
    gl_FragColor=vec4(c,col.a*alpha);
  }`})
 const pts=new T.Points(geo,material);scene.add(pts);pts.frustumCulled=false;pts.renderOrder=9
 let n=0
 function spot(x,y,z,w,color,opacity=1,kind=0){
   if(n>=maxDrops||opacity<.015||w<.003)return
   const c=rgb(color)
   p.setXYZ(n,x,y,z);tint.setXYZW(n,c.r,c.g,c.b,sat(opacity));size.setXY(n,w,kind);n++
 }
 function draw(pixels){
   material.uniforms.px.value=pixels*.5;pts.visible=n>0
   geo.setDrawRange(0,n);flush(geo,n);n=0
 }
 return {spot,draw}
}
// All trails use actual recent world positions so the ribbons stay curved
// when a boat turns or the glider banks.
function strokes(scene,sea){
 const geo=new T.BufferGeometry(),p=attr(maxRibbon,3),tint=attr(maxRibbon,4),indices=new T.BufferAttribute(new Uint16Array(maxRibbon*3),1)
 indices.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',p);geo.setAttribute('tint',tint);geo.setIndex(indices)
 const m=new T.ShaderMaterial({uniforms:{foamNoise:sea.u.tex,tm:sea.u.tm},depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`attribute vec4 tint;varying vec4 col;varying vec3 pos;varying float edge;
   void main(){edge=mod(float(gl_VertexID),2.);pos=position;vec4 v=modelViewMatrix*vec4(position,1.);col=vec4(tint.xyz,tint.a*smoothstep(.46,1.5,-v.z)*(1.-smoothstep(73.,262.,-v.z)));gl_Position=projectionMatrix*v;}`,
  fragmentShader:`varying vec4 col;varying vec3 pos;varying float edge;uniform float tm;uniform sampler2D foamNoise;
  void main(){
    vec4 outColor=col;
    if(pos.y<.36){
       vec2 uv=pos.xz*.079;
       vec3 n=texture2D(foamNoise,uv+vec2(.011*tm,-.008*tm)).rgb;
       vec3 m=texture2D(foamNoise,uv*1.7+vec2(.009*tm,.012*tm)).rgb;
       float b=dot(n+m,vec3(.235,.17,.095));
       float clump=smoothstep(.43,.614,b+.13*(n.r-.5));
       float net=1.-smoothstep(.007,.052,abs(b-.48));
       float w=abs(edge-.5)*2.;
       float feather=1.-smoothstep(.11,.97,w+.55*(m.b-.47));
       outColor.a*=feather*clamp(.11+1.28*clump+.95*net,.09,1.21);
       outColor.rgb=mix(outColor.rgb,vec3(.99,1.,1.),.36*clump);
    }
    gl_FragColor=outColor;
  }`})
 const mesh=new T.Mesh(geo,m);scene.add(mesh);mesh.frustumCulled=false;mesh.renderOrder=7
 let n=0,f=0,start=true
 const pen=()=>{start=true}
 function strip(x,y,z,dx,dy,dz,c,a,b=a){
   if(n>=maxRibbon-2)return
   const co=rgb(c)
   p.setXYZ(n,x-dx,y-dy,z-dz);p.setXYZ(n+1,x+dx,y+dy,z+dz)
   tint.setXYZW(n,co.r,co.g,co.b,sat(a));tint.setXYZW(n+1,co.r,co.g,co.b,sat(b))
   if(!start){
     const raw=indices.array
     raw[f++]=n-2;raw[f++]=n-1;raw[f++]=n;raw[f++]=n;raw[f++]=n-1;raw[f++]=n+1
   }
   n+=2;start=false
 }
 function draw(){
   geo.setDrawRange(0,f);flush(geo,n);indices.clearUpdateRanges();if(f)indices.addUpdateRange(0,f);indices.needsUpdate=!!f
   mesh.visible=f>0;n=f=0;start=true
 }
 return {pen,strip,draw}
}
const beaconColors=[0xffb44c,0xff8ab0,0x63edff,0xff8a4a,0xc58bff]
export function makeVfx(scene,renderer,reduced,sea){
 const dots=motes(scene),lines=strokes(scene,sea),{spot}=dots,{strip,pen}=lines,random=rng(5183)
 const spray=[],ripples=[],pulses=[],flow=[],echoes=[[],[]]
 const pulseLight=new T.PointLight(0xffd880,0,17,1.68);scene.add(pulseLight)
 const call=(a,b)=>mix(a,b,random()),mem=V()
 let prev=null,priorMode='',sample=0,clock=0,age=0
 const add=(x,y,z,vx,vy,vz,gravity,life,size,c,kind=0,a=1)=>spray.push({x,y,z,vx,vy,vz,gravity,life,size,c,kind,a,t:0})
 const ring=(x,y,z,r,w,clr,opacity,water=false,k=1,ratio=1,start=0)=>{
   pen()
   const n=water?36:56
   for(let j=0;j<=n;j++){
      let a=j*TAU/n*k+start,s=sin(a),c=cos(a),X=x+s*r,Z=z+c*r*ratio
      let yy=water?max(.016,wave(X,Z,age)+.085):y
      const f=opacity*(k<1?sin(PI*j/n)**.44:1)
      strip(X,yy,Z,w*s,0,w*c*ratio,clr,.08*f,f)
   }
 }
 function trigger(event){
    const {type,x,y,z,power=1,id=0}=event
    if(type==='garden'){
       const water=event.kind==='water',till=event.kind==='till',seed=event.kind==='sow'
       const n=reduced.matches?6:water?36:till?21:16
       for(let j=0;j<n;j++){
          let a=j*2.43,b=random(),sx=x+cos(a)*.89*b,sz=z+sin(a)*.88*b
          if(water){
             const f=event.from,life=call(.28,.54),v=1/life,ax=f.x+.98*sin(f.yaw)-.22*cos(f.yaw),az=f.z-.98*cos(f.yaw)-.22*sin(f.yaw)
             add(ax,f.y+.58,az,(sx-ax)*v,(y+.17-f.y-.58)*v+life*7,(sz-az)*v,14,life,call(.056,.12),j%3?0x59f2ff:0xebffff,0,.97)
          }else{
             const color=till?(j%2?0xae5e2c:0xe3a25d):seed?0x96e36e:j%3?0xffe34a:0xffecb6
             add(sx,y+.19,sz,cos(a)*1.21,call(.79,till?3:4.81),sin(a)*1.29,till?11:4.1,call(.29,.68),till?.116:.239,color,till?0:2,.93)
          }
       }
       return
    }
    if(type==='ignite'||type==='lift'){
      pulses.push({...event,t:0,life:type==='ignite'?2.64:1.79})
      return
    }
    const wet=type==='splash'||y<.22,count=type==='step'?4:wet?46:21
    if(wet)ripples.push({x,z,life:type==='step'?.52:1.28,r:type==='step'?.73:3.65,t:0})
    const tint=wet?0xc2fbff:dist(islands[2],event)<86?0xf7feff:y<2.56?0xffdf9c:0xfff1b8
    for(let k=0;k<count;k++){
       let a=TAU*random(),r=(type==='step'?.55:1.85)*call(.41,1.31)*(.36+power),c=cos(a),s=sin(a)
       let h=wet?call(1.53,6.39):call(.46,1.61)
       add(x+.23*c,y+.108,z+.23*s,r*c,h*(.5+power*.57),r*s,wet?13.5:1.77,wet?call(.34,.95):call(.24,.61),wet?call(.047,.19):call(.36,.98),tint,wet?0:1,wet?.96:.58)
    }
 }
 function wake(g,t,dt,night,low){
   const {p,s}=g,swim=s.mode==='swim',active=s.mode==='boat'||swim,v=abs(g.speed)
   const scale=swim?.36:1,force=sat(v/(swim?4.7:21))
   if(!active&&flow.length===0)return
   const n=flow.length
   if(active&&v>.53&&dt>0){
     let a=p.yaw+(g.speed<0?PI:0),c=cos(a),sn=sin(a)
     let prev=flow[0],d=prev?dist(prev,p):5
     if(prev&&(d>6||prev.scale!==scale||c*prev.c+sn*prev.s<.64))flow.length=0
     if(!prev||!flow.length||d>max(.14,scale*.35)){
       flow.unshift({x:p.x,z:p.z,c,s:sn,str:force,scale,t})
       if(flow.length>83)flow.pop()
     }
     sample+=dt*(low?26:68)*force*(swim?.4:1)
     while(sample>=1){
        sample--
        for(let sign of [-1,1]){
           const u=sign*call(.68,1.16)*scale,b=call(-1.97,.17)*scale
           const x=p.x+c*u-sn*b,z=p.z+sn*u+c*b
           const speed=call(1.05,3.41)*force,back=call(.1,3.12),h=call(1.3,4.85)*force
           add(x,.11,z,c*speed*sign-sn*back,h,sn*speed*sign+c*back,11.7,.24+h*.096,call(.049,.148)*scale*(.6+force),night>.4?0x87ffff:0xf6ffff,0,.97)
           if(!low)add(x,.17,z,c*speed*sign*.81-sn*back,h*.39,sn*speed*sign*.81+c*back,6.7,.46,call(.61,1.33)*scale,night>.4?0x36eaf3:0xe1ffff,1,.69)
        }
     }
   }
   while(flow.length&&t-flow.at(-1).t>2.05)flow.pop()
   const pale=night>.4?0x89ffff:0xf7ffff,accent=night>.4?0x16e7ff:0x80f7f5
   for(const sign of [-1,1])for(let l=0;l<(low?3:5);l++){
      pen()
      for(let j=0;j<flow.length;j++){
         const q=flow[j],u=t-q.t,f=sat(u/2.05),a=q.str*sat(j/4+.22)*(1-f)**1.68
         const escape=(u*2.69+.17*sin(u*7+q.t*4.5))*q.str
         const noise=sin(q.t*23.4+t*2.1+l*.74+sign)+.55*cos(q.t*12.2-t*2.35+sign*.4)
         const r=q.scale*(1.07+escape+.18*noise),w=q.scale*(.34+.63*f+.12*noise)*(.51+q.str)
         const [fraction,width,alpha,beta,color]=l===0?[.49,r*.49,.43,.07,accent]:
           l===1?[.92,w,.76,.072,pale]:l===2?[1+.051*noise,w*.32,.24,.89,pale]:
           l===3?[1.18+.059*noise,w*.131,.61,.29,pale]:[.66+.074*noise,w*.183,.58,.28,pale]
         const x=q.x+q.c*sign*r*fraction,z=q.z+q.s*sign*r*fraction
         const y=wave(x,z,t)+.124+.007*l+.027*sin(f*5.6)
         strip(x,y,z,q.c*width*sign,0,q.s*width*sign,color,a*alpha,a*beta)
         if(l===1&&j%2===0)spot(x,y+.05,z,.19+.19*noise*.35,pale,a*.84)
      }
   }
 }
 function wingTrails(g,t,dt,night,low){
   const {s,p}=g,whale=s.mode==='ride',glide=s.mode==='glide',v=sat(abs(g.speed)/(whale?25:21))
   if(!whale&&!glide){echoes[0].length=echoes[1].length=0;return}
   const len=whale?1.18:.72,ca=cos(p.yaw),sa=sin(p.yaw)
   const color=whale?0xffdb76:night>.43?0x6bfff4:0xe0fffc
   const op=(reduced.matches?.42:1)*v
   for(let j=0;j<2;j++){
     const path=echoes[j],sign=j?1:-1
     let u=sign*3.51*(.14+.86*g.canopy),z=.75*(.26+.74*g.canopy)
     let y=2.46+u*(.048*sin(t*3)-.14*g.steer*g.canopy)
     if(whale){
       // Same fin hinge, roll, pitch and local tip as createWhale.
       const flap=sign*(.265*sin(t*1.26)-.09),bank=.043*sin(t*.84)-g.steer*.18,pitch=.062*sin(t*.91)
       const X=4.02*sign+sign*12.32*cos(flap)-1.18*sin(flap),Y=-1.14+12.32*sign*sin(flap)+1.18*cos(flap)
       const v=Y*cos(bank)+X*sin(bank)
       u=X*cos(bank)-Y*sin(bank);y=v*cos(pitch)-4.94*sin(pitch);z=4.94*cos(pitch)+v*sin(pitch)
     }
     if(dt>0){
        path.unshift({x:p.x+ca*u-sa*z,y:p.y+y,z:p.z+sa*u+ca*z,t})
        if(path.length>92)path.pop()
     }
     while(path.length&&t-path.at(-1).t>len)path.pop()
     for(let k=0;k<(low?2:3);k++){
        pen()
        for(let l=0;l<path.length;l++){
          let q=path[l],a=(t-q.t)/len,fade=(1-a)**1.38*op
          let w=(whale?.45:.134)*(1-a*.79),offset=k===2?a*sign*(whale?1.5:.29):0
          let x=q.x+offset*ca,h=q.y+a*(whale?.81:.17)*sin(q.t*11+j)+offset,z=q.z+sa*offset
          const span=k===0?w*2.52:k===1?w*.4:w*.12
          strip(x,h,z,ca*span*.16,span,sa*span*.16,k===0?color:k===1?0xffffea:color,fade*(k===0?.2:.8),fade*(k===0?.013:.54))
          if(!low&&k===0&&l%4===0)spot(x,h,z,w*3.6,color,fade*.72,1)
        }
     }
     if(dt>0&&random()<dt*(whale?28:13)*v&&path.length){
       const q=path[0]
       add(q.x,q.y,q.z,call(-.71,.71),call(-.72,1),call(-.6,.61),.45,call(.56,1.04),whale?call(.3,.83):call(.14,.29),color,2,.9)
     }
   }
   // Fine, intermittent wind filaments outside the glider silhouette.
   if(op>.62&&!low&&!whale&&!reduced.matches)for(let j=0;j<6;j++){
      const a=(t*1.07+j*.37)%1,r=4.2+1.88*sin(j*8)**2,side=j%2===0?1:-1
      pen()
      for(let k=0;k<=10;k++){
         const f=k/10,l=-24+a*28+f*5.85
         const u=side*r+.3*sin(f*2.6+a*5),y=p.y+sin(j*3.73)*2.58+.38*sin(f*2+a*4.8)
         strip(p.x+ca*u-sa*l,y,p.z+sa*u+ca*l,ca*.02,.044,sa*.02,0xfffdec,.62*sin(PI*f)*sin(PI*a)*op,.07)
      }
   }
 }
 function windColumn(x,y,z,rise,radius,tm,alpha,c,number,length,swirl,breath=0){
   for(let j=0;j<number;j++){
     const theta=j*TAU/number+tm*2.87
     for(let k=0;k<2;k++){
       pen()
       for(let i=0;i<=44;i++){
         const f=i/44,a=theta+f*swirl,h=rise+f*length
         let r=radius*(1+.14*sin(f*4.1+j+tm)+breath*f),q=sin(PI*f)**.66
         let w=(k===0?.39:.056)*q*min(2,r*.44+.61)
         let dx=r*sin(a),dz=r*cos(a)
         strip(x+dx,y+h,z+dz,.03*dx*w,w,.03*dz*w,k===0?c:0xffffef,alpha*q*(k===0?.08:.97),alpha*q*(k===0?.46:.61))
         if(k===1&&i%7===4)spot(x+dx,y+h+.13,z+dz,(.21+.123*sin(tm*6.4+i+j))*min(2,r),c,q*alpha,2)
       }
     }
   }
 }
 function pulseFx(g,t,dt,night,low){
   pulseLight.intensity=0
   for(let j=pulses.length-1;j>=0;j--){
     const a=pulses[j];a.t+=dt
     const u=a.t/a.life
     if(u>1||dist(a,g.p)>125){pulses.splice(j,1);continue}
     const i=islands[a.id],l=a.type==='lift',c=l?0x75fff4:beaconColors[a.id]
     const strength=1-smooth(.54,1,u),p=i.tower
     const end=[20,15.6,17.2,19,17.8][i.id]
     const hot=(reduced.matches?.29:1)*strength
     if(!low&&hot*54>pulseLight.intensity){
       pulseLight.position.set(a.x,a.y+1.9+sin(u*2.7)*2.56,a.z+1.3)
       pulseLight.color.set(c);pulseLight.intensity=hot*69*(.74+.18*cos(11*u))
     }
     if(!l){
       // The flame climbs from the brass pad to the lantern, then flashes outwards.
       const y=smooth(.08,.83,u)*end,h=4+smooth(0,.5,u)*8.8
       windColumn(p.x,p.y,p.z,y,4.82-y*.076,t,hot,c,low?1:2,h,6.9)
       windColumn(a.x,a.y+.22,a.z,.04,1.72,t*.83,hot,0xffe695,2,4.7,4.73,.38)
       if(u>.47){
         const k=(u-.47)/.53
         ring(p.x,p.y+end,p.z,1+14*k,.41*(1-k),c,hot)
         spot(p.x,p.y+end,p.z,21*sin(PI*k),c,hot*.85,2)
       }
     }else{
       const height=max(0,g.p.y-a.y)
       windColumn(g.p.x,g.p.y-9,g.p.z,.06,2.04,t*1.56,hot,c,low?2:3,11.47,6.02,.56)
       for(let n=0;n<2;n++)ring(g.p.x,g.p.y-1.6-n*5,g.p.z,1.4+u*3.9,.132,c,hot*.82)
     }
     for(let n=0;n<2;n++){
        let f=sat((u-.095*n)*2.62)
        if(f>=1||f<=0)continue
        const r=.52+f*(l?5.4:7.8)
        ring(a.x,a.y+.34+f*.67,a.z,r,.17*(1-f)+.022,n?0xffffd9:c,hot*(1-f*f))
        ring(a.x,a.y+.51+f*.71,a.z,r*.87,.052,0xfff4bd,hot*(1-f))
     }
     for(let k=0;k<(low?22:58);k++){
        const b=k*2.4+t*(.87+(k%5)*.54),f=(u*1.42+k*.337)%1,r=.87+2.56*f+sin(k*.5)*.27
        const x=a.x+r*sin(b),z=a.z+r*cos(b),y=a.y+f*(l?27:8)+.27
        spot(x,y,z,.19+sin(k*75)**2*.32,k%2?c:0xfff5bb,hot*sin(PI*f),k%3?2:0)
     }
   }
   for(const i of islands.slice(0,5)){
      if(!g.s.lit.includes(i.id)||dist(i.tower,g.p)>128)continue
      const {x,y,z}=i.gate,c=beaconColors[i.id]
      const fade=1-smooth(28,113,dist(i.tower,g.p))
      windColumn(x,y,z,.37,1.57,t*.35,.55*fade,c,2,5.91,6.53,.35)
      if(!low)for(let j=0;j<19;j++){
        let a=t*.87+j*2.39,h=(t*.71+j*1.46)%5.71
        spot(x+1.73*sin(a),y+.31+h,z+1.73*cos(a),.081+.096*(1+cos(j*4+t*4)),0xffe387,.9*fade*sin(PI*h/5.71),2)
      }
   }
 }
 function clear(){
    prev=null;priorMode='';clock=sample=0
    for(let a of [spray,ripples,flow,pulses,...echoes])a.length=0
    pulseLight.intensity=0
 }
 function draw(t,dt,g,cam,title,hour,quality){
   age=t
   const {p,s}=g,low=quality==='low'
   const night=1-smooth(-.23,.21,sin((hour-6)*PI/12))
   if(prev&&dist(prev,p)>34||prev&&abs(p.y-prev.y)>36||title&&priorMode!=='title')clear()
   if(priorMode!==s.mode){flow.length=0;for(let a of echoes)a.length=0}
   priorMode=title?'title':s.mode;prev={...p}
   if(!title){
     wake(g,t,dt,night,low);wingTrails(g,t,dt,night,low)
     pulseFx(g,t,dt,night,low)
   }
   for(let j=spray.length-1;j>=0;j--){
      const d=spray[j];d.t+=dt
      const u=d.t/d.life
      if(u>1||d.y<-.12){spray.splice(j,1);continue}
      d.x+=dt*d.vx;d.z+=dt*d.vz;d.y+=dt*(d.vy-.5*d.gravity*dt);d.vy-=dt*d.gravity
      const factor=d.kind===1?.4+1.24*u:1-u*.53
      spot(d.x,d.y,d.z,d.size*factor,d.c,d.a*(1-u*u),d.kind)
   }
   for(let k=ripples.length-1;k>=0;k--){
      const a=ripples[k];a.t+=dt;const u=a.t/a.life
      if(u>=1){ripples.splice(k,1);continue}
      for(let i=0;i<2;i++)ring(a.x,0,a.z,a.r*(1-(1-u)**2)*(1-.23*i),.076*(1-u)+.017,0xe2ffff,.9*(1-u),true)
   }
   if(!title&&s.mode==='swim'){
     let f=t*1.48%1
     ring(p.x,0,p.z,.45+f*.81,.049,0xdeffff,.74*(1-f),true)
   }
   const boat=s.boat
   if(dist(boat,cam)<41){
      for(let j=0;j<4;j++){
         const a=(t*.38+j*.25)%1
         pen()
         for(let n=0;n<=25;n++){
            let q=n/25,b=q*2.7+j*1.57+.41*t,r=1.36+.74*a+.085*sin(4*b+2*t),u=sin(b)*r,v=cos(b)*r*1.93
            const X=boat.x+u*cos(boat.yaw)-v*sin(boat.yaw),Z=boat.z+u*sin(boat.yaw)+v*cos(boat.yaw)
            strip(X,wave(X,Z,t)+.087,Z,(X-boat.x)*.047,0,(Z-boat.z)*.044,night>.45?0x46faff:0xf1ffff,.045,.83*sin(PI*q)*sin(PI*a))
         }
      }
   }
   if(!low){
      // Short-lived star glints belong to the sea, not to the camera.
      const x0=Math.floor(cam.x/4),z0=Math.floor(cam.z/4)
      for(let j=-9;j<=9;j++)for(let k=-9;k<=9;k++){
         const x=x0+j,z=z0+k,phase=sin(x*137.31+z*27.17)*93.47
         let a=sin(t*(2.16+cos(phase)*.56)+phase*11.78)
         if(a<.77)continue
         const X=x*4+sin(phase)*1.9,Z=z*4+cos(phase*2)*1.9
         if(floorAt(X,Z)>-.26)continue
         const alpha=smooth(.77,1,a)*(1-smooth(24,38,hypot(cam.x-X,cam.z-Z)))
         spot(X,wave(X,Z,t)+.18,Z,.25+.45*alpha,night>.43?0x58ffff:0xfffee0,alpha*.88,2)
      }
   }
   if(!title&&dist(islands[8],p)<72)for(let j=0;j<(low?24:83);j++){
     const u=(j*.37+t*(.45+.28*sin(j*3)**2))%1,x=367+sin(j*5.11)*5+u*.83,z=-264.23+u*3.1+cos(j*1.36)*1.07
     const y=floorAt(x,z)+.51+u*3.27
     spot(x,y,z,1.21+u*2.05,night>.4?0x8de5fc:0xe6ffff,.32*sin(PI*u),1)
   }
   dots.draw(renderer.domElement.height);lines.draw()
 }
 return {draw,clear,trigger}
}

