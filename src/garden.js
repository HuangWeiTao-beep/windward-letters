import * as T from 'three'
import {unread} from './postcards.js'
import {redUmbrella,Batch,V,group,halo,plainMat,star,chain,ellipseShadow,shadowMat} from './geo.js'
import {yard,beds,guest,stations,crops,ready,isNear,rainy,stampCount} from './homestead.js'
import {dist,TAU,sat,smooth,mix,rng} from './world.js'
const {sin,cos,max,min,abs,PI}=Math
const board=0xa15c36,chestnut=0x703924,pine=0xe6994d,honey=0xffb335,butter=0xffdb70,ivory=0xfff4cc,
 coral=0xe54c36,rust=0xa33326,aqua=0x179b93,deep=0x14495a,moss=0x3f983d,leaf=0xa8cf40,soil=0x935133
const H=yard.y
function rosette(b,x,y,z,size,tint=moss,count=6){
 for(let k=0;k<count;k++){
   const a=k*TAU/count,sz=size*(.72+.23*sin(14*k))
   b.blob(x+sin(a)*sz*.64,y+sz*.47,z+cos(a)*sz*.64,sz*.46,sz*.21,sz*.97,k%2?tint:leaf,0,a,-.32-k%3*.21)
 }
}
function flower(b,x,y,z,s,c){
 b.beam([x,y,z],[x-.06,y+s,z],.025,moss,5)
 const center=y+s
 for(let i=0;i<7;i++){
    const a=i*TAU/7
    b.blob(x-.06+sin(a)*s*.27,center+cos(a)*s*.25,z-cos(a)*.11,s*.164,s*.24,s*.155,c,1,0,-.49,-a)
 }
 b.blob(x-.06,center+.034,z+.063,s*.206,s*.181,s*.165,honey,1)
}
function produce(b,x,y,z,i,k=0){
 const a=sin(x+z*35)*.7
 b.scope(x,y,z,a,()=>{
   if(i===0){
      b.blob(0,.18,0,.31,.324,.297,0xfff5d3,2)
      b.blob(0,.302,0,.303,.21,.29,0xea4861,1)
      rosette(b,0,.49,0,.33)
   }else if(i===1){
     for(let j=0;j<6;j++){
        const u=.21*sin(j*5),v=.21*cos(j*5),h=.87+.18*sin(j*20)
        b.beam([0,0,0],[u,h,v],.025,0xe6a537,5)
        for(let m=0;m<3;m++)b.blob(u+(m%2?1:-1)*.046,h-.05+m*.12,v,.083,.164,.073,m===1?honey:butter,0,0,.15,(m%2?1:-1)*.45)
     }
     rosette(b,0,.03,0,.32,0xb4a52a,4)
   }else if(i===2){
     b.cyl(0,.54,0,.051,.044,1.17,board,6)
     rosette(b,0,.23,0,.31,0x387333)
     rosette(b,0,.87,0,.29,0x408932)
     for(let j=0;j<3;j++){
        const u=sin(j*4.1)*.22,v=cos(j*4.1)*.22,h=.47+.195*j
        b.blob(u,h,v,.234,.21,.228,j===1?0xff7329:0xff3722,2)
        b.cyl(u,h+.193,v,.155,.039,.074,moss,5)
     }
   }else if(i===3){
      rosette(b,0,.09,0,.27);flower(b,.015,0,0,.83+.07*sin(k*31),k%2?0xff82b1:0xed4c86)
   }else{
      rosette(b,0,.04,0,.39)
      b.blob(0,.31,0,.408,.381,.41,0x32bb99,2)
      for(let j=-1;j<=1;j++){
       const a=j*1.32
       b.scope(0,.32,0,a,()=>star(b,0,.055,.392,.127,butter,5))
      }
      b.beam([0,.61,0],[.05,.89,0],.063,0x4a743c)
      b.blob(.18,.8,0,.21,.049,.113,leaf,1,.2,0,.3)
   }
 })
}
function shop(b){
 const {x,z}=stations.shop
 b.scope(x,H,z,0,()=>{
   b.box(0,.51,0,3.1,1.12,1.38,board)
   for(let i=0;i<12;i++)b.box(-1.386+i*.252,.51,.71,.242,1.04,.08,i%2?pine:0xc9753c)
   b.box(0,1.075,0,3.39,.117,1.62,0x89422a)
   b.box(0,.94,.748,3.2,.091,.084,ivory)
   b.box(0,.1,.748,3.2,.097,.085,chestnut)
   b.box(0,.65,.808,1.01,.77,.04,aqua)
   b.tri([-.505,.277,.81],[.505,.277,.81],[0,.04,.81],aqua)
   b.cyl(0,.63,.852,.245,.245,.052,butter,12,0,PI/2)
   star(b,0,.63,.886,.193,coral)
   for(let s of [-1,1]){
      b.cyl(1.43*s,1.92,-.25,.095,.086,1.85,chestnut,7)
      b.cyl(1.43*s,2.31,-.25,.125,.121,.12,honey,8)
   }
   for(let k=0;k<3;k++){
     const u=(k-1)*.943
     b.box(u,1.23,.025,.879,.24,1.16,pine,0,.15)
     for(let s of [-1,1])b.box(u+.4*s,1.32,0,.055,.24,1.17,board,0,.15)
     for(let j=0;j<6;j++){
       const a=u+(j%2-.5)*.37,v=(Math.floor(j/2)-1)*.32
       b.blob(a,1.46-v*.16,v,.178,.173,.169,k===1?butter:k===2?0x70be45:coral,1)
       b.blob(a+.054,1.63-v*.16,v,.082,.024,.059,moss,0,0,0,.4)
     }
   }
   for(let j=0;j<11;j++){
     const u=(j-5)*.35,c=j%2?ivory:0xf3613c
     for(let s of [-1,1])b.box(u,3.068,.555*s-.1,.351,.118,1.344,c,0,.506*s)
     b.box(u,2.592,1.063,.354,.36,.1,c)
     b.cyl(u,2.427,1.063,.178,.178,.095,c,10,0,PI/2)
   }
   b.cyl(0,3.53,-.128,.104,.094,3.99,chestnut,8,0,0,PI/2)
   for(let s of [-1,1])b.blob(2*s,3.53,-.13,.157,.169,.157,honey,1)
 })
}
function kitchen(b){
 const {x,z}=stations.stove
 b.scope(x,H,z,0,()=>{
   b.box(0,.466,0,2.42,.96,1.392,0x985444)
   for(let j=0;j<3;j++)for(let i=0;i<5;i++){
     if(i===2&&j<2)continue
     b.box((i-2)*.478,.154+j*.298,.702,.463,.275,.113,(j+i)%2?0xdb7452:0xbf5839)
   }
   b.box(0,.354,.726,.586,.62,.101,chestnut)
   b.box(0,1,0,2.57,.16,1.52,0x493c3a)
   b.cyl(0,1.2,.117,.39,.542,.47,deep,11)
   b.cyl(0,1.433,.117,.552,.554,.084,0x99b7b8,14)
   b.cyl(0,1.49,.117,.486,.472,.031,0xe6732a,12)
   for(let j=0;j<7;j++)b.blob(.31*sin(j*2.34),1.488,.126+.31*cos(j*2.34),.098,.042,.079,[ivory,moss,coral][j%3])
   for(let s of [-1,1])b.ring(s*.569,1.375,.11,.133,.034,deep,PI/2)
   b.beam([.21,1.4,.128],[.54,1.98,-.1],.035,pine)
   b.cyl(-.75,1.62,-.39,.178,.168,1.27,deep,7)
   b.cyl(-.75,2.303,-.39,.249,.239,.182,0x42606d,8)
   b.box(.961,1.13,.157,.425,.083,.8,pine)
   b.blob(.906,1.236,.343,.12,.111,.112,coral,1)
   b.blob(1.01,1.175,.01,.138,.09,.13,ivory,1)
 })
}
function coops(b){
 const {x,z}=stations.hen
 b.scope(x,H,z,0,()=>{
   b.box(0,.81,-.19,2.3,1.5,1.37,coral)
   for(let j=0;j<10;j++)b.box((j-4.5)*.222,.79,.494,.204,1.56,.111,j%2?0xde6533:0xb6402b)
   b.box(0,1.5,.596,2.53,.134,.156,ivory)
   for(let s of [-1,1]){
     b.box(1.15*s,.773,.559,.143,1.69,.134,ivory)
     b.box(0,1.94,-.167+s*.5,2.89,.135,1.317,0x276b6c,0,s*.54)
     b.box(1.424*s,1.94,.335,.117,.183,1.41,ivory,0,.54)
   }
   b.box(0,2.282,-.185,2.98,.143,.213,aqua)
   b.box(.396,.559,.582,.73,.967,.069,chestnut)
   b.cyl(.396,1.019,.582,.363,.363,.083,chestnut,12,0,PI/2)
   b.box(-.69,.829,.623,.57,.64,.069,butter)
   for(let j=-1;j<=1;j++)b.box(-.69+.244*j,.829,.69,.048,.697,.057,ivory)
   b.box(-.69,.829,.678,.606,.076,.04,ivory)
   b.cyl(-.45,.226,.863,.42,.48,.429,pine)
   b.cyl(-.45,.451,.863,.44,.44,.1,honey)
   for(let j=0;j<3;j++)b.blob(-.56+.152*j,.561,.99-sin(j*2)*.14,.135,.202,.14,ivory,2)
 })
 const {x:X,z:Z}=stations.hammock
 b.scope(X,H,Z,0,()=>{
   for(let s of [-1,1]){
     b.cyl(1.54*s,1.07,0,.093,.078,2.31,board,8)
     b.cyl(1.54*s,2.26,0,.13,.116,.173,butter,8)
     b.cyl(1.54*s,1.52,0,.121,.115,.186,ivory,8)
   }
   for(let j=0;j<18;j++){
     const u=j/9-1,v=u+1/9
     const at=(t,d)=>[1.53*t,.512+t*t+.124*d*d,.601*d*(1-.96*t*t)]
     for(let i=0;i<6;i++){
       const m=i/3-1,n=m+1/3
       b.face(at(u,m),at(u,n),at(v,n),at(v,m),[aqua,ivory,0xff9952,0xff9952,ivory,aqua][i])
     }
   }
   b.blob(.846,.953,0,.298,.172,.372,ivory,2,0,0,.57)
   chain(b,[-1.54,2.16,0],[1.54,2.16,0],.224,7)
 })
 const tea=stations.bell
 b.scope(tea.x,H,tea.z,0,()=>{
    b.box(0,.46,0,1.93,.837,.86,board)
    b.box(0,.92,0,2.56,.146,1.16,pine)
    b.box(0,.958,0,.926,.095,1.247,coral)
    b.box(0,.577,.564,.92,.779,.047,coral)
    star(b,0,.611,.602,.293,butter,5)
    for(let s of [-1,1]){
       b.cyl(-.15+s*1.94,1.68,-.47,.108,.109,3.46,board,8)
       b.cyl(-.15+s*1.94,3.52,-.47,.157,.177,.181,butter,8)
       b.cyl(s*.682,1.132,0,.114,.16,.242,ivory,8)
       b.cyl(s*.682,1.263,0,.125,.125,.015,0x904927,8)
    }
    b.box(-.15,3.25,-.476,4.32,.147,.186,chestnut)
    chain(b,[-2.076,3.21,-.47],[1.805,3.21,-.47],.373,9)
    b.cyl(0,1.314,0,.243,.144,.51,butter,10)
    b.blob(0,1.567,0,.081,.083,.085,chestnut,1)
 })
}
function chicken(parent){
 const root=group(parent,24.99,H+.015,36.16),body=group(root),head=group(body,0,.622,.163),b=new Batch(),f=new Batch()
 b.blob(0,.369,0,.34,.345,.433,0xffe5a3,2)
 for(let s of [-1,1]){
   b.blob(s*.261,.399,.014,.126,.213,.29,0xfca64a,1,0,-.44)
   b.beam([s*.14,.19,0],[s*.14,.03,.05],.034,0xf58114)
   b.blob(s*.14,.043,.093,.084,.035,.118,0xf58114)
   b.blob(s*.088,.536,-.348,.108,.282,.105,0xd88234,1,0,-.8)
   f.blob(s*.134,.094,.176,.036,.052,.037,0x22202c,1)
 }
 b.finish(body)
 f.blob(0,.056,0,.241,.248,.244,0xffedbe,2)
 f.blob(0,.301,0,.087,.103,.176,coral,1)
 f.blob(0,.36,-.068,.078,.115,.091,coral,1)
 f.blob(0,-.072,.202,.061,.108,.071,coral,1)
 f.cyl(0,.03,.248,.086,.003,.209,0xff9b16,5,0,PI/2)
 f.finish(head)
 const shadow=ellipseShadow(parent,1.89,1.54,.55)
 return (t,g,l)=>{
    const happy=l.chicken===l.day
    const a=sin(t*1.84),peck=sin(t*5.66)
    root.position.x=25.13+.29*sin(t*.8);root.rotation.y=sin(t*.863)
    root.position.y=H+.03+abs(a)*.046
    head.rotation.x=!happy?max(0,peck)*.54:-.27*a
    body.rotation.x=.19*peck
    body.rotation.z=.088*sin(5*t)
    shadow.position.set(root.position.x,H+.017,root.position.z)
 }
}
function makeFields(root){
 const rand=rng(562),templates=[],ground=[],ring=new Batch(),woods=new Batch()
 const marker=new Batch()
 for(let i=0;i<3;i++){
    let b=new Batch()
    b.box(0,.038,0,2.39,.093,2.39,[0xbaa14d,0xad6136,0x683f32][i])
    if(i){
       for(let j=0;j<5;j++)b.box(0,.093,(j-2)*.463,2.29,.067,.325,i===1?0xbd7541:0x744238)
       for(let j=0;j<39;j++){
          let x=rand()*2.12-1,z=rand()*2.13-1
          b.blob(x,.124,z,.037+.052*rand(),.034,.049,i===1?0x8f4a27:rand()>.32?0x523329:0x91655a)
       }
    }else{
       for(let j=0;j<7;j++)rosette(b,rand()*1.78-.89,.083,rand()*1.78-.89,.124+rand()*.08,0x8caa3c,4)
    }
    ground.push(b.finish(null))
 }
 for(let j=-1;j<=1;j+=2){
    woods.box(0,.069,1.177*j,2.43,.152,.093,pine)
    woods.box(1.177*j,.069,0,.096,.143,2.28,board)
    for(let k of [-1,1]){
       woods.cyl(1.17*k,.1,1.17*j,.103,.094,.192,chestnut,5)
       woods.cyl(1.17*k,.213,1.17*j,.069,.067,.036,butter,5)
       ring.box(1.18*k,0,.86*j,.09,.068,.738,butter)
       ring.box(.86*k,0,1.18*j,.74,.067,.092,butter)
    }
 }
 const frame=woods.finish(null)
 for(let stage=0;stage<7;stage++){
    const b=new Batch()
    for(let k=0;k<4;k++){
        const x=(k%2-.5)*.99,z=(Math.floor(k/2)-.5)*.96
        if(stage===0)b.blob(x,.039,z,.109,.057,.067,0xf8d88c,1)
        else if(stage===1)rosette(b,x,.035,z,.221+.037*k,moss,4)
        else produce(b,x,.02,z,stage-2,k)
    }
    templates.push(b.finish(null))
 }
 star(marker,0,0,0,.266,butter);star(marker,0,.037,.035,.166,0xffffe3)
 let a=marker.finish(null,plainMat,false)
 const effect=group(root),metal=new Batch()
 const items=beds.map(({x,z})=>{
    const plant=group(root,x,H,z),plot=ground[0].clone(),crop=templates[0].clone(),glint=a.clone()
    plant.add(frame.clone(),plot,crop,glint)
    crop.position.y=.14;glint.position.y=1.66
    metal.cyl(x-1.01,H+.26,z-1.04,.056,.057,.385,deep,7)
    metal.cyl(x-1.01,H+.482,z-1.04,.13,.118,.108,aqua,7)
    metal.cyl(x-1.01,H+.541,z-1.04,.043,.064,.054,honey,7)
    return {plot,crop,glint}
 })
 metal.finish(effect)
 const outline=ring.finish(root,plainMat,false)
 return (t,g,camera,hide)=>{
    const l=g.s.life
    effect.visible=l.upgrades.includes('sprinkler')
    for(let [i,b] of l.plots.entries()){
       const {plot,crop,glint}=items[i]
       plot.geometry=ground[!b.tilled?0:b.wet?2:1].geometry
       crop.visible=b.seed!==-1
       glint.visible=!hide&&ready(b)
       if(crop.visible){
          const f=b.grow/crops[b.seed].time
          crop.geometry=templates[!b.wet?0:f<.56?1:b.seed+2].geometry
          const bend=abs(g.p.y-H)<1.68?smooth(.37,1.49,dist(g.p,beds[i])):1
          crop.scale.y=(!b.wet?1:f<.56?.73+1.25*f:.36+.64*f)*(.28+.72*bend)
          crop.rotation.z=.045*sin(t*2.76+i*.95)
          if(glint.visible){
             glint.position.y=1.54+.11*cos(t*2.4+i)
             glint.quaternion.copy(camera.quaternion);glint.rotateZ(.24*sin(t*4.1+i))
          }
       }
    }
    const chosen=g.living.path?.plot?beds[g.living.path.id]:g.action?.key==='plot'?beds[g.action.id]:null
    outline.visible=!hide&&!!chosen
    if(chosen){outline.position.set(chosen.x,H+.24+.038*sin(t*4),chosen.z);outline.scale.setScalar(1.02+.021*cos(t*4))}
 }
}
function cropsInWild(scene,spots){
 const plants=['berry','gem','herb','honey'].map(key=>{
   const b=new Batch()
   if(key==='berry'){
      for(let j=0;j<5;j++){
        const x=sin(j*3.793)*.37,z=cos(j*3.793)*.32
        b.blob(x,.34,z,.413,.46+.068*sin(j*3),.427,j%2?0x4a933e:0x75ae36,1)
        b.blob(x*1.36,.679,z*1.36,.143,.149,.139,0xe03860,1)
        b.blob(x*1.59,.526,z*1.59,.096,.107,.104,0xb72142,1)
      }
   }else if(key==='gem'){
     for(let j=0;j<5;j++){
       const x=sin(j*8.5)*.342,z=cos(j*8.5)*.32,h=.66+j*.087
       b.cyl(x,h*.28,z,.142,.202,h*.915,j%2?0x37a7a7:0x6be0cf,5)
       b.cyl(x,h*.87,z,.203,.003,h*.28,j%2?0x7dddda:0xb7ffdf,5)
     }
   }else if(key==='herb'){
     rosette(b,0,.026,0,.67,0x1c8147)
     rosette(b,0,.217,0,.531,0x36b681,5)
     for(let j=0;j<3;j++)flower(b,.34*sin(j*4),0,.27*cos(j*4),.47+j*.183,ivory)
   }else{
     b.cyl(0,.123,0,.613,.59,.413,board,8)
     for(let j=0;j<5;j++)b.cyl(0,.36+.131*j,0,.473-.043*j,.44-.046*j,j===4?.149:.121,j%2?0xffc347:0xd68519,9)
     b.blob(0,.615,.358,.117,.105,.039,chestnut)
     for(let j=0;j<4;j++)flower(b,.53*sin(j*4.1),0,.607*cos(j*4.1),.37,ivory)
   }
   return b.finish(null)
 })
 const spark=new Batch()
 star(spark,0,0,0,.179,0xfffcaf);star(spark,.166,.2,0,.081,0xe4ffff)
 const template=spark.finish(null,plainMat,false)
 const groups=spots.map(o=>{
    const root=group(scene,o.x,o.y,o.z),mark=template.clone()
    root.add(plants[['berry','gem','herb','honey'].indexOf(o.key)].clone(),mark)
    return {root,mark,o}
 })
 return (t,g,camera,hide)=>{
    for(const {root,mark,o} of groups){
       root.visible=dist(g.p,o)<75&&!g.s.life.taken.includes(o.id)
       if(!root.visible)continue
       mark.position.y=1.34+.14*sin(t*2.73+o.x)
       mark.quaternion.copy(camera.quaternion);mark.visible=!hide
       mark.scale.setScalar(1+.24*cos(t*5.27+o.z))
    }
 }
}
function flurries(scene){
 const count=278,v=new Float32Array(count*6),geo=new T.BufferGeometry(),p=new T.BufferAttribute(v,3),rand=rng(2221)
 const drops=Array.from({length:count},()=>[rand()*30,rand()*19,rand()*30,13.73+rand()*6,.26+.26*rand()])
 geo.setAttribute('position',p)
 const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xc9f9ff,depthWrite:false,transparent:true,opacity:.39}))
 rain.frustumCulled=false;scene.add(rain)
 const tile=(d,range)=>d-range*Math.floor(d/range+.5)
 return (t,g,cam,hide,low)=>{
    rain.visible=!hide&&rainy(g.s.life)&&dist(g.p,yard)<87&&g.p.y<42
    if(!rain.visible)return
    const ct=low?94:count
    for(let i=0;i<ct;i++){
       const [u,w,z,s,k]=drops[i],x=cam.x+tile(u+t*2.22-cam.x,30),y=cam.y+tile(w-s*t-cam.y,19),a=cam.z+tile(z-cam.z,30)
       p.setXYZ(i*2,x,y,a);p.setXYZ(i*2+1,x-.046,y+k,a)
    }
    geo.setDrawRange(0,ct*2);p.needsUpdate=true
    rain.material.opacity=.39*(1-smooth(52,87,dist(g.p,yard)))*(1-smooth(26,42,g.p.y))
 }
}
function skyLights(parent){
 const lamp=new Batch(),wings=new Batch(),s=group(parent)
 lamp.cyl(0,0,0,.194,.229,.464,0xffb336,7)
 lamp.cyl(0,-.12,0,.213,.221,.195,0xffe392,7)
 lamp.cyl(0,-.243,0,.167,.167,.061,0xd55432,7)
 lamp.cyl(0,.22,0,.213,.174,.047,0xffedb2,7)
 for(let d=0;d<4;d++)wings.beam([.075*sin(d*PI/2),-.5,.08*cos(d*PI/2)],[.16*sin(d*PI/2),-.21,.16*cos(d*PI/2)],.013,0xf1872b,4)
 const body=lamp.finish(null,plainMat,false),strings=wings.finish(null,plainMat,false)
 const items=Array.from({length:48},(_,k)=>{
    const a=group(s),light=halo(0xffae28,3.48,.65)
    a.add(body.clone(),strings.clone(),light);return a
 })
 const posts=[]
 for(let j=0;j<9;j++){
    const p=group(parent,15.38+.421*j,7.15,30.34)
    p.add(body.clone(),halo(0xff9a2b,1.66,.56));p.scale.setScalar(.586)
    posts.push(p)
 }
 return (t,l,night,low,since)=>{
    for(let j=0;j<9;j++)posts[j].visible=l.friends[j].seal
    s.visible=l.festival&&night
    if(!s.visible)return
    for(let [i,a] of items.entries()){
       a.visible=!low||i%2===0
       if(i>=32){
          const n=i-32,u=(since-.21*(n%6)-.47*(n%3))/10
          a.visible=a.visible&&u>0&&u<1
          if(!a.visible)continue
          a.position.set(18.5+sin(n*4.287)*7.71+2.94*u+.18*sin(t+n),6.75+u*16.6+.5*sin(n*4.2),32.7+2.17*sin(n*9.06)-u*7.8)
          a.scale.setScalar(1.12*smooth(0,.095,u)*smooth(1,.83,u))
          a.rotation.z=.13*cos(t+n)
          continue
       }
       const u=(t*(.024+.007*sin(i*8))+i*.643)%1
       a.position.set(18.5+sin(i*53.34)*(11+18*u)+u*5,6.46+u*23+.42*sin(t*.71+i),23+9*cos(i*13.91)-18*u)
       a.scale.setScalar(1.32*smooth(0,.13,u)*smooth(1,.89,u))
       a.rotation.z=.124*sin(i+t)
    }
 }
}
function postbox(root,b){
 const {x,z}=stations.post
 b.cyl(x,H+.51,z,.147,.194,1.13,chestnut,7)
 b.cyl(x,H+.22,z,.272,.31,.44,board,7)
 b.box(x,H+1.264,z,.98,.694,.82,coral)
 b.box(x,H+.946,z,1.04,.098,.875,rust)
 b.box(x,H+1.621,z,1.07,.129,.916,coral)
 b.box(x,H+1.354,z+.423,.68,.093,.034,deep)
 b.box(x,H+1.48,z+.469,.73,.052,.163,butter)
 star(b,x,H+1.153,z+.438,.116,ivory)
 b.cyl(x+.564,H+1.681,z,.032,.033,.601,board,6)
 b.box(x+.709,H+1.865,z,.342,.191,.032,honey)
 for(let j=0;j<4;j++){
    const q=x+(j%2?.44:-.44)
    rosette(b,q,H,z+.31*j-.34,.27,leaf)
    flower(b,q,H,z+.31*j-.34,.41+.11*sin(j*7),j%2?butter:ivory)
 }
 const letter=new Batch()
 letter.box(0,0,0,.79,.549,.079,ivory)
 letter.tri([-.395,.272,.044],[0,-.047,.044],[.395,.272,.044],butter)
 letter.tri([-.395,.272,.046],[.395,.272,.046],[0,-.047,.046],butter)
 letter.blob(0,-.045,.067,.112,.104,.035,coral,1)
 const m=letter.finish(root,plainMat,false)
 return (t,camera,l,hide)=>{
   m.visible=!hide&&unread(l)>0
   if(!m.visible)return
   m.position.set(x,H+2.44+.132*sin(t*3),z)
   m.quaternion.copy(camera.quaternion);m.rotateZ(.09*cos(t*3.03))
 }
}
export function makeGarden(scene,spots){
 const root=group(scene),b=new Batch(),shade=new Batch(),fire=new Batch()
 shop(b);kitchen(b);coops(b)
 const mailbox=postbox(root,b)
 // The umbrella over the postbox stays there after the last letter is delivered.
 const umbrella=redUmbrella(root)
 umbrella.position.set(stations.post.x,H+2.86,stations.post.z)
 umbrella.rotation.z=-.09
 // Woven mats, stepping stones, flower borders and a small wind vane.
 const rand=rng(81232)
 for(const [x,z,w,d] of [[12.5,35.37,3.66,2.14],[12.44,40.47,3,2.06],[24.66,35.22,3.37,2.32],[24.57,40.55,3.28,1.48],[17.26,30.66,3,1.71]]){
   shade.box(x,H+.015,z,w,.011,d,0x342619)
 }
 for(let r=0;r<29;r++){
    const a=TAU*r/29,x=18.5+sin(a)*8.02,z=37.13+cos(a)*7.64
    if(z>43||x>26.07||x<10.99)continue
    b.blob(x,H+.03,z,.54+.14*rand(),.072,.37+.066*rand(),r%2?0xf1cc8b:0xe1c38b,1,rand()*PI)
 }
 for(let j=0;j<37;j++){
    let x=j<24?14.36+rand()*7.91:j<31?10.78:26.12,z=j<24?29.39+rand()*.36:37.5+rand()*1.88
    rosette(b,x,H,z,.175,0x4e993d,5)
    flower(b,x,H,z,.29+.27*rand(),[coral,ivory,0xffb32d,0xf87289][j%4])
 }
 b.cyl(14.76,H+.866,33.26,.057,.058,1.81,board)
 const vane=group(root,14.76,H+1.719,33.338),wheel=new Batch()
 for(let j=0;j<6;j++){
    const a=j*PI/3
    wheel.tri([0,0,0],[.436*cos(a),.436*sin(a),.071],[.383*cos(a+.61),.383*sin(a+.61),0],[aqua,butter,ivory,coral,butter,aqua][j])
 }
 wheel.blob(0,0,.062,.076,.08,.07,honey,1)
 wheel.finish(vane)
 b.finish(root);shade.finish(root,shadowMat,false)
 fire.blob(0,0,0,.243,.213,.187,0xff6410,1);fire.blob(0,0,.12,.154,.176,.128,butter,1)
 const flame=fire.finish(root,plainMat,false);flame.position.set(stations.stove.x,H+.32,stations.stove.z+.765)
 const stoveGlow=halo(0xff900b,2.16,.63);root.add(stoveGlow);stoveGlow.position.copy(flame.position);stoveGlow.position.z+=.3
 const mist=new Batch();mist.blob(0,0,0,.162,.156,.186,0xfff9dc,1)
 const puff=mist.finish(null,new T.MeshBasicMaterial({color:0xfff7dc,transparent:true,opacity:.29,depthWrite:false}),false)
 const steam=Array.from({length:6},()=>{const a=puff.clone();root.add(a);return a})
 const fields=makeFields(root),hen=chicken(root),wild=cropsInWild(scene,spots),rain=flurries(scene),lights=skyLights(root)
 const lamp=new T.PointLight(0xffad46,0,15,1.83);lamp.position.set(18.42,8.89,37.6);scene.add(lamp)
 const special=group(root),book=new Batch()
 book.box(12.5,H+.899,40.468,2.66,.158,1.63,0xdd4b2f)
 for(let x of [11.65,13.32])book.cyl(x,H+.965,40.53,.167,.133,.156,0xffca4b,8)
 book.finish(special)
 return (t,g,camera,title,photo,quality)=>{
    const low=quality==='low',hide=title||!!photo,l=g.s.life,hr=photo?photo.hour:g.s.hour
    wild(t,g,camera,hide);rain(t,g,camera.position,title,low)
    root.visible=dist(g.p,yard)<142||title
    const night=hr<5.95||hr>18.56
    lamp.intensity=!title&&root.visible&&night&&!low?52:0
    if(!root.visible)return
    umbrella.visible=g.s.returned===true
    mailbox(t,camera,l,hide);fields(t,g,camera,hide);hen(t,g,l);lights(t,l,night,low,g.t-(g.living.lampTime??-100))
    special.visible=l.upgrades.includes('oven')
    vane.rotation.z=t*(rainy(l)?4:1.8)
    flame.scale.y=1+sin(17*t)*.28;stoveGlow.material.opacity=.53+.13*sin(t*11)
    for(let [i,m] of steam.entries()){
       const a=(t*.67+i/6)%1
       m.visible=!low||i%2===0;m.position.set(stations.stove.x+.21*sin(4*a+t)+.22*a,H+1.51+a*1.44,40.55+.11*cos(i*8.435))
       m.scale.setScalar(sin(PI*a)*(.62+a*.87))
    }
 }
}
