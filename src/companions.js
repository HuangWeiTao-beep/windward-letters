import * as T from 'three'
import {Batch,group,V,star,halo,ellipseShadow,plainMat,cream,gold,red,navy,wood,woodL,teal} from './geo.js'
import {catHome,residents,islands,ground,dist,bearing,turn,ease,clamp,TAU} from './world.js'
import {floorAt} from './sites.js'
const {sin,cos,PI,abs,min,max}=Math
const fur=0xf58320,white=0xfff0c8,stripe=0xa43e19,ink=0x372534
function buildCat(){
 const cat=group(),trunk=group(cat),head=group(trunk,0,.736,-.182),tail=group(trunk,.032,.307,.33)
 const b=new Batch(),h=new Batch(),t=new Batch()
 b.blob(0,.41,.04,.303,.348,.386,fur,2)
 b.blob(0,.399,-.135,.22,.267,.253,white,2)
 b.cyl(0,.583,-.088,.244,.247,.102,red,12)
 b.blob(0,.521,-.358,.087,.085,.087,gold,1)
 h.blob(0,.065,0,.375,.343,.336,fur,2)
 h.blob(0,-.013,-.149,.302,.202,.225,white,2)
 h.blob(0,.021,-.364,.046,.032,.03,0xc75440,1)
 for(let s of [-1,1]){
    h.cyl(.225*s,.31,0,.17,.014,.344,fur,4,.8,.028,-s*.245)
    h.tri([s*.19,.215,-.139],[s*.276,.424,-.047],[s*.316,.225,-.108],0xffad85)
    h.blob(s*.149,.073,-.318,.049,.066,.033,ink,2)
    h.blob(s*.153,.101,-.343,.016,.017,.012,0xffffff,1)
    h.blob(s*.23,-.018,-.286,.062,.033,.021,0xffb094,1)
    h.beam([0,.003,-.369],[.053*s,-.027,-.364],.01,ink,5)
    h.beam([.05*s,-.028,-.364],[.086*s,-.009,-.361],.01,ink,5)
    for(let j=0;j<2;j++)h.beam([s*.204,-.04-j*.05,-.301],[s*.458,-.03-j*.09,-.24],.009,white,4)
    h.blob(s*.095,.267,-.234,.038,.079,.046,stripe,1,0,.71,-.26*s)
    for(let j=0;j<2;j++)b.blob(.271*s,.465,.116+j*.118,.035,.113,.039,stripe,1,0,.1,-.07*s)
 }
 h.blob(0,.26,-.249,.036,.096,.047,stripe,1,0,.69)
 const feet=[]
 for(let s of [-1,1])for(let j of [-1,1]){
   const foot=group(trunk,s*.132,.243,j*.194),p=new Batch()
   p.blob(0,-.059,0,.1,.162,.109,fur,1)
   p.blob(0,-.165,-.021,.108,.088,.118,white,1)
   p.finish(foot);feet.push({foot,d:s*j})
 }
 for(let j=0;j<7;j++){
   const u=j/7,v=(j+1)/7,p=u=>[.1*sin(PI*u),.7*u,.098+.24*sin(u*PI*.89)]
   t.beam(p(u),p(v),.078,j>4?white:j%2?stripe:fur,7,j>5?.044:.076)
 }
 b.finish(trunk);h.finish(head);t.finish(tail)
 function move(t,run){
   tail.rotation.z=sin(t*3.74)*.72+.17;tail.rotation.x=.3+run*.44
   head.rotation.x=.058*sin(t*3.71);head.rotation.y=sin(t*1.73)*.245
   for(let {foot,d} of feet)foot.rotation.x=d*run*sin(t*16)*.72
   trunk.position.y=.015*sin(t*4.17)+run*abs(sin(t*16))*.129
 }
 return {cat,move}
}
const colors=[0x208c97,0xe45779,0x486cb2,0xd94f30,0x9650b1,0xbda349,0x17947e,0x699080,0x25966c]
function neighbor(parent,person){
 const root=group(parent,person.x,person.y,person.z),body=group(root,0,.76,0),arm=group(body,-.277,.382,0)
 const b=new Batch(),a=new Batch(),hat=new Batch(),s=person.id,c=colors[s],skin=[0xd6946e,0xffc291,0xf4ac84,0xb97555,0xffc29a][s%5]
 const hair=[0x5e3c31,0x46222a,0x8d7970,0x3e3142,0x3d2748,0xd57d3a,0x402e39,0xb4a691,0x372635][s]
 b.cyl(0,.086,0,.333,.226,.648,c,10)
 b.cyl(0,-.13,0,.327,.319,.094,cream)
 b.cyl(0,.405,0,.246,.284,.132,gold)
 b.blob(0,.737,0,.332,.353,.327,skin,2)
 b.blob(0,.813,.115,.36,.352,.325,hair,2)
 b.cyl(0,.985,0,.339,.242,.201,hair)
 b.box(0,.195,-.265,.26,.201,.04,white)
 b.box(0,.206,-.287,.137,.037,.02,red)
 for(let sign of [-1,1]){
    b.cyl(sign*.148,-.439,0,.113,.123,.538,navy,7)
    b.blob(sign*.15,-.66,-.055,.13,.103,.184,0x58303b,1)
    b.blob(sign*.119,.713,-.305,.035,.052,.022,navy,1)
    b.blob(sign*.203,.646,-.246,.057,.03,.033,0xe58a71)
    b.blob(sign*.286,.81,-.109,.088,.177,.11,hair,1)
    if(s%2===1)b.blob(sign*.31,.626,.114,.137,.308,.167,hair,1)
 }
 b.beam([-.055,.605,-.301],[.055,.605,-.301],.013,0x94452f,4)
 b.beam([.231,.37,0],[.418,.008,-.065],.103,c,7)
 b.blob(.422,-.053,-.066,.114,.129,.108,skin,1)
 a.cyl(0,-.172,0,.123,.114,.391,c,7);a.blob(0,-.422,0,.109,.124,.117,skin,1)
 if(s===2||s===4){hat.cyl(0,1.169,0,.423,.08,.623,c,10);hat.blob(0,1.501,0,.1,.1,.1,white)}
 else{
   hat.cyl(0,1.019,0,.554,.534,.075,0xf7ce80,13)
   hat.cyl(0,1.117,0,.339,.292,.252,0xe9b563,12)
   hat.cyl(0,1.091,0,.349,.341,.074,c,12)
 }
 if(s===0||s===7)hat.blob(0,.564,-.243,.201,.125,.085,hair,1)
 b.finish(body);a.finish(arm);hat.finish(body)
 const mark=new Batch()
 mark.blob(0,0,0,.366,.277,.11,0xfff6d0,1)
 mark.tri([-.18,-.14,.051],[.05,-.14,.051],[-.154,-.343,.044],0xfff6d0)
 for(let j=-1;j<=1;j++)mark.blob(.138*j,.006,.119,.036,.042,.026,0x3f5657)
 let bubble=mark.finish(root,plainMat,false)
 return {root,body,arm,bubble,person}
}
export function makeNeighbors(scene,boat,kid,whale){
 const npc=residents.map(p=>neighbor(scene,p)),{cat,move}=buildCat()
 scene.add(cat)
 const base=new Batch(),x=catHome.x,z=catHome.z,y=catHome.y
 base.box(x,y+.25,z,1.49,1,1.26,0xb56f39)
 for(let j=0;j<5;j++)base.box(x+(j-2)*.268,y+.77,z,.254,.073,1.27,woodL)
 for(let side of [-1,1]){
    base.box(x+.583*side,y+.28,z,.09,1.11,1.38,wood)
    base.box(x,y+.321+.385*side,z+.66,1.55,.1,.088,wood)
 }
 base.box(x,y+.31,z+.681,.613,.393,.019,cream)
 base.box(x,y+.31,z+.698,.39,.12,.03,red)
 base.finish(scene)
 const fish=new Batch(),label=group(scene,x,y+2.49,z)
 fish.blob(0,0,0,.56,.431,.115,0xfff6c9,1)
 fish.blob(-.077,0,.14,.261,.147,.027,0x0d91a2,1)
 fish.tri([.091,0,.143],[.313,.17,.145],[.313,-.17,.145],0x0d91a2)
 fish.blob(-.194,.028,.17,.035,.037,.017,cream)
 fish.finish(label,plainMat,false)
 const shadow=ellipseShadow(scene,1.72,1.6,.82)
 let prev='',following=false
 function update(t,g,camera,dt,title){
    let {s,p}=g
    if(title){s={...s,cat:false,mode:'boat'}}
    for(let {root,body,arm,bubble,person} of npc){
       const at=title?person:g.living.people[person.id]
       root.position.set(at.x,at.y,at.z)
       const d=dist(at,p)
       root.visible=d<96||title&&person.id===0
       if(!root.visible)continue
       let a=t+person.id*1.27
       root.rotation.y=d<11||!title&&g.living.visiting(person.id)?turn(root.rotation.y,-bearing(at,p),ease(4,dt)):PI+sin(a*.87)*.54
       body.rotation.z=sin(a*2.76)*.043;arm.rotation.z=d<12?-.14*3-1.44+sin(a*5.13)*.53:-.18
       bubble.visible=d<(s.life.party.length?5.3:22)&&d>3.46&&!title&&s.mode!=='ride'
       if(bubble.visible){bubble.position.y=2.58+.09*cos(a*3);bubble.quaternion.copy(root.quaternion).invert().multiply(camera.quaternion)}
    }
    let run=0
    label.visible=!s.cat&&dist(catHome,p)<51&&!title
    if(label.visible){label.position.y=y+2.46+.124*cos(t*2.56);label.quaternion.copy(camera.quaternion)}
    shadow.visible=false
    const mode=s.cat?s.mode:'crate'
    if(mode==='crate'){
       if(cat.parent!==scene)scene.add(cat)
       cat.scale.setScalar(1.39);cat.position.set(x,y+.803,z)
       let angle=dist(catHome,p)<8?-bearing(catHome,p):PI+.41
       cat.rotation.y=turn(cat.rotation.y,angle,ease(6,dt))
    }else if(mode==='boat'||mode==='swim'){
       if(cat.parent!==boat)boat.add(cat)
       cat.scale.setScalar(.98);cat.position.set(.734,1.068,.86)
       cat.rotation.set(.016,g.fishing?-1.73:-.67+.45*cos(t*.81),0)
    }else if(mode==='ride'){
       if(cat.parent!==whale)whale.add(cat)
       cat.scale.setScalar(1.07);cat.position.set(.94,5.57,-4.67);cat.rotation.set(0,-.14,0)
    }else if(mode==='glide'||mode==='air'){
       if(cat.parent!==kid)kid.add(cat)
       cat.scale.setScalar(.65);cat.position.set(.23,.96,.429);cat.rotation.set(0,PI-.31,0)
    }else{
       if(cat.parent!==scene)scene.add(cat)
       cat.scale.setScalar(1.05)
       let dest={x:p.x+cos(p.yaw)*1.16-sin(p.yaw)*1.28,z:p.z+sin(p.yaw)*1.16+cos(p.yaw)*1.28}
       if(floorAt(dest.x,dest.z)<-.06)dest={x:p.x-.43*cos(p.yaw),z:p.z-.43*sin(p.yaw)}
       const d=dist(cat.position,dest)
       if(d>18||prev!=='foot'&&prev!=='crate'){cat.position.x=dest.x;cat.position.z=dest.z}
       let yaw=d>.5?bearing(cat.position,dest):bearing(cat.position,p)
       cat.rotation.y=turn(cat.rotation.y,-yaw,ease(6,dt))
       let a=ease(5.46,dt)
       const dx=(dest.x-cat.position.x)*a,dz=(dest.z-cat.position.z)*a
       const steps=max(1,Math.ceil(Math.hypot(dx,dz)/.17)),world=g.world
       if(prev!=='foot'||d>18)cat.position.y=p.y
       for(let k=0;k<steps;k++){
          cat.position.x+=dx/steps;cat.position.z+=dz/steps
          world.slide(cat.position,dx,dz,.41,1.23,.41,s.boat)
          cat.position.y=max(.04,world.support(cat.position.x,cat.position.z,cat.position.y+.43,.12))
       }
       if(dist(cat.position,p)>5.5||abs(cat.position.y-p.y)>2.51||world.blocked(cat.position.x,cat.position.z,cat.position.y+.1,1.1,.33)){
          for(let j=0;j<10;j++){
             const angle=p.yaw+.58+j*.628,xx=p.x+sin(angle)*1.31,zz=p.z+cos(angle)*1.31
             const y=world.support(xx,zz,p.y+.47)
             if(y>=-.07&&abs(y-p.y)<1.13&&!world.blocked(xx,zz,y+.07,1.32,.45)){cat.position.set(xx,max(.02,y),zz);break}
          }
       }
       shadow.visible=true;shadow.position.copy(cat.position);shadow.position.y+=.074
       run=clamp(d,0,1)
    }
    prev=mode;move(t,run)
 }
 return {update}
}
