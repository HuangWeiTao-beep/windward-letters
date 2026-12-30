import * as T from 'three'
import {Batch,group,C,V,chain,star,halo,ellipseShadow,meshMat,plainMat,teal,red,gold,cream,wood,woodL,navy} from './geo.js'
import {TAU,rad,rng,clamp,sat,dist,mix,ground,bearing,wrap} from './world.js'
const {abs,cos,sin,PI,sqrt,min,max,pow}=Math
const coral=0xef4028,orange=0xff9b24,ivory=0xfff6cb,deep=0x122e42,ocean=0x107485
export function createBoat(scene) {
 const root=group(scene),body=new Batch(),sail=new Batch(),rig=group(root,0,.54,-.66),trim=new Batch()
 // The two chines meet in a raised prow. Deck, gunwales and paint share the same sections.
 let prev,steps=[[-3.27,.025,1.48],[-2.87,.405,1.24],[-2.25,.8,.99],[-1.25,1.094,.81],[0,1.24,.715],[1,1.23,.72],[1.95,1.08,.83],[2.59,.84,.97]]
 for(let [z,w,h] of steps){
    const r=[[-w,h,z],[-w*.98,h-.21,z],[-w*.962,h-.37,z],[-w*.87,h*.24-.11,z*.95],[-w*.65,-.38,z*.86],[0,-.68,z*.77]]
    const curr=r.concat(r.slice(0,-1).reverse().map(([x,y,z])=>[-x,y,z]))
    if(prev){
       for(let k=0;k<10;k++){
         let j=min(k,9-k)
         body.face(prev[k],curr[k],curr[k+1],prev[k+1],[0xb65d31,ivory,0x14767f,deep,deep][j])
       }
       body.face(prev[0],prev[10],curr[10],curr[0],0xd7934d)
       for(let j of [0,10]){
         body.beam(prev[j],curr[j],.083,0xffb449)
         body.beam(prev[j===0?2:8],curr[j===0?2:8],.047,orange)
       }
       for(let k=1;k<5;k++){
          let t=k/5
          const f=(a,b)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)+.014,mix(a[2],b[2],t)]
          body.beam(f(prev[0],curr[0]),f(prev[10],curr[10]),.014,0x79402c,4)
       }
    }
    prev=curr
 }
 for(let j=0;j<5;j++)body.face(prev[j],prev[j+1],prev[9-j],prev[10-j],[wood,cream,teal,navy,navy][j])
 body.beam([0,.99,-2.41],[0,1.87,-3.85],.106,wood,8,.064)
 body.beam([0,1.85,-3.8],[0,-.31,-2.52],.077,0xe2ab54)
 body.blob(0,1.91,-3.87,.18,.21,.18,gold,1)
 body.box(0,.07,2.56,.145,1.6,.48,wood,0,-.22)
 body.box(0,.94,2.17,.18,.16,1.21,woodL,0,0)
 body.box(0,.94,.89,2.2,.16,.48,0xa35637)
 body.box(0,.98,-1.41,1.84,.15,.52,0x995134)
 for(let d of [-1,1]){
    body.beam([1.06*d,.7,1.79],[1.13*d,.57,-.97],.047,deep)
    for(let n of [0,1,2])body.blob(d*1.244,.48,1.27-n*.72,.137,.23,.18,n===1?ivory:coral,1)
    body.box(.82*d,1.06,.89,.16,.1,.53,0xffda85)
 }
 for(let k=0;k<3;k++)body.ring(.64,.92+k*.087,1.85,.28,.045,0xf8cd8c,PI/2)
 body.cyl(-.64,1.27,1.71,.292,.292,.84,woodL,8)
 for(let j=0;j<2;j++){body.cyl(-.64,1.01+j*.52,1.71,.309,.309,.096,deep,8)
 }
 for(let j=0;j<4;j++){
    let a=j*PI*.5
    if(j===0)body.ring(0,.57,2.574,.344,.094,coral,0,0,0,20)
    body.box(sin(a)*.345,.57+cos(a)*.345,2.59,.159,.16,.191,cream,0,0,-a)
 }
 body.cyl(-.92,1.48,2.03,.058,.049,1.32,wood,6)
 body.cyl(-.92,2.13,2.03,.132,.147,.29,0xffde70,6)
 body.cyl(-.92,2.33,2.03,.21,.03,.15,navy,6)
 const lamp=halo(0xffbb38,1.83,.62);lamp.position.set(-.92,2.14,2.07);root.add(lamp)
 body.cyl(0,3.48,-.66,.104,.061,6.04,0x92502c,9)
 body.blob(0,6.55,-.66,.14,.17,.14,gold,1)
 body.beam([0,6.22,-.66],[0,1.82,-3.8],.021,wood,5)
 for(let sign of [-1,1])body.beam([0,5.87,-.66],[sign*1.14,.82,.31],.021,0x764231,4)
 body.finish(root)
 const point=(u,v,z=0)=>[-.1-(1-v)*u*3.17-.17*v,1.23+v*4.22+u*.43*(1-v),-.48*sin(PI*u)*(1-v)+z]
 for(let j=0;j<11;j++)for(let i=0;i<12;i++){
   let a=i/12,b=(i+1)/12,c=j/11,d=(j+1)/11
   let col=j===1||j===10||i===11||i===0?ivory:j===0?0xf99d2a:i===1?0xff6829:j===2?0xf47c23:coral
   sail.face(point(a,c),point(a,d),point(b,d),point(b,c),col,(i===2||i===6||i===9)?.936:1)
 }
 sail.beam([.28,1.17,.01],[-3.55,1.63,0],.062,wood,7)
 sail.beam([-.25,5.5,.025],[-3.36,1.74,.03],.032,0xe39e5c,6)
 // The courier insignia follows the curved surface of the sail.
 const convert=(x,y)=>{
    let v=(y-1.23-(-.1-x)*.435/3.17)/4.2
    let u=(-.1-.17*v-x)/(3.17*(1-v))
    return [x,y,-.48*sin(u*PI)*(1-v)+.053]
 }
 const pts=[[-1.95,2.84],[-1.46,2.86],[-1.24,3.47],[-1.11,2.98],[-.59,3.2],[-1.03,2.67],[-1.26,2.25],[-1.38,2.59]]
 for(let j=0;j<8;j++)sail.tri(convert(...pts[j]),convert(...pts[(j+1)%8]),convert(-1.28,2.83),ivory)
 const cloth=sail.finish(rig)
 const original=cloth.geometry.getAttribute('color'),blue=original.clone()
 for(let n=0;n<blue.count;n++)if(blue.getY(n)<.18)blue.setXYZ(n,.012,.39,.56)
 const stars=new Batch()
 for(const [x,y,r] of [[-.61,3.9,.1],[-1.86,2.2,.127],[-.44,2.01,.075]]){
   const p=convert(x,y);star(stars,p[0],p[1],p[2]+.02,r,cream)
 }
 const constellation=stars.finish(rig,plainMat,false)
 let flag=group(root,0,6.32,-.66)
 trim.face([0,.16,0],[.79,.17,.08],[.75,-.21,.1],[0,-.2,0],coral)
 trim.tri([.75,.17,.08],[.76,-.21,.1],[1.69,.06,.39],coral)
 trim.finish(flag)
 const shadow=ellipseShadow(scene,5.5,10,.89)
 return {root,rig,award(on){constellation.visible=on;const a=on?blue:original;if(cloth.geometry.attributes.color!==a)cloth.geometry.setAttribute("color",a)},update(p,t,speed,steer=0){
    root.position.set(p.x,.055+.08*sin(t*1.83+p.x*.7)+.04*cos(t*3+p.z*.61),p.z)
    root.rotation.set(.029*sin(t*1.8+p.x*.7)+speed*.0022,-p.yaw,.048*cos(t*1.57)-steer*sat(abs(speed)/8)*.124,'YXZ')
    rig.rotation.y=-.55-.74*sat(abs(speed)/11)-.054*sin(t*2.8)
    flag.rotation.y=-.49-.38*sin(t*4.33);flag.rotation.z=.088*sin(t*6.68)
    shadow.position.set(p.x,.142,p.z);shadow.rotation.set(-PI/2,0,-p.yaw,'YXZ')
 }}
}
export function gardenTools(root){
 const handle=group(root,-.22,.954,-.451),can=new Batch(),hoe=new Batch()
 hoe.beam([0,-.12,.11],[0,.1,-1.47],.047,0xc36d32,8)
 hoe.beam([0,.025,-.88],[0,.091,-1.35],.056,0xffb13e,7)
 hoe.box(0,-.047,-1.421,.372,.403,.09,0x54738a,.02,.38)
 hoe.box(0,-.252,-1.511,.397,.059,.102,0xbac9cc,.02,.38)
 can.cyl(0,-.14,-.27,.273,.262,.42,0x199d9d,12)
 can.cyl(0,.073,-.27,.284,.273,.064,0xffbe34,12)
 can.cyl(0,.11,-.27,.209,.21,.017,0x175b60,12)
 can.ring(0,-.044,.008,.177,.032,0xfbb343,0,Math.PI/2)
 can.beam([0,-.261,-.447],[0,.008,-.966],.088,0x29b4ae,9,.054)
 can.beam([0,.004,-.944],[0,.068,-1.054],.063,0xffb94a,9,.133)
 const a=hoe.finish(handle),b=can.finish(handle)
 return (job,mode)=>{
   const working=job&&mode==='foot'
   handle.visible=!!working&&['till','water'].includes(job.kind)
   if(!working)return 0
   const u=sat(job.age/.58),bend=sin(PI*u)
   a.visible=job.kind==='till';b.visible=!a.visible
   handle.rotation.x=a.visible?.4*cos(2*PI*u)-.083:-bend*.637
   handle.position.y=.983-bend*.13;handle.position.z=-.324-.134*bend
   return bend
 }
}
export function createKid(scene) {
 const root=group(scene),body=group(root,0,.78),b=new Batch()
 const tool=gardenTools(root)
 const tan=0xffbc82,boots=0x663f37,coffee=0x482c35,hair=0x3e2632
 b.cyl(0,.14,0,.315,.211,.53,0xffaa16,9)
 b.cyl(0,-.106,0,.322,.311,.076,0xf55921,9)
 b.blob(0,.41,0,.31,.18,.27,orange,2)
 b.cyl(0,.49,0,.276,.261,.16,coral,12)
 b.blob(0,.78,-.018,.344,.327,.327,tan,2)
 b.blob(0,.87,.086,.378,.361,.355,hair,2)
 for(let a of [-1,1]) {
    b.blob(a*.31,.747,-.057,.093,.117,.086,tan,1)
    b.blob(a*.285,.847,-.128,.09,.168,.123,hair,1)
    b.blob(a*.119,.795,-.315,.038,.064,.027,deep,2)
    b.blob(a*.124,.819,-.339,.012,.015,.009,0xffffff)
    b.blob(a*.19,.715,-.269,.061,.026,.032,0xf68a69,1)
    b.beam([.147*a,.411,.137],[.225*a,.08,-.145],.048,boots,5)
 }
 b.blob(0,.653,-.301,.049,.016,.014,coffee)
 b.blob(0,1.075,0,.421,.284,.407,0xd9372a,2)
 b.cyl(0,1.03,0,.427,.424,.102,0x7d3124,14)
 b.cyl(0,1.015,-.087,.454,.455,.044,0xff802a,16)
 b.blob(0,1.327,.0,.083,.05,.084,ivory)
 for(let a of [-1,1]){
    b.cyl(a*.173,1.142,-.344,.128,.131,.087,brassColor(),12,0,PI*.5)
    b.cyl(a*.173,1.142,-.393,.098,.092,.02,0x52bbcd,12,0,PI*.5)
    b.blob(a*.173-.031,1.17,-.41,.037,.023,.024,ivory,1)
 }
 function brassColor(){return 0xffbe36}
 for(let j=0;j<3;j++){
   const x=.27+j*.074,y=1.121+j*.127
   b.blob(x,y,.014,.084,.167-j*.023,.037,ivory,1,0,0,-.72)
 }
 b.box(0,.16,.271,.419,.435,.243,0x754335)
 b.box(0,.187,.291,.386,.415,.265,0xcd7135)
 b.box(0,.252,.439,.43,.19,.052,0x8e4929)
 b.box(0,.182,.479,.079,.088,.037,0xffd369)
 b.box(0,.333,.396,.278,.166,.027,ivory,.0,.02,.19)
 b.beam([-.205,.313,.283],[.205,.313,.283],.047,0xf9cd81,7)
 b.finish(body)
 let scarf=new Batch(),neck=group(body,0,.459,.25)
 scarf.face([-.103,-.04,0],[.086,.073,0],[.245,.058,.45],[.037,-.112,.48],coral)
 scarf.face([.245,.058,.45],[.037,-.112,.48],[.173,-.16,.89],[.373,-.069,.88],coral)
 scarf.tri([.173,-.16,.89],[.373,-.069,.88],[.47,-.205,1.18],coral)
 scarf.finish(neck)
 let limbs=[]
 for(let a of [-1,1]){
   const arm=group(body,a*.263,.364,-.003),leg=group(root,a*.134,.715,.0),calf=group(leg,0,-.31,0)
   let e=new Batch()
   e.cyl(0,-.136,0,.11,.121,.32,0xffa913,8)
   e.cyl(0,-.313,0,.105,.099,.12,ivory,7)
   e.blob(0,-.435,-.035,.098,.147,.111,0x754035,1)
   e.finish(arm)
   let p=new Batch()
   p.cyl(0,-.173,0,.128,.139,.368,navy,8)
   p.finish(leg)
   let q=new Batch()
   q.cyl(0,-.137,0,.091,.104,.241,cream,8)
   q.cyl(0,-.254,0,.114,.12,.19,boots,7)
   q.blob(0,-.308,-.047,.134,.107,.199,boots,1)
   q.cyl(0,-.152,0,.133,.132,.056,0xac572d,8)
   q.finish(calf)
   limbs.push({arm,leg,calf,a})
 }
 const wings=group(root,0,2.66,0),kite=new Batch()
 for(let a of [-1,1]){
   let p=(x,y,z)=>[x*a,y,z],nose=p(0,.26,-1.13)
   kite.tri(nose,p(3.53,-.21,.73),p(2.35,-.077,.81),coral)
   kite.tri(nose,p(2.35,-.077,.81),p(1.94,0,.81),gold)
   kite.tri(nose,p(1.94,0,.81),p(1.53,.08,.82),0x159698)
   kite.tri(nose,p(1.53,.08,.82),p(.55,.21,.39),ivory)
   kite.tri(nose,p(.55,.21,.39),p(0,.26,1.39),orange)
   kite.beam(nose,p(3.37,-.18,.66),.038,wood)
   kite.beam(p(.31,-.968,.02),p(2.27,-.09,.45),.019,wood)
   kite.beam(p(.31,-.968,.02),p(1.33,.08,-.42),.019,wood)
   kite.tri(p(3.46,-.21,.71),p(3.27,-.17,.71),p(3.64,-.42,2.49),coral)
 }
 kite.box(0,-.99,0,1.03,.061,.061,wood)
 kite.finish(wings)
 let shadow=ellipseShadow(scene,2.25,2.25,.87)
 function pose(p,t,speed,mode,vy,boat,whale,g) {
    const impact=g?.impact||0,spread=g?.canopy??1
    const world=g?.world
    const surface=(x,z)=>world?world.support(x,z,p.y+.43,.08):ground(x,z)
    const riding=mode==='boat'||mode==='ride',glide=mode==='glide',swim=mode==='swim',aerial=mode==='air'
    if(mode==='boat'){
      if(root.parent!==boat)boat.add(root)
      root.position.set(-.104,1.029,.96);root.rotation.y=0
    }else if(mode==='ride'){
      if(root.parent!==whale)whale.add(root)
      root.position.set(0,5.536,-4.7);root.rotation.y=0
    }else{
      if(root.parent!==scene)scene.add(root)
      root.position.set(p.x,p.y+(swim?-.97+.058*sin(t*5):0),p.z)
      root.rotation.y=-p.yaw
    }
    const run=!riding&&!swim&&!glide&&!aerial?sat(speed/6):0,cycle=t*(speed>7.1?14.8:11)
    const work=tool(g?.living?.anim,mode)
    let squash=impact*.17+work*.097
    body.position.y=.765-squash+.016*sin(t*3)+abs(cos(cycle))*.104*run
    body.rotation.x=swim?-.46:aerial?-.12:glide?-.16:-run*.215-work*.54
    body.rotation.z=.036*sin(t*3)+.083*run*sin(cycle)
    let scarf=1
    if(world&&!riding&&p.y<65){
       for(let k=1;k<=5;k++){
          const u=.08*k,v=.29*k,x=p.x+u*cos(p.yaw)-v*sin(p.yaw),z=p.z+u*sin(p.yaw)+v*cos(p.yaw)
          if(world.blocked(x,z,p.y+.59,.88,.21)){scarf=max(.14,(k-1)*.2);break}
       }
    }
    neck.scale.setScalar(scarf)
    neck.rotation.x=.35+.23*sin(t*4)-sat(speed/6)*.41;neck.rotation.y=.47+.31*sin(t*6)
    wings.visible=glide;wings.scale.set(.14+spread*.86,1,.26+spread*.74);wings.rotation.z=.048*sin(t*3)-(g?.steer||0)*.14*spread
    for(let {a,arm,leg,calf} of limbs){
       let f=sin(cycle)*a
       arm.rotation.x=glide?PI:swim?t*5*a:riding?.62:work>.001?.26+work*.93:-.78*run*f+.13
       arm.rotation.z=a*(glide?.19:swim?.79:aerial?1.21:.16+.11*sin(t*3.2))
       leg.rotation.x=riding?.26:glide?-.48:aerial?.32*a:run*.75*f
       calf.rotation.x=riding?-.38:glide?-.58:aerial?-.58:run*min(0,f)*.88
       leg.position.y=.715
       if(mode==='foot'){
          const ca=cos(p.yaw),sa=sin(p.yaw),L=leg.rotation.x,B=L+calf.rotation.x
          const u=a*.134,v=-.31*sin(L)-.312*sin(B)-.08
          const x=p.x+ca*u-sa*v,z=p.z+sa*u+ca*v
          const floor=surface(x,z)
          const toe=.715-.31*cos(L)-.312*cos(B)-.091
          leg.position.y+=clamp(floor-p.y-toe,-.08,.21)*max(0,1-toe*3.5)
          leg.rotation.x+=squash*2.3;calf.rotation.x-=squash*4.6
       }
    }
    let h=surface(p.x,p.z)
    shadow.visible=!riding&&!swim&&p.y-h<9;shadow.position.set(p.x,max(.16,h+.12),p.z)
 }
 return {root,pose,wings,shadow}
}
