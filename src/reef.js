import * as T from 'three'
import {Batch,group,halo,star,plainMat} from './geo.js'
import {rng,TAU,dist} from './world.js'
import {floorY} from './diving.js'
const {sin,cos,PI}=Math
export function seabed(d,renderer,quality){
 const i=d.i,rand=rng(1207+i),scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.07,100)
 const low=quality==='low',motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
 const ground=(x,z)=>floorY(i,x,z)
 const terrain=new Batch(),lit=new Batch()
 const palette=[0x117fa1,0x12567e,0x293675]
 const fog=new T.Color(palette[i])
 scene.fog=new T.FogExp2(fog,.046)
 const uniforms={clock:{value:0},light:{value:0},tone:{value:fog}}
 // Batch the reef into one mesh and compute its moving light field per vertex.
 const reefMat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexColors:true,
 vertexShader:`
 uniform float clock,light;
 uniform vec3 tone;
 varying vec3 tint;
 void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    vec4 eye=viewMatrix*p;
    vec3 n=mat3(modelMatrix)*normal;
    vec2 a=p.xz+vec2(p.y*.5,clock*.38);
    float rip=sin(a.x*3.+sin(a.y*3.2+clock))+sin(a.y*2.+sin(a.x*2.5-clock));
    float beam=smoothstep(.77,.99,-normalize(eye.xyz).z)*light;
    float sun=abs(dot(n,normalize(vec3(.45,1.,.28))));
    float shade=.58+.42*sin(.54*p.x+.32*p.y+.37*clock+sin(p.z*.43+clock*.22));
    vec3 water=vec3(.53,.91,1.)*(.46+.65*sun+shade*.39)+vec3(.18,.57,.55)*max(0.,1.-abs(rip)*2.)*shade;
    float dst=length(eye.xyz);
    vec3 painted=color*(water+vec3(1.6,1.18,.75)*beam*(1.-smoothstep(0.,24.,dst)));
    tint=mix(painted,tone,1.-exp(-.0019*dst*dst));
    gl_Position=projectionMatrix*eye;
 }`,
 fragmentShader:`
 varying vec3 tint;
 void main(){gl_FragColor=vec4(tint,1.);
 #include <colorspace_fragment>
 }`})
 const sky=new T.Mesh(new T.SphereGeometry(74,32,20),new T.ShaderMaterial({side:T.BackSide,uniforms,depthWrite:false,
 vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 ray;uniform vec3 tone;uniform float clock;
 void main(){
   vec3 v=normalize(ray);
   float sun=max(0.,dot(v,normalize(vec3(-.58,.82,-.6))));
   vec2 uv=v.xz/max(.08,v.y);
   float wave=sin(uv.x*17.+sin(uv.y*31.+clock)*2.)+sin(uv.y*25.+sin(uv.x*22.-clock*1.6));
   float rays=sin(v.x*29.+v.y*18.+sin(v.z*35.+clock*.3));
   vec3 c=mix(tone,tone*1.56,smoothstep(-.12,.32,v.y))+vec3(.13,.66,.74)*(pow(sun,7.)*(.78+.19*rays)+.49*smoothstep(.27,.98,v.y));
   c+=smoothstep(.16,.71,v.y)*(.16*wave+.45*pow(sun,46.));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`}))
 scene.add(sky)
 for(let x=-50;x<50;x++)for(let z=-55;z<40;z++){
    const v=(a,b)=>[a,ground(a,b),b]
    terrain.face(v(x,z),v(x+1,z),v(x+1,z+1),v(x,z+1),[0x9adac5,0x6aa9aa,0x7594b5][i],.82+rand()*.18)
 }
 const block=(x,z,r,high,low=-50)=>d.blocks.push({x,z,r,top:high,low})
 function fan(x,y,z,r,spin){
   const col=[0xff5940,0xf95780,0xff9935,0xdb60b3,0xff7343][Math.floor(rand()*5)]
   terrain.scope(x,y,z,spin,b=>{
     function fork(u,v,a,length,width,level){
       const h=u+sin(a)*length,t=v+cos(a)*length
       b.beam([u,v,0],[h,t,0],width,col,5,width*.7)
       if(level>0)for(const sign of [-1,1])fork(h,t,a*.55+sign*(.34+rand()*.62),length*.73,width*.72,level-1)
       else b.blob(h,t,0,width,width*1.5,width,0xffcb78)
     }
     fork(0,0,0,r*.42,r*.075,3)
   })
 }
 const path=[{x:0,z:14},...d.points]
 function clear(x,z,r){
   for(let j=1;j<path.length;j++){
     const a=path[j-1],b=path[j],dx=b.x-a.x,dz=b.z-a.z
     const f=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)))
     if(Math.hypot(x-a.x-f*dx,z-a.z-f*dz)<r+1.1)return false
   }
   return d.vents.every(o=>dist(o,{x,z})>r+1)
 }
 for(let j=0;j<(low?132:206);j++){
   const x=rand()*66-33,z=rand()*64-40,y=ground(x,z)
   const r=.35+rand()**2*2.7
   if(!clear(x,z,r))continue
   terrain.blob(x,y-.13,z,r,r*.85,r*.87,[0x325479,0x317883,0x536691][j%3],1,0,0,0,.21)
   if(r>.72)block(x,z,r,y+r*.91)
   if(j%3===0)fan(x,y+r*.45,z,r*.8+.6,rand()*PI)
   else for(let k=0;k<4;k++){
     const u=x+sin(k*1.7)*r*.54,v=z+cos(k*1.7)*r*.56
     if(j%3===1){
       terrain.cyl(u,y+r*.68,v,.21,.33,.76,0xc75bbb,7)
       terrain.ring(u,y+r*.68+.38,v,.28,.058,0xffab8b,PI/2,0,0,9)
     }else terrain.blob(u,y+r*.53,v,.21,.5+rand()*1.05,.15,0x58cd8e,0,0,.38*cos(k),.38*sin(k))
   }
 }
 for(let j=0;j<310;j++){
    const x=rand()*52-26,z=rand()*54-35,y=ground(x,z)
    if(j%9===0)star(terrain,x,y+.16,z,.33,0xff9c42,5)
    else terrain.blob(x,y+.01,z,.12+rand()*.33,.09,.19,0x7fb09c)
 }
 const stone=0x4b8091,rim=0x9bbda8,gilt=0xf9ae4c
 function arch(x,z,r){
   const y=ground(x,z)
   for(const sign of [-1,1]){
     const u=x+sign*r
     terrain.cyl(u,y+r*.5,z,.84,.65,r+1,stone,8)
     for(let n=0;n<3;n++)terrain.cyl(u,y+r*n*.49,z,.91,.94,.4,rim,8)
     block(u,z,.94,y+r+1)
     fan(u,y+r+.3,z,1.6,.6*sign)
   }
   for(let n=0;n<13;n++){
     const a=PI*n/12,u=x+cos(a)*r,v=y+r+r*sin(a)
     terrain.box(u,v,z,1.24,r*.308,1.44,n===6?gilt:rim,0,0,a)
     block(u,z,.82,v+.67,v-.67)
   }
 }
 if(i===0){
   arch(0,-3,4);arch(0,-16,3)
   for(const sign of [-1,1])for(let j=0;j<4;j++){
     const x=sign*(4+j*.95),z=8-j*3
     if(clear(x,z,1.8)){fan(x,ground(x,z),z,3.9,.27*sign);block(x,z,.95,ground(x,z)+3.4)}
   }
 }else if(i===1){
   for(const side of [-1,1]){
     const x=side*15,y=ground(x,-10)
     for(let n=0;n<12;n++){
       const z=-21+n*1.85,u=x-side*.087*(n-6)**2,h=2+rand()*3
       terrain.beam([u,y-1,z],[u+side*1.7,y+h,z],.3,0x744438)
       block(u+side*.84,z,1.03,y+h)
       for(let k=0;k<3;k++)terrain.box(u+.42*side*k,y+k*.62,z,.45,.54,2.15,0xb66f43,0,0,-side*.42)
     }
     terrain.beam([x,y,-11],[x+side*2,y+15,-11],.39,0xaa6643,9,.15)
     block(x+side,-11,1.34,y+15)
     terrain.beam([x-4,y+12,-11],[x+5,y+12,-11],.18,gilt)
     terrain.tri([x-3,y+11.8,-11],[x+4,y+11.8,-11],[x+side*3,y+6,-12],0xe79b73)
     terrain.beam([x,y+14,-11],[x,y+2,-20],.055,0x443943)
   }
   arch(1,-19,3)
 }else{
   for(let j=0;j<12;j++){
      const x=(j%2?1:-1)*(16+rand()*4),z=3-Math.floor(j/2)*7,y=ground(x,z)
      terrain.box(x,y+2,z,4,6,4,0x8399b8)
      terrain.cyl(x,y+6,z,4,.13,2.5,0x824573,4,PI/4)
      block(x,z,3,y+7.3)
      for(let k=0;k<2;k++)lit.box(x-.95+k*1.9,y+3,z+2.02,.67,1,.06,0xffdd92)
   }
   arch(0,-31,4)
   terrain.cyl(0,-21,-31,1.5,.6,2.3,gilt,12)
   terrain.ring(0,-22,-31,1.45,.17,0xffce67,PI/2)
   block(0,-31,1.6,-19,-22.4)
 }
 terrain.finish(scene,reefMat,false);lit.finish(scene,plainMat,false)

 function glow(parent,x,y,z,size,col,opacity){
    const m=halo(col,size,opacity)
    m.position.set(x,y,z);parent.add(m)
 }
 const pickups=d.points.map(o=>{
    const root=group(scene,o.x,o.y,o.z),b=new Batch()
    if(o.id!==3){
      b.box(0,0,0,1,.68,.08,0xfff1b8)
      for(const sign of [-1,1])b.beam([0,-.06,.06],[sign*.49,.34,.06],.033,0xae5022)
      b.blob(0,-.045,.08,.115,.115,.05,0xf54924,1)
      b.ring(0,0,0,.81,.039,0xffce48)
      star(b,0,.83,0,.18,0xfff6d8)
      glow(root,0,0,-.1,4,0xffb22b,.82)
    }else{
      b.box(0,-.1,0,2,1.18,1.23,0x9b3e24)
      b.cyl(0,.48,0,.615,.615,2,0xad5b2e,12,0,0,PI/2)
      for(let n of [-1,1]){
        b.box(.78*n,-.07,0,.18,1.31,1.3,gilt)
        b.ring(.78*n,.48,0,.61,.12,gilt,0,PI/2)
      }
      b.box(0,.43,0,2.08,.12,1.31,gilt)
      b.box(0,.28,.68,.39,.46,.1,0xffdf71)
      b.box(0,.28,.75,.09,.2,.05,0x422c32)
      b.blob(0,.365,.753,.083,.088,.032,0x3c251c,1)
      for(const y of [-.64,-.32,0])b.box(0,y,.62,1.95,.021,.02,0x692b1c)
      b.box(0,-.677,0,1.98,.075,1.25,0x663a2c)
      for(const sign of [-1,1]){
         for(const y of [-.53,.1,.71])b.blob(.78*sign,y,.665,.055,.055,.04,0xffeba3,1)
         b.box(sign*1.01,.1,0,.035,.15,1.3,0x693515)
         star(b,sign*.44,-.16,.65,.135,0xffcd64)
      }
      block(o.x,o.z,1.15,o.y+1,o.y-.7)
      glow(root,0,1,0,5,0xffbe40,.7)
    }
    b.finish(root,o.id===3?reefMat:plainMat,false)
    return root
 })
 const sparks=new Batch()
 for(let n=0;n<24;n++){
   const a=n*TAU/24
   star(sparks,sin(a),rand()*1.7-1,cos(a),.086,n%2?0xffce52:0xfff6bf)
 }
 const flash=sparks.finish(scene,plainMat,false)
 const vents=d.vents.map(v=>{
   const root=group(scene,v.x,v.y,v.z),b=new Batch()
   for(let j=0;j<6;j++)b.blob(cos(j)*.4,-1.94,sin(j)*.4,.28,.73,.32,0x69ffdc,0,0,.32*sin(j),-.32*cos(j))
   b.ring(0,0,0,.59,.033,0x77ffff)
   b.box(0,0,0,.15,.67,.1,0xcbffff);b.box(0,0,0,.67,.15,.1,0xcbffff)
   glow(root,0,0,0,3.5,0x1bffca,.6)
   b.finish(root,plainMat,false);return root
 })
 const schools=[]
 for(let j=0;j<(low?4:8);j++){
   const b=new Batch(),col=[0xffb22a,0xff724d,0x77f2dd,0x7acbff][j%4]
   for(let n=0;n<8;n++){
      const x=rand()*6-3,y=rand()*1.4-1,z=rand()*2.8,r=.25+rand()*.29
      b.blob(x,y,z,r,r*.59,r*.32,col,1)
      b.blob(x-r,y,z,r*.38,r*.59,.048,col)
      b.blob(x-.09,y,z,r*.21,r*.58,r*.336,0xfffaca)
      b.blob(x+r*.53,y+.05,z,.056,.056,r*.32,0x0c3256)
      b.tri([x,y,z],[x-r*.46,y+r*.86,z],[x-r*.69,y,z],col)
   }
   schools.push(b.finish(scene,reefMat,false))
 }
 const jellies=[]
 for(let n=0;n<(low?3:7);n++){
    const root=group(scene,(n%2?1:-1)*(5+rand()*8),-3-rand()*3,5-n*5),b=new Batch()
    b.blob(0,0,0,.74,.55,.74,0xf5a8ff,2)
    b.ring(0,-.18,0,.68,.05,0xffd6ee,PI/2)
    for(let a=0;a<6;a++)for(let k=0;k<4;k++){
       const end=v=>[cos(a)*.42+.12*sin(v*2+a),-.18-v*.41,sin(a)*.42]
       b.beam(end(k),end(k+1),.031,0xe09cfb,4)
    }
    b.finish(root,plainMat,false);glow(root,0,0,0,4,0xfc80ff,.45)
    jellies.push({root,y:root.position.y})
 }
 const dust=new T.BufferGeometry(),points=new Float32Array((low?430:1050)*3)
 for(let j=0;j<points.length;j+=3){points[j]=rand()*54-27;points[j+1]=-rand()*d.site.depth;points[j+2]=rand()*58-36}
 dust.setAttribute('position',new T.BufferAttribute(points,3))
 const snow=new T.Points(dust,new T.PointsMaterial({color:0xbcffff,transparent:true,opacity:.68,size:.052,depthWrite:false}))
 scene.add(snow)
 const shafts=new Batch()
 for(let n=0;n<18;n++){
   const x=rand()*58-34,z=rand()*44-30,r=rand()*2+.24
   shafts.face([x,0,z],[x+r,0,z],[x+r+22,-32,z],[x+20,-32,z],0x72f8ff)
 }
 shafts.finish(scene,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.06,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}),false)
 return {
   render(w,h){
     const t=motion?d.time:0
     camera.aspect=w/h;camera.updateProjectionMatrix()
     camera.position.copy(d.p);camera.rotation.set(-d.pitch,-d.yaw,0,'YXZ')
     sky.position.copy(camera.position)
     uniforms.clock.value=t;uniforms.light.value=d.lamp?1:0
     const f=Math.min(1,-d.p.y/d.site.depth)
     fog.set(palette[i]).multiplyScalar(1.46-f*.96)
     snow.position.y=sin(t*.43)*.75
     const since=d.time-d.burst
     flash.visible=motion&&since<.64
     if(flash.visible){
        flash.position.copy(d.origin);flash.position.y+=since*1.9
        flash.scale.setScalar(.22+since*2.5);flash.rotation.y=since
     }
     pickups.forEach((m,j)=>{
       m.visible=j===3?d.mask===7&&!d.done:!(d.mask&1<<j)
       if(j<3){m.quaternion.copy(camera.quaternion);m.position.y=d.points[j].y+.13*sin(t*2)}
     })
     vents.forEach((m,j)=>{m.visible=d.vents[j].ready<=d.time;m.rotation.y=-d.yaw})
     schools.forEach((m,n)=>{
       const a=t*.23+n*1.95+.72
       m.position.set(9*sin(a),-2.6-.89*(n%3)+.6*cos(a*2)-i*n*.6,1-n*5+4*cos(a))
       m.rotation.y=Math.atan2(5*sin(a),9*cos(a))+.1*sin(t*7)
     })
     jellies.forEach(({root,y},j)=>{root.position.y=y+.39*sin(t*1.3+j);root.scale.y=1+.13*cos(t*2+j);root.rotation.z=.16*sin(t+j)})
     renderer.render(scene,camera)
   },
   dispose(){
     const materials=new Set()
     scene.traverse(m=>{if(!m.isSprite)m.geometry?.dispose();if(m.material&&m.material!==plainMat)materials.add(m.material)})
     materials.forEach(m=>m.dispose())
   }
 }
}
