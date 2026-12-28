import * as T from 'three'
import {Solids,floorAt} from './solids.js'
import {foliageSpots,stations,yard} from './homestead.js'
import {residents,catHome} from './world.js'
import {TAU,rad,smooth,rng,clamp,ground,lands,islands,path,height,dist,mix} from './world.js'
import {V,C,Batch,group,arch,chain,star,plainMat,meshMat,navy,cream,red,wood,woodL,teal,gold,halo} from './geo.js'
import {oak,stones,palm,terrain,plantIsland,makeBackdrops} from './terrain.js'
const {sin,cos,max,min,abs,PI,floor}=Math
export const accents=[0xef3e2b,0xe24d83,0x2d919e,0xf18c2a,0x7f4cc5]
const brass=0xc98332,ink=0x273248,ivory=0xffecd1,pine=0x156a75
const palettes=[0xffcf55,0xffaac2,0x86faff,0xffad4c,0xb29fff]
export function makeSites(scene){
 const obs=[],zones=[],spinners=[],lit=[],waterfalls=[],furnaces=[],nightLights=group(scene)
 const solids=new Solids();obs.solids=solids
 const rotors=new Batch()
 for(let j=0;j<4;j++){
   const a=j*TAU/4,dx=cos(a),dy=sin(a),p=(s,t)=>[dx*s-dy*t,dy*s+dx*t,0]
   rotors.beam(p(0,0),p(7,0),.113,wood,6)
   rotors.face(p(1.65,0),p(7,0),p(7,1.57),p(1.65,.65),ivory)
   rotors.beam(p(1.65,.65),p(7,1.57),.062,wood)
   for(let k=2;k<=7;k++)rotors.beam(p(k,-.15),p(k,.39+.17*k),.058,woodL,4)
   rotors.face(p(5.97,.03),p(6.62,.03),p(6.62,1.51),p(5.97,1.4),red)
 }
 rotors.cyl(0,0,.06,.59,.44,.84,red,10,0,PI/2)
 rotors.blob(0,0,.51,.26,.26,.26,gold)
 const blades=rotors.finish(null)
 function land(i){
  const root=group(scene,i.x,0,i.z),detail=group(root),b=new Batch(),l=new Batch(),f=new Batch(),rand=rng(i.seed*7),H=(x,z)=>height(i,x,z)
  const parts=solids.forIsland(i),{box,round,beam,crown}=parts
  b.parts=parts
  const bulbs=new Batch()
  const block=(x,z,r,top,base=-12)=>obs.push({x:i.x+x,z:i.z+z,r,top,bottom:base,isle:i.id})
  const spot=(x,y,z,s,color,a)=>{const glow=halo(color,s,a);glow.position.set(x,y,z);detail.add(glow);return glow}
  const barrel=(x,y,z,s=.65)=>{
    round(x,z,s*.625,y,y+s*1.54,'barrel')
    f.cyl(x,y+s*.77,z,s*.59,s*.59,s*1.54,woodL,9)
    for(let m of [.29,1.24])f.cyl(x,y+m*s,z,s*.625,s*.625,s*.14,ink,9)
  }
  const lantern=(x,y,z,scale=1)=>{
     b.cyl(x,y+.32*scale,z,.32*scale,.37*scale,.65*scale,0xe5a160,6)
     b.cyl(x,y+.76*scale,z,.47*scale,.08*scale,.33*scale,ink,6)
     l.cyl(x,y+.34*scale,z,.336*scale,.38*scale,.49*scale,0xffe395,6)
     spot(x,y+.34*scale,z,3*scale,0xffb53c,.52)
  }
  function cottage(x,z,yaw,w=6.2,h=5.9,c=red,wall=ivory) {
    const d=.82*w,y=H(x,z),u=w*.5,v=d*.5
    block(x,z,w*.52,y+h+2.55)
    box(x,z,w+.22,d+.28,y-2.5,y+h,yaw,'cottage')
    box(x,z,w*1.16,d+.96,y+h-u*.115,y+h+u*.54+.19,yaw,'roof',.57)
    const local=(a,b,W,D,bottom,top,tag)=>box(x+a*cos(yaw)+b*sin(yaw),z-a*sin(yaw)+b*cos(yaw),W,D,y+bottom,y+top,yaw,tag)
    local(u*.58,-.14*w,1.04,1.05,h,h+.45*u+1.26,'chimney')
    local(0,v+.65,2.83,1.43,2.42,3.22,'awning')
    local(0,v+.12,1.65,.32,-.36,2.56,'door')
    bulbs.scope(x+i.x,y,z+i.z,yaw,()=>{
      if(i.id===0&&x===30&&z===29)for(let sign of [-1,1])bulbs.cyl(sign*1.083,1.232,v+.224,.132,.124,.26,0xffec99,7)
      for(let side of [-1,1]){
        bulbs.box(0,h+.194*u,side*(v*1.015+.06),.95,.93,.02,0xffe49c)
        bulbs.box(side*u*.57,h*.61,v+.091,.949,1.27,.02,0xffdb7a)
        for(let j of [-1,1])bulbs.box(side*(u+.061),h*.62,d*j*.215,.02,1.21,1.08,0xffd47d)
      }
    })
    b.scope(x,y,z,yaw,()=>{
      b.box(0,(h-2.5)/2,0,w,h+2.5,d,wall)
      b.box(0,h*.1-.6,0,w+.18,1.55,d+.18,0xa37152)
      b.box(0,h*.95,0,w+.21,.25,d+.21,wood)
      for(const side of [-1,1]){
        const X=side*u,Z=side*v
        b.tri([-u,h,Z],[u,h,Z],[0,h+.57*u,Z],wall)
        b.box(X*.53,h+.235*u,0,u*1.37,.35,d+.86,c,0,0,side*-.532)
        b.box(X*1.12,h-.06*u,0,.25,.32,d+.92,0x9d4232)
        b.box(X-.035*side,h*.44,v,.22,h*1.07,.18,wood)
        b.box(X,h*.44,-v,.17,h*1.07,.17,wood)
        b.box(0,h+.194*u,Z*1.015,.98,.95,.1,navy)
        b.box(0,h+.194*u,Z*1.027,.08,.96,.1,cream)
        b.box(0,h+.194*u,Z*1.028,.99,.083,.1,cream)
        for(let j of [-1,1]){
           b.box(X,h*.62,d*j*.215,.115,1.25,1.1,navy)
           b.box(X*1.025,h*.62,d*j*.215,.15,1.33,.089,cream)
           b.box(X*1.025,h*.62,d*j*.215,.15,.097,1.23,cream)
        }
        let a=X*.57
        b.box(a,h*.61,v,.97,1.3,.17,ink)
        b.box(a,h*.61,v+.12,.115,1.37,.14,cream)
        b.box(a,h*.61,v+.13,1,.1,.12,cream)
        for(let side2 of [-1,1])b.box(a+.68*side2,h*.61,v+.01,.35,1.4,.14,pine)
        b.box(a,h*.61-.88,v+.09,1.43,.25,.5,woodL)
        for(let j=0;j<4;j++)b.blob(a+(j-1.5)*.31,h*.61-.61,v+.16,.22,.22,.21,j%2?red:gold)
      }
      b.box(0,h+u*.53,0,.38,.38,d+1,c)
      b.box(u*.58,h+.45*u,-.14*w,.88,2.25,.89,0xbd6745)
      b.box(u*.58,h+.45*u+1.14,-.14*w,1.04,.24,1.05,ivory)
      b.box(0,1.03,v,1.56,3.31,.25,wood)
      b.box(0,.91,v+.08,1.23,3.18,.26,pine)
      b.blob(.41,1.21,v+.24,.084,.084,.082,gold)
      if(i.id===0&&x===30&&z===29){
         b.box(0,1.68,v+.217,.833,.717,.04,wood)
         b.box(0,1.68,v+.242,.696,.589,.025,navy)
         star(b,0,1.68,v+.268,.225,gold)
         for(let k of [-1,1]){
            b.box(k*1.083,1.19,v+.087,.14,.511,.21,wood)
            b.cyl(k*1.083,1.232,v+.224,.126,.117,.277,0xffb43d,7)
            b.cyl(k*1.083,1.412,v+.224,.184,.073,.104,navy,7)
            b.cyl(k*1.083,1.074,v+.224,.136,.134,.051,navy,7)
         }
      }
      for(let j=0;j<6;j++){
         b.box(-1.15+j*.46,2.95,v+.63,.47,.117,1.42,j%2?cream:c,0,.29)
         b.box(-1.15+j*.46,2.6,v+1.25,.47,.35,.134,j%2?cream:c)
      }
    })
  }
  function beacon() {
    const x=i.tx,z=i.tz,y=i.flat,col=accents[i.id],scale=[1,.78,.86,.95,.89][i.id],Y=v=>y+v*scale
    block(x,z,3.1,Y(23.6))
    round(x,z,4.225,Y(-1.26),Y(.65)+.175,'foundation')
    round(x,z,3.49,Y(.8),Y(17.82),'beacon',2.16)
    round(x,z,3.36,Y(17.46),Y(18.47),'gallery')
    round(x,z,1.96,Y(18.4),Y(21.61),'lantern')
    round(x,z,2.52,Y(21.53),Y(23.32),'beaconRoof',.32)
    round(x,z,.24,Y(23.1),Y(24.77)+.32,'spire')
    box(x,z+3.47,2.64,1,Y(3.36)-.125,Y(3.36)+.125,0,'awning')
    box(x,z+3.3,2.14,.62,Y(.5),Y(3.4),0,'door')
    for(let a of [-1,1])round(x+3.21*a,z+3,.36,y-.27,y+3,'post')
    round(x,z+4.5,1.63,H(x,z+4.5)-.72,H(x,z+4.5)+.205,'altar')
    b.cyl(x,Y(-.24),z,4.28,4.04,1.8,0xb59370,14)
    b.cyl(x,Y(.65),z,4.11,4.05,.35,cream,14)
    let stack=[[.8,3.49,navy],[1.23,3.36,cream],[5.92,2.97,col],[9.4,2.7,cream],[13.05,2.43,col],[16.5,2.23,cream],[17.7,2.18]]
    for(let j=1;j<stack.length;j++){
      const [bot,r,c]=stack[j-1],[top,rt]=stack[j]
      b.cyl(x,Y((bot+top)*.5),z,r,rt,scale*(top-bot)+.01,c,16,PI/16)
    }
    b.cyl(x,Y(17.86),z,2.3,3.28,.76*scale,navy,16)
    b.cyl(x,Y(18.31),z,3.36,3.36,.22*scale,brass,16)
    b.cyl(x,Y(19.84),z,1.78,1.78,2.84*scale,0x146073,12)
    b.cyl(x,Y(21.47),z,2.22,2.22,.39,ink,16)
    b.cyl(x,Y(22.41),z,2.52,.23,1.72*scale,col,16)
    b.cyl(x,Y(23.83),z,.125,.105,1.65,ink)
    b.blob(x,Y(24.77),z,.32,.38,.32,gold,1)
    b.ring(x,Y(19.42),z,3.21,.071,ink,PI/2)
    for(let j=0;j<16;j++){
      let a=j*PI/8,dx=sin(a),dz=cos(a)
      b.cyl(x+dx*3.2,Y(18.9),z+dz*3.2,.053,.053,1.2*scale,ink,5)
      if(j%2===0)b.cyl(x+dx*1.96,Y(19.83),z+dz*1.96,.104,.104,3.15*scale,ink,6)
    }
    for(let j=0;j<4;j++){
       const rot=j*.93-.9,X=x+(3.03-j*.26)*sin(rot),Z=z+(3.03-j*.26)*cos(rot)
       b.box(X,Y(4.72+j*3.44),Z,.83,1.45*scale,.15,ink,rot)
       b.box(X+.067*sin(rot),Y(4.72+j*3.44),Z+.067*cos(rot),.11,1.48*scale,.18,cream,rot)
    }
    b.box(x,Y(1.94),z+3.28,2.14,3.19,.43,navy)
    b.box(x,Y(1.69),z+3.5,1.71,2.66,.2,wood)
    b.box(x,Y(3.36),z+3.49,2.64,.25,1,col)
    let gateY=H(x,z+4.5)
    for(let j=0;j<2;j++){const X=x+3.21*(j?1:-1);b.cyl(X,y+.96,z+3,.32,.24,2.43,wood,7);lantern(X,y+2.16,z+3)}
    const stage=new Batch()
    stage.cyl(0,-.23,0,1.8,1.62,.6,navy,16);stage.cyl(0,.072,0,1.58,1.57,.16,brass,20)
    stage.cyl(0,.16,0,1.41,1.41,.09,teal,20)
    const altar=stage.finish(root);altar.position.set(x,gateY,z+4.5)
    const stone=new Batch();stone.ring(0,0,0,.92,.053,0xffdb71);star(stone,0,0,0,.66,0xffffaf)
    let sigil=stone.finish(root,plainMat);sigil.position.set(x,gateY+2.23,z+4.84)
    let aura=spot(x,gateY+2.1,z+5,4.9,0xffd455,.78)
    const beacon=new Batch()
    beacon.cyl(x,Y(19.87),z,1.83,1.83,2.72*scale,0xffec8a,12)
    beacon.ring(x,gateY+.23,z+4.5,1.39,.06,0x96ffff,PI/2)
    const on=group(root)
    beacon.finish(on,plainMat,false)
    let glow=halo(palettes[i.id],17,1.1);glow.position.set(x,Y(20),z+1.8);on.add(glow)
    const mat=new T.ShaderMaterial({
       uniforms:{t:{value:0},color:{value:C(palettes[i.id]).convertLinearToSRGB()},brightness:{value:1}},
       vertexShader:`varying vec2 vUv; varying float rim;
         void main(){ vUv=uv; vec4 v=modelViewMatrix*vec4(position,1.);rim=max(0.,dot(normalMatrix*normal,normalize(-v.xyz))); gl_Position=projectionMatrix*v; }`,
       fragmentShader:`uniform float t,brightness;uniform vec3 color;varying vec2 vUv;varying float rim;
         void main(){

           float streak=.58+.42*pow(.5+.5*cos(vUv.x*75.3982+vUv.y*14.-t*1.2),5.);
           float rise=pow(.5+.5*cos(vUv.y*34.-t*3.7),6.);
           float trail=mix(.08,.45,streak)*pow(rim,3.)+pow(rim,51.)*.49;
           float fade=(1.-smoothstep(.04,.97,vUv.y))*smoothstep(.0,.023,vUv.y);
           gl_FragColor=vec4(mix(color,vec3(1.),.23*rise),brightness*trail*fade*(.82+.18*rise));
         }`,
       transparent:true,blending:T.AdditiveBlending,side:T.FrontSide,depthWrite:false})
    const shaft=new T.Mesh(new T.CylinderGeometry(1.1,1.24,130,32,1,true),mat)
    shaft.position.set(x,Y(20)+65,z);on.add(shaft)
    const lampRig=group(on,x,Y(19.8),z)
    const sweepMat=new T.ShaderMaterial({
       transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.FrontSide,
       uniforms:{hue:{value:C(palettes[i.id])},opacity:{value:0}},
       vertexShader:'varying float fade;void main(){fade=1.-uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
       fragmentShader:'uniform vec3 hue;uniform float opacity;varying float fade;void main(){gl_FragColor=vec4(hue,opacity*fade*fade);}'
    })
    for(let dir of [-1,1]){
       const cone=new T.Mesh(new T.CylinderGeometry(7.83,.82,82,16,1,true),sweepMat)
       cone.position.set(dir*42,-1.46,0);cone.rotation.z=-dir*1.608
       lampRig.add(cone)
    }
    furnaces.push({lampRig,sweepMat,mat})
    const air=group(on,x,gateY,z+4.5)
    on.visible=false
    lit.push({on,sigil,air,glow,aura,base:gateY,top:Y(24.77)})
  }
  function windmill(x,z,s,rot=0){
    let y=H(x,z)
    b.scope(x,y,z,rot,()=>{
      b.cyl(0,s*5.3,0,s*3.86,s*2.23,s*13.9,ivory,12)
      b.cyl(0,s*12.3,0,s*2.89,s*2.82,s*.76,wood,12)
      b.cyl(0,s*14.1,0,s*3.15,s*.08,s*3.28,red,12)
      b.cyl(0,s*6.7,0,s*3.33,s*3.29,.46,wood,12)
      for(let j=0;j<8;j++) {
         b.box(3.1*s*sin(j*PI/4),4*s,3.1*s*cos(j*PI/4),1.14*s,1.44*s,.23,navy,j*PI/4)
      }
      b.box(0,s,3.65*s,1.7*s,3.65*s,.4,wood)
      b.cyl(0,11*s,2.31*s,.34,.34,2.67*s,wood,8,0,PI/2)
    })
    const g=group(root,x+sin(rot)*3.56*s,y+s*11,z+cos(rot)*3.56*s)
    g.rotation.y=rot;g.scale.setScalar(s)
    const rotor=blades.clone()
    g.add(rotor);spinners.push({rotor,speed:rand()*.45+.44,phase:rand()*6.28})
    block(x,z,s*3.5,y+s*15.3)
    round(x,z,s*3.91,y-1.68*s,y+12.6*s,'mill',s*2.44)
    round(x,z,s*3.16,y+12.4*s,y+15.76*s,'mill',s*.2)
    box(x+sin(rot)*3.58*s,z+cos(rot)*3.58*s,1.78,.61,y-.54,y+3*s,rot)
    box(x+sin(rot)*3.56*s,z+cos(rot)*3.56*s,s*10.7,.54,y+5.16*s,y+16.84*s,rot,'rotor')
  }
  function fence(x,z,X,Z,n){
    let last
    for(let j=0;j<=n;j++){
       let u=mix(x,X,j/n),v=mix(z,Z,j/n),y=H(u,v)
       f.box(u,y+.48,v,.2,1.47,.22,0xb96a38)
       f.box(u,y+1.19,v,.235,.26,.245,cream)
       round(u,v,.147,y-.22,y+1.32,'fence')
       const pt=[u,y+.89,v]
       if(last)beam(last[0],last[2],u,v,.23,min(last[1],pt[1])-1.22,max(last[1],pt[1])+.1,'fence')
       if(last)f.beam(last,pt,.11,0xecba79,4)
       last=pt
    }
  }
  terrain(i,root)
  if(i.main)beacon()
  if(i.id===0){
    windmill(-27,-8,1.3,.25);windmill(-44,-18,.78,-.18)
    cottage(-14,12,.46,7.1,6.1)
    cottage(-22,22,.25,6,7.4,0xe56930)
    cottage(-8,27,.16,6,5.8,0x258698)
    cottage(-17,35,.12,6.6,5.28)
    cottage(20,21,-.42,6.65,6.3,0xd55b26,0xffdc8b)
    cottage(30,13,-.61,7,5.6)
    cottage(30,29,-.52,5.5,5.5,0x13798e)
    cottage(0,-13,.4,6.2,6.3)
    cottage(-11,-22,.7,7.1,6.2,0xe4732d)
    fence(-10,18,-14,26,4);fence(9,35,13,20,7);fence(5,46,10,37,5);fence(25,-4,29,7,5)
    // Seafront pier, painted piles and mooring ropes.
    box(-15,62.16,4.85,23.1,-1.5,1.213,0,'pier')
    box(catHome.x,catHome.z,1.57,1.42,catHome.y-.28,catHome.y+.813,0,'crate')
    for(let j=0;j<32;j++)b.box(-15,1.04,51+j*.72,4.8,.34,.685,j%3===1?0xb56c3d:0xcf894c)
    for(let s of [-1,1]) {
       let X=-15+s*2.22,last
       for(let j=0;j<=5;j++){
          let Z=53+4*j
          round(X,Z,.238,-1.54,j===5||j===0?3.07:2.16,'post')
          if(j&&j<5)beam(X,Z-4,X,Z,.116,1.3,1.951,'rope')
          b.cyl(X,.32,Z,.225,.21,3.68,wood,8)
          b.cyl(X,1.91,Z,.24,.24,.26,cream,8)
          if(last&&j!==5)chain(f,last,[X,1.95,Z],.37,6,0xb89761,false)
          last=[X,1.95,Z]
          if(j===5||j===0)lantern(X,2.16,Z)
       }
    }
    for(let x of [-17,-13]){round(x,57,.143,1,7.41);b.cyl(x,3.95,57,.135,.113,6.5,wood,7);b.blob(x,7.24,57,.2,.21,.2,gold)}
    chain(b,[-17,7.23,57],[-13,7.23,57],.66,5)
    for(let j=0;j<4;j++)barrel(-16.39,1.22,67.4-j*1.27,.81)
    for(let [x,z,X,Z] of [[-18,38,8,40],[-12,17,14,20],[-10,32,0,31],[-13,57,-5.6,47]]){
       const A=[x,H(x,z)+6.1,z],B=[X,H(X,Z)+6.1,Z]
       for(const p of [A,B])round(p[0],p[2],.126,p[1]-6.23,p[1]+.22)
       for(const p of [A,B])b.cyl(p[0],p[1]-3,p[2],.13,.086,6.44,wood,6)
       chain(b,A,B,1.65,floor(dist({x,z},{x:X,z:Z})/1.38))
    }
  }

  if(i.id===1) {
    // Lantern gates and a monumental cherry tree.
    for(let j=0;j<4;j++){
      let z=10+j*9,x=-10+1.49*j,y=H(x,z),w=4.35-.31*j
      for(let a of [-1,1]){
        let X=x+a*w
        b.cyl(X,y+w*.63,z,.33,.32,w*2.25,red,10)
        b.cyl(X,H(X,z)+.18,z,.51,.47,1.77,ink,10)
        b.box(X,y+w*1.71,z,1.14,.36,1.06,gold)
        block(X,z,.42,y+w*1.7)
        round(X,z,.41,y-w*.5,y+w*1.78)
        round(X+1.28*a,z,.34,H(X+1.28*a,z)-.33,H(X+1.28*a,z)+2.52)
        lantern(X+1.28*a,H(X+1.28*a,z)+1.42,z,1.18)
        b.cyl(X+1.28*a,H(X+1.28*a,z)+.53,z,.22,.23,1.81,ink,6)
      }
      box(x,z,w*2.72,.53,y+w*1.33-.2,y+w*1.33+.2,0,'lintel')
      box(x,z,w*3.12,.9,y+w*1.78-.31,y+w*1.87+.14,0,'lintel')
      b.box(x,y+w*1.33,z,w*2.72,.39,.49,red)
      b.box(x,y+w*1.78,z,w*3.04,.62,.64,red)
      b.box(x,y+w*1.87,z,w*3.12,.27,.89,ink)
      b.box(x,y+w*1.54,z,.9,w*.44,.65,brass)
    }
    const tree=[0,0,0xf47999,0xffb1bc,0xffcad3,0xec6996]
    oak(b,20,H(20,7)-1.65,7,23,tree,rand,true)
    block(20,7,1.8,H(20,7)+17)
    for(let v of [-1,1])chain(f,[20,22,7],[20+v*13,17,10],3,9)
    for(let j=0;j<80;j++){
      let x=rand()*67-35,z=rand()*64-30
      f.blob(x,H(x,z)+.17,z,.28,.054,.27,rand()<.5?0xff96b4:0xffc6d2)
    }
  }
  if(i.id===2){
    cottage(-25,24,.45,6.85,5.23,0x457995)
    cottage(-15,35,.17,6.1,5.84,0xad4833)
    for(let j=0;j<28;j++){
       let a=rand()*TAU,r=28+rand()*35,x=sin(a)*r,z=cos(a)*r,h=2+rand()**2*12
       if(path(i,x,z)<2||x<0&&z>16)continue
       for(let j=-1;j<=1;j++){
         let s=h*(j===0?1:.51)
         round(x+j*1.14+s*.057*j,z,s*.177,H(x,z)-s*.082,H(x,z)+s*1.12,'crystal',s*.09)
         b.cyl(x+j*1.14,H(x,z)+s*.41,z,s*.17,s*.112,s,0x59b1d3,5,0,.11,-.19*j)
         b.cyl(x+j*1.14+s*.12*j,H(x,z)+s*.98,z,s*.114,0,s*.31,0xadeeff,5,0,.11,-.19*j)
       }
    }
    for(let j=0;j<3;j++){
       let x=25+j*6,z=16,y=H(x,z)
       round(x,z,1,y-1,y+5.91,'crystal',.45)
       b.cyl(x,y+2,z,1,.45,6,0x58819a,6)
       l.blob(x,y+5.23,z,.44,.68,.44,0xb8ffff,1)
    }
  }
  if(i.id===3){
    const hue=[0xe78b4e,0xaa4c35,0xcd6135,0xf18941,0xf9b65c,0xa74534]
    for(let j=0;j<22;j++){
      const a=-1+j*.239,rr=38+rand()*23,x=sin(a)*rr,z=-cos(a)*rr,y=H(x,z),s=2.6+rand()*4.36,h=6+rand()**2*23
      if(z>-.2&&x<8||abs(x)<7&&z>12)continue
      let r=s*1.23,Y=y-4
      for(let u=0;u<6;u++){
        let hh=[.37,.17,.2,.13,.07,.06][u]*(h+4),R=[.86,.82,.71,.71,.8,.78][u]*s
        round(x,z,r,Y-.02,Y+hh+.016,'mesa',R)
        b.cyl(x,Y+hh/2,z,r,R,hh+.03,hue[u],7,a)
        r=R;Y+=hh
      }
      block(x,z,s*.82,y+h)
    }
    let y=H(3,34)
    arch(b,3,y+2,34,9.2,3.1,3.54,k=>hue[k%4],-.2,14)
    for(const a of [-1,1]){
      b.cyl(3+a*9,y-.39,34+a*1.82,2.58,2.1,6.07,0xb95b36,7)
      block(3+a*9,34+a*1.82,1.86,y+6)
      round(3+a*9,34+a*1.82,2.58,y-3.43,y+2.65,'arch',2.1)
    }
    for(let k=0;k<5;k++){
      let x=21+9*cos(k*1.3),z=7+sin(k*1.3)*9
      round(x,z,2.6,H(x,z)-1.36,H(x,z)+4.08,'mesa',.68)
      b.cyl(x,H(x,z)+1.36,z,2.6,.68,5.43,0xe6b571,6)
    }
  }
  if(i.id===4){
    for(let j=0;j<5;j++){
      const x=-18+j*7,z=-19+abs(2-j)*3,y=H(x,z),h=9+rand()*19
      b.cyl(x,y+h*.41,z,h*.087,h*.061,h*.95,0xd8a1b5,10)
      b.cyl(x,y+h*.91,z,h*.43,h*.23,h*.23,[0x8640b3,0x3a62a9,0xbb458c][j%3],12)
      b.cyl(x,y+h*1.04,z,h*.23,.3,h*.08,0xbe6ac6,12)
      l.cyl(x,y+h*.81,z,h*.29,h*.42,h*.037,0x93ffef,12)
      block(x,z,h*.075,y+h)
      round(x,z,h*.088,y-h*.07,y+h*.84,'stem',h*.061)
      round(x,z,h*.43,y+h*.791,y+h*1.026,'cap',h*.23)
      round(x,z,h*.232,y+h*1.021,y+h*1.08,'cap',.3)
      for(let a=0;a<7;a++){
         let X=x+cos(a*.897)*h*.33,Z=z+sin(a*.897)*h*.33
         b.cyl(X,y+h*.69,Z,.04,.04,h*.26,ink,4)
         l.blob(X,y+h*.53,Z,.25,.65,.25,0x80fef4,1)
         spot(X,y+h*.53,Z,5.76,0x46ffe5,.92)
      }
    }
  }
  if(i.id===5){
    windmill(-6,-9,1.5,.18);windmill(18,6,1.17,.78);windmill(-26,16,.94,1.4)
    cottage(-1,18,.69,8,6.4);cottage(17,-15,1.75,7,5.7,0x158792)
    fence(29,-11,35,11,10);fence(35,11,18,29,12);fence(-13,28,-35,3,12)
    for(let j=0;j<19;j++){
       let x=rand()*36-21,z=rand()*27+12,y=H(x,z)
       round(x,z,.75,y-.21,y+1.38,'sheep')
       b.scope(x,y,z,rand()*TAU,()=>{
          b.blob(0,.74,0,.66,.61,.87,cream,1)
          b.blob(0,.96,.64,.37,.42,.41,ink,1)
          for(let s of [-1,1]){
            b.blob(s*.36,1.13,.57,.21,.1,.12,ink)
            b.blob(s*.12,1.06,.965,.052,.056,.051,cream)
            for(let k of [-1,1])b.cyl(s*.27,.21,k*.38,.079,.12,.63,ink,5)
          }
       })
    }
  }
  if(i.id===6){
    const stone=0xedd19a,cap=0xffeab2
    for(let j=0;j<14;j++){
      let a=j*TAU/14,x=sin(a)*18,z=cos(a)*18,y=H(x,z),h=rand()>.29?20-y:3+rand()*3
      b.cyl(x,y+h*.5-1,z,1.37,1.08,h+2,stone,10)
      b.box(x,y+h,z,3.3,.9,3.3,cap,a)
      b.cyl(x,y+.34,z,1.83,1.67,1.67,cap,10)
      block(x,z,1.31,y+h)
      round(x,z,1.8,y-.6,y+1.17,'plinth')
      round(x,z,1.37,y-1.8,y+h,'column',1.09)
      box(x,z,3.3,3.3,y+h-.45,y+h+.45,a,'cap')
      if(y+h>19&&j>5&&j<11)box(sin(a+.22)*17.7,cos(a+.22)*17.7,8.76,2.96,20.04,21.34,a+.22,'lintel')
      if(y+h>19&&j>5&&j<11)b.box(sin(a+.22)*17.7,20.69,cos(a+.22)*17.7,8.76,1.3,2.96,stone,a+.22)
    }
    const y=H(0,0)
    for(let j=0;j<5;j++)box(-6,0,18-j,16-j,y-3.71+j*.47,y-2.325+j*.47,0,'step')
    for(let j=0;j<36;j++){
       let a=TAU*j/36,r=6.6*cos(a)
       round(r*cos(-.7),-r*sin(-.7),.81,y+6+6.6*sin(a)-.83,y+6+6.6*sin(a)+.83,'bronze')
    }
    b.ring(0,y+6,0,6.6,.78,brass,0,-.7,0,18)
    b.ring(0,y+6,0,5.4,.21,0x088f89,0,-.7,0,18)
    const s=new Batch();star(s,0,0,0,3,0xffd760)
    const rotor=s.finish(root,plainMat);rotor.position.set(0,y+6,0);spinners.push({rotor,speed:.35,phase:0})
    for(let j=0;j<5;j++)b.box(-6,y-3+j*.47,0,18-j,1.35,16-j,stone)
  }
  if(i.id===7){
    const ivory=0xfbf0c6
    for(let j=0;j<10;j++){
       let z=22-5.17*j,y=H(0,z),w=3.1+4.42*sin(PI*(j+1)/11)
       for(let a of [-1,1])round(a*w,z,.71,y-2.36,y+1.8,'rib')
       box(0,z,1.46,5.48,y+w+.77,y+w+2.3,0,'spine')
       arch(b,0,y+1.5,z,w,1.17,.88,ivory,0,14)
       for(let a of [-1,1])b.cyl(a*w,y-.28,z,.7,.62,4.12,ivory,8)
       b.beam([0,y+w+1.58,z+2.7],[0,y+w+1.47,z-2.7],.73,ivory,8)
    }
    crown(0,H(0,-30)+2,-30,7.04,4.2,'skull')
    b.blob(0,H(0,-30)+2,-30,6.4,4.2,7.8,ivory,1)
    for(let a of [-1,1])b.blob(a*4.4,H(0,-30)+2,-34,1.21,1.6,1.48,ink,1)
  }
  if(i.id===8){
    for(let k of [-1,1]){
      for(let j=0;j<4;j++){
        const x=k*(7.5+j*3.08),z=1-j*4,y=H(x,z),h=30-y+rand()*5
        b.cyl(x,y+h*.5-1.91,z,5.3,4.9,h+3.8,0x44746a,7)
        b.cyl(x,y+h-.32,z,5.09,5.3,1.33,0x60b441,7)
        block(x,z,4.08,y+h)
        round(x,z,5.19,y-3.8,y+h+.345,'cliff',5.12)
      }
    }
    box(0,-4,13.08,20.22,29.05,32.405,0,'bridge')
    box(0,-4,8.81,20.26,32.36,32.635,0,'pool')
    b.box(0,30.65,-4,13,3.2,20,0x518674);b.box(0,32,-4,13.1,.82,20.22,0x85b442)
    b.box(0,32.5,-4,8.8,.26,20.26,0x56cfd6)
    const veil=group(root),stream=new Batch()
    // The crest rolls over the ledge, then forms a thin curtain tapering down to the creek.
    const curtainMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,opacity:.92,side:T.DoubleSide})
    const sprayMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,opacity:.94,side:T.DoubleSide})
    const sheet=new Batch()
    let lip=(x,t)=>[x*(1+.094*t),32.8-13.32*t*t+.087*cos(x*4),5.26+3.62*t+.081*sin(x*4)]
    for(let j=0;j<32;j++){
       let x=j*.28-4.48,c=[0x39b8ca,0x6cdfdd,0x46c9ce,0x70e0d5,0x3ca9c8][floor(rand()*5)]
       for(let a=0;a<13;a++){
          const top=a/13,bt=(a+1)/13
          sheet.face(lip(x,top),lip(x+.284,top),lip(x+.284,bt),lip(x,bt),c,.89+rand()*.1)
       }
    }
    let flow=sheet.finish(veil,curtainMat,false)
    flow.renderOrder=3
    const trickles=[]
    for(let j=0;j<24;j++){
      let q=new Batch()
      q.box(0,0,0,.041+rand()*.176,1.1+rand()*2.62,.094,0xcaffff)
      let beam=q.finish(veil,sprayMat,false);beam.renderOrder=4
      trickles.push({beam,x:j*.372-4.32,t:rand()})
    }
    waterfalls.push({veil,sprayMat,curtainMat,trickles,lip})
    for(let j=0;j<36;j++){
       let x=rand()*10-5,z=8.5+rand()*1.86,w=.56+rand()*.76
       stream.blob(x,H(x,z)+.24,z,w,w*.88,w,rand()<.5?0xb1f9f1:0xe3fffe,1)
    }
    const riverPoint=(a,t)=>{
       const x=a*(2.55+cos((t-9)*.147)*1.34+sin(t*.51)*.45)+2.82*sin((t-9)*.147),y=H(x,t)+.211+.033*sin(t*.79)
       return [x,y,t]
    }
    for(let n=0;n<64;n++){
       let z=n*.656+8.37
       for(let j=0;j<9;j++){
          const u=j/4.5-1,v=(j+1)/4.5-1,D=z+.656
          const color=j===0||j===8?0x90eae1:[0x20aabc,0x46cbca,0x42bcc5,0x38bdca][floor(rand()*4)]
          stream.face(riverPoint(u,z),riverPoint(u,D),riverPoint(v,D),riverPoint(v,z),color)
       }
       if(n%3===0){
          for(let s of [-1,1]){
             const [x,y]=riverPoint(s,z)
             stones(b,x,y-.35,z,.36+rand()*.82,'fall',rand)
          }
       }
       if(n%2===0){
          let x=rand()*1.32-.66
          let p=riverPoint(x,z),q=riverPoint(x+.04,z+rand()*1.64)
          stream.beam(p,q,.046,0xebfffa,4)
       }
    }
    stream.finish(root,meshMat,false)
    for(let j=0;j<13;j++){
       const x=rand()*14-7,z=4.12+rand()*2.1
       b.cyl(x,28.91,z,.055,.35,.44+rand()*2.7,0x316c58,5)
    }
    for(let x of [-2.8,2.8]){
       let y=H(x,3)
       l.blob(x,y+1,3,.32,.76,.31,0x78ffeb,1)
       spot(x,y+1,3,4.5,0x87ffee,.82)
    }
  }
  if(residents[i.id]){
     const n=residents[i.id]
     round(n.x-i.x,n.z-i.z,.49,n.y-.12,n.y+2.04,'npc').person=n.id
  }
  if(i.id===0){
    const h=yard.y
    for(const [key,w,d,b,t] of [['shop',3.2,1.53,-.22,1.18],['shop',3.81,2.17,2.35,3.73],['stove',2.51,1.53,-.21,1.52],['hen',2.97,1.68,-.22,2.29],['hammock',3.12,1.05,-.22,1.57],['bell',2.56,1.21,-.22,1.21]]){
       const {x,z}=stations[key];box(x,z,w,d,h+b,h+t,0,'garden')
    }
    for(const sign of [-1,1]){
       round(stations.shop.x+sign*1.43,34.83,.116,h+.2,h+2.81,'garden')
       round(stations.hammock.x+sign*1.54,40.55,.126,h-.13,h+2.37,'garden')
       round(17.1+sign*1.94,30.18,.148,h-.12,h+3.62,'garden')
    }
    round(25.13,36.14,.53,h-.05,h+1.06,'hen')
    round(11.77,40.04,.29,h,h+2.38,'garden')
    round(stations.post.x,stations.post.z,.54,h-.1,h+1.86,'garden')
    box(17.1,30.18,4.14,.17,h+3.05,h+3.67,0,'garden')
    round(14.76,33.26,.19,h-.12,h+1.83,'garden')
  }
  plantIsland(i,root,detail,l,obs,parts)
  b.finish(root);f.finish(detail);l.finish(detail,plainMat,false);bulbs.finish(nightLights,plainMat,false)
  zones.push({root,detail,i})
 }
 for(let i of lands)land(i)
 obs.forage=foliageSpots(solids)
 makeBackdrops(scene)
 function update(time,camera,s,hour=10){
   const night=1-smooth(-.095,.145,sin((hour-6)*PI/12))
   nightLights.visible=night>.37
   for(let [j,{lampRig,sweepMat,mat}] of furnaces.entries()){
      mat.uniforms.t.value=time;mat.uniforms.brightness.value=.51-.072*night
      lampRig.visible=night>.02;lampRig.rotation.y=.54*time+1.5*j;sweepMat.uniforms.opacity.value=.48*night
   }
   for(let v of zones){
     let d=dist(v.i,camera.position)-v.i.r
     v.root.visible=d<468;v.detail.visible=d<118
   }
   for(let {rotor,speed,phase} of spinners)rotor.rotation.z=time*speed+phase
   lit.forEach(({on,sigil,air,glow,aura,base},j)=>{
     let active=s.lit.includes(j)
     const i=islands[j],y=base+2.22+.28*sin(time*2),eye=camera.position
     const size=smooth(1.42,3.22,Math.hypot(eye.x-i.gate.x,eye.y-y,eye.z-i.gate.z-.34))
     const close=s.p&&dist(s.p,i.gate)<1.47&&abs(s.p.y-base)<2.78
     on.visible=active;sigil.visible=aura.visible=!active&&size>.02&&!close
     sigil.rotation.y=time*1.7;sigil.position.y=y;sigil.scale.setScalar(size)
     aura.material.opacity=size*(.7+.21*sin(time*3));glow.material.opacity=.81+.15*sin(time*1.4)
     air.position.y=base+((time*3)%4);air.rotation.z=.08*sin(time*2.5)
   })
   for(let {veil,curtainMat,sprayMat,trickles,lip} of waterfalls){
     const cave=islands[8],p=s.p
     const inside=p&&Math.abs(p.x-cave.x)<8.5&&p.z<cave.z+10.6&&p.z>cave.z-6&&p.y<31
     curtainMat.opacity=inside?.11:.95;sprayMat.opacity=inside?.14:.94
     if(!veil.parent.visible)continue
     for(let {beam,x,t} of trickles){
        const f=(t+time*.932)%1,q=.208+f*.744,r=lip(x,q)
        beam.position.set(r[0],r[1],r[2]+.098)
        beam.rotation.x=-Math.atan(3.62/(26.64*q));beam.scale.y=Math.min(1.16,(1-f)*6,f*7)
     }
   }
 }
 return {update,obs,zones,lit,solids}
}
export {floorAt}
