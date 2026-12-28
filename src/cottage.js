import {viewport} from './viewport.js'
import * as T from 'three'
import {Batch,halo,star,plainMat,wood,woodL,cream,teal,red,gold,navy} from './geo.js'
import {rainy,weather,ready,fair} from './homestead.js'
import {unread} from './postcards.js'
import {smooth,clamp} from './world.js'
const {sin,cos,PI}=Math
const walnut=0x6d3828,ivory=0xfff5dd,aqua=0x42b2ad,leaf=0x438548
const el=id=>document.getElementById(id)
function furniture(scene){
 const b=new Batch()
 // Plank floor, paneled walls and painted trim.
 b.box(0,-.22,0,9.13,.38,5.99,walnut)
 for(let i=0;i<13;i++){
   let z=-2.7+.45*i,x=-4.45
   for(let end of [-2.25+i%3*.78,1+i%3*.85,4.45]){
      b.box((x+end)/2,-.027,z,end-x-.019,.054,.439,[0xea9953,0xd8874a,0xe39750,0xe8a258][(i+Math.floor(end))&3])
      x=end
   }
 }
 b.box(0,2.05,-2.9,9,4.17,.16,0xffe5b7)
 b.box(0,.62,-2.79,9,1.25,.12,wood)
 for(let j=-9;j<=9;j++)b.box(j*.48,.61,-2.717,.445,1.18,.041,woodL)
 for(let h of [.12,1.24,4.13])b.box(0,h,-2.72,9.06,.153,.26,walnut)
 for(const s of [-1,1]){
    b.box(s*4.43,2.06,-2.79,.26,4.29,.35,walnut)
    b.box(s*4.45,.52,0,.17,1.04,5.86,woodL)
    b.box(s*4.45,1.05,0,.24,.119,5.96,walnut)
    b.box(s*4.46,.52,2.82,.28,1.26,.32,walnut)
    b.box(s*4.46,1.17,2.82,.31,.106,.34,woodL)
 }
 // Woven sunburst rug.
 for(const [h,r,c] of [[.011,1.84,0xa7452e],[.021,1.73,cream],[.031,1.61,0xdb6337],[.041,1.26,0xa7452e],[.051,1.17,0xd95a36],[.061,.57,gold]]){
    b.cyl(-.62,h,.64,r,r,.014,c,36)
 }
 for(let j=0;j<18;j++){
    const a=j*PI/9
    b.box(-.62+1.435*sin(a),.056,.64+1.435*cos(a),.156,.023,.158,cream,a+.785)
    b.box(-.62+.87*sin(a),.065,.64+.87*cos(a),.069,.016,.37,gold,a)
 }
 // Ocean window, open curtains and tiebacks.
 b.box(-.6,2.63,-2.643,3.04,2.37,.18,walnut)
 for(const x of [-2.02,-.6,.82])b.box(x,2.65,-2.391,.082,2.19,.114,ivory)
 for(const y of [1.58,2.69,3.71])b.box(-.6,y,-2.391,2.92,.097,.114,ivory)
 b.box(-.6,1.485,-2.414,3.51,.142,.53,woodL)
 b.cyl(-.6,3.92,-2.27,.055,.055,4.08,walnut,8,0,0,PI/2)
 for(const s of [-1,1]){
   for(let k=0;k<4;k++){
      const x=-.6+s*(1.35+k*.16),c=k%2?teal:aqua
      b.box(x,3.17,-2.202+k*.043,.207,1.52,.162,c,0,0,s*.189)
      b.box(x+.02*s,2.014,-2.202+k*.043,.188,.94,.16,c,0,0,-s*.239)
   }
   b.box(-.6+s*1.658,2.46,-2.08,.72,.123,.411,gold)
   b.blob(-.6+s*2.068,3.92,-2.27,.107,.107,.107,gold,1)
 }
 // Blue patchwork bed and two plump pillows.
 const x=2.47
 for(let side of [-1,1])for(let end of [-1,1]){
   const px=x+side*1.127,z=-.22+end*2.035,h=end===1?1.015:1.72
   b.box(px,h/2,z,.18,h,.18,walnut)
   b.blob(px,h,z,.152,.147,.152,gold,2)
 }
 b.box(x,.88,-2.25,2.21,1.36,.152,wood)
 b.box(x,1.29,-2.156,1.96,.386,.052,woodL)
 star(b,x,1.285,-2.115,.168,cream)
 b.box(x,.402,-.212,2.3,.351,4.06,walnut)
 b.box(x,.64,-.22,2.27,.32,3.96,ivory)
 for(let j of [-1,1])b.blob(x+.473*j,.852,-1.563,.591,.202,.582,cream,2,j*.19)
 b.box(x,.693,1.843,2.18,.47,.117,woodL)
 b.box(x,.936,1.843,2.28,.097,.167,wood)
 const cover=new Batch()
 cover.box(x,.831,.407,2.315,.305,2.81,teal)
 for(let j=0;j<4;j++)for(let k=0;k<5;k++){
    const X=x+(j-1.5)*.574,Z=-.69+k*.544
    cover.box(X,.987,Z,.578,.056,.548,(j+k)%2?aqua:0x228890)
    if((j+k)%2)cover.box(X,1.022,Z,.168,.019,.168,cream,.785)
 }
 cover.box(x,1.014,-.849,2.345,.154,.337,ivory)
 for(let z of [1.198,1.34])cover.box(x,1.026,z,2.334,.024,.053,gold)
 const quilt=cover.finish(scene)
 function pot(x,y,z,r){
    b.cyl(x,y+r*.5,z,r*.69,r,r,0xb5492a,9)
    b.cyl(x,y+r,z,r*1.07,r*1.07,.22*r,0xfd9151,9)
    for(let i=0;i<7;i++){
       const a=2.39*i
       b.blob(x+sin(a)*r*.71,y+r*(1.6+i%3*.27),z+cos(a)*r*.74,.35*r,r,.41*r,i%2?leaf:0x87b646,1,a,0,-.82*sin(a))
    }
 }
 pot(-3.72,0,1.82,.48)
 pot(.2,1.58,-2.232,.17)
 // Writer's desk, shelves, notebooks and a folded letter.
 for(const X of [-3.94,-1.88])for(const z of [-1.93,-.897])b.box(X,.548,z,.144,1.096,.16,walnut)
 b.box(-2.93,1.11,-1.41,2.54,.177,1.44,woodL)
 b.box(-2.93,.86,-.892,2.27,.31,.165,wood)
 b.blob(-2.93,.85,-.752,.081,.081,.081,gold,1)
 b.box(-2.89,1.209,-1.32,.736,.015,.53,cream,-.18)
 for(let j=0;j<3;j++)b.box(-2.89,1.221,-1.45+.09*j,.45,.007,.018,navy,-.18)
 b.cyl(-1.993,1.32,-1.65,.134,.112,.243,navy,8)
 b.beam([-1.99,1.4,-1.65],[-1.65,2.08,-1.64],.024,walnut)
 b.blob(-1.741,1.891,-1.64,.089,.311,.046,ivory,1,0,0,-.49)
 for(let j of [-1,1])for(let k of [-1,1])b.box(-2.953+.266*j,.324,-.091+.266*k,.102,.64,.106,walnut)
 b.cyl(-2.953,.688,-.091,.47,.48,.156,woodL,12)
 b.cyl(-2.953,.789,-.091,.413,.398,.074,0x448586,12)
 for(let y of [2.13,3.08]){
    b.box(-3.441,y,-2.465,1.53,.105,.53,wood)
    for(let i=0;i<7;i++){
       const h=.452+sin(i*7+y)*.133
       b.box(-4.03+i*.186,y+.06+h/2,-2.455,.169,h,.33,[teal,red,navy,0xe59b32,leaf][i%5])
       b.box(-4.03+i*.186,y+.143,-2.28,.153,.039,.018,cream)
    }
 }
 // Lighthouse portrait and string of pennants.
 b.box(2.763,2.819,-2.662,1.93,1.54,.163,walnut)
 b.box(2.763,2.819,-2.562,1.73,1.344,.075,0x65c6cd)
 b.box(2.763,2.346,-2.51,1.73,.38,.047,teal)
 b.blob(3.137,3.128,-2.503,.188,.188,.028,gold,2)
 b.box(2.536,2.824,-2.452,.277,.634,.057,cream)
 b.box(2.536,2.797,-2.41,.28,.152,.04,red)
 b.tri([2.263,3.112,-2.43],[2.78,3.112,-2.43],[2.536,3.373,-2.43],red)
 for(let i=0;i<8;i++){
    let x=1.746+i*.32,y=3.944-.18*sin(PI*i/7)
    b.tri([x-.145,y,-2.34],[x+.145,y,-2.34],[x,y-.31,-2.34],[red,gold,aqua][i%3])
 }
 // Reading lamp.
 b.cyl(-3.762,1.24,-1.584,.249,.205,.083,walnut)
 b.cyl(-3.762,1.51,-1.584,.04,.04,.571,gold)
 b.cyl(-3.762,1.823,-1.584,.364,.18,.438,0xffa236,10)
 b.finish(scene)
 const lamp=new T.PointLight(0xffae43,6,6)
 lamp.position.set(-3.68,1.705,-1.41);scene.add(lamp)
 const glow=halo(0xffb037,2.6,.7);glow.position.set(-3.73,1.82,-1.253);scene.add(glow)
 const cat=new Batch()
 cat.blob(1.441,.284,2.398,.61,.325,.372,0xf78b28,2)
 cat.blob(1.127,.428,2.486,.331,.256,.285,0xffa63d,2)
 for(let j of [-1,1]){
    cat.cyl(1.126+.171*j,.68,2.46,.124,.017,.23,0xe67022,4)
    cat.blob(1.113+.11*j,.451,2.745,.044,.018,.014,walnut)
 }
 cat.blob(1.68,.266,2.62,.399,.108,.154,cream,1)
 const pet=cat.finish(scene)
 return {lamp,glow,quilt,pet}
}

function windowView(scene){
 const sky=new T.Mesh(new T.PlaneGeometry(2.79,2.04),new T.MeshBasicMaterial())
 sky.position.set(-.6,2.632,-2.503);scene.add(sky)
 const landscape=new Batch(),sun=new Batch(),moon=new Batch()
 landscape.box(-.6,1.95,-2.479,2.8,.691,.019,0x238caa)
 for(let i=0;i<7;i++)landscape.box(-1.76+i*.35,1.86+.226*sin(i*4),-2.46,.23,.034,.02,0xbde1cc)
 landscape.tri([-.19,2.25,-2.446],[.83,2.25,-2.446],[.421,2.82,-2.446],0x458980)
 landscape.box(-1.31,2.161,-2.433,.46,.09,.033,walnut)
 landscape.tri([-1.34,2.255,-2.432],[-1.34,2.701,-2.432],[-1.036,2.255,-2.432],red)
 landscape.tri([-1.39,2.234,-2.432],[-1.39,2.572,-2.432],[-1.583,2.234,-2.432],ivory)
 landscape.finish(scene)
 sun.blob(-1.34,3.142,-2.458,.211,.211,.033,0xffec89,2)
 moon.blob(-1.34,3.142,-2.458,.211,.211,.033,0xfff6bd,2)
 for(let k=0;k<11;k++)star(moon,-1.84+.23*k,3.136+.352*sin(5*k),-2.426,.034,ivory)
 const solar=sun.finish(scene,plainMat),lunar=moon.finish(scene,plainMat)
 const drops=new Batch()
 for(let i=0;i<22;i++)drops.box(1.235*sin(78*i),.7*cos(i*56),0,.018,.143,.01,0xe1faff,0,0,-.23)
 const rain=drops.finish(scene,plainMat)
 return (day,wet,t)=>{
    sky.material.color.set(0x203766).lerp(new T.Color(wet?0x6ba2b2:0x71cfee),day)
    solar.visible=day>.5&&!wet;lunar.visible=day<=.5&&!wet
    rain.visible=wet;rain.position.set(-.59,2.634-(t*1.181% .29)+.145,-2.422)
 }
}
function build(){
 const scene=new T.Scene()
 const eyes=new T.PerspectiveCamera(72,1,.048,33)
 const walls=new Batch()
 for(let s of [-1,1]){
    walls.box(s*4.52,2.69,0,.13,3.61,5.94,0xf1cf95)
    for(let j=-2;j<=2;j++)walls.box(s*4.435,2.73,j*1.4,.09,3.7,.16,wood)
 }
 walls.box(0,4.37,0,9.21,.22,6.12,wood)
 walls.box(0,2.1,2.94,9.04,4.36,.14,0xf1cf95)
 walls.box(0,.54,2.82,9.02,1.06,.119,woodL)
 walls.box(0,1.12,2.82,9.02,.13,.138,walnut)
 for(let z=-2;z<=3;z++)walls.box(0,4.216,z,9.04,.19,.1,walnut)
 walls.finish(scene)
 const {lamp,glow,quilt,pet}=furniture(scene)
 const sky=windowView(scene)
 const key=new T.DirectionalLight(0xffedd2,1.61),fill=new T.HemisphereLight(0xfff2da,0xe99267,1.48)
 key.position.set(-4,8,4);key.castShadow=true
 Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:25})
 key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.024
 scene.add(key,fill)
 const bed=new T.Box3(new T.Vector3(1.3,.07,-2.23),new T.Vector3(3.71,1.54,1.9))
 const hitBed=(x,y)=>{
    const r=new T.Raycaster()
    r.setFromCamera(new T.Vector2(x/viewport.width*2-1,1-y/viewport.height*2),eyes)
    return r.ray.intersectsBox(bed)
 }
 function draw(renderer,g,t,u,lights,day,pan,tilt){
    const night=1-day,ratio=viewport.width/viewport.height
    // Use the same eye camera throughout. Move to the pillow only while the screen is dark.
    const asleep=u>=.64&&u<2.46
    eyes.aspect=ratio;eyes.fov=ratio<.8?90:72
    if(asleep){
       eyes.position.set(2.35,1.39+.012*sin(t*3),-1.49)
       eyes.lookAt(-.6,2.03,-1.08)
    }else{
       eyes.position.set(-.58,1.64,2.34)
       eyes.rotation.set(-tilt,-pan,0,'YXZ')
    }
    eyes.updateProjectionMatrix()
    const light=lights
    glow.material.opacity=light?.56+.13*night+.05*sin(t*4):0
    lamp.intensity=light?4+night*8:0
    key.intensity=.5+day*1.41;fill.intensity=.78+day*.84
    fill.color.set(0xa4b9fa).lerp(new T.Color(0xfff4dc),day)
    sky(day,rainy(g.s.life)&&!asleep,t)
    pet.visible=g.s.cat
    quilt.position.y=asleep?.207+.026*sin(t*4):0
    pet.scale.y=1+.035*sin(t*3)
    renderer.shadowMap.autoUpdate=true
    renderer.render(scene,eyes)
 }
 return {draw,hitBed}
}
export function bedroom(get,renderer,exit){
 let pan=.61,tilt=.15,room,lamplit=true,stage='idle',timer=0,t=0,daylight=1
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const set=(id,value)=>el(id).textContent=value
 function paint(){
   const g=get(),l=g.s.life,awake=stage==='morning',sleeping=stage==='sleeping'
   const wet=l.plots.filter(p=>p.wet&&!ready(p)).length,dry=l.plots.filter(p=>p.seed>=0&&!p.wet).length
   set('homeDay',sleeping?'第 '+(l.day-1)+' 天 · 入夜':'第 '+l.day+' 天 · '+weather(l.day))
   set('homeTitle',awake?'早安，晴帆港':sleeping?'晚安，海风小屋':'海风小屋')
   set('homeReport',awake?[unread(l)?'信箱里有 '+unread(l)+' 封新信。':'',l.plots.some(ready)?l.plots.filter(ready).length+' 块菜畦可以收获。':'',rainy(l)?'雨水浇透了菜园。':fair(l)?'今天赶集，卖价涨了一半。':'栗子在鸡舍等你。'].join(''):
     sleeping?'海浪声渐渐远了……':[
     '明天'+weather(l.day+1)+'。',wet?wet+' 块菜畦会在清晨成熟。':'',dry?dry+' 块还没浇水。':'',l.quest>=0?'今天的心愿会过期。':'',l.visit>=0||l.party.length?'客人会回家。':''].join(''))
   el('lf-sleep').hidden=awake||sleeping
   el('homeField').hidden=!awake;el('homeLeave').hidden=sleeping
   el('homeLamp').hidden=sleeping;set('homeLamp',lamplit?'关灯':'开灯')
   el('homeLamp').setAttribute('aria-pressed',String(lamplit))
   el('homeSkip').hidden=!sleeping
 }
 function show(){
    room??=build();pan=.61;tilt=.15
    stage='idle';lamplit=true
    const hr=get().s.hour
    daylight=hr<6||hr>=19?0:1
    el('homeUI').hidden=false;el('homeShade').style.opacity='0';paint()
    el('lf-sleep').focus({preventScroll:true})
 }
 function leave(destination){
    if(stage==='sleeping')return
    el('homeUI').hidden=true
    const g=get()
    g.s.life.indoors=false
    exit()
    if(destination==='field')g.living.to()
    else if(destination==='boat')g.recall()
    else {g.p.yaw=-2.62;g.cam=-.91;g.pitch=.315;g.updateAction();g.save()}
 }
 function wake(){
    stage='morning';daylight=1;lamplit=false;el('homeShade').style.opacity='0'
    paint();el('homeField').focus({preventScroll:true})
 }
 function sleep(){
    if(stage!=='idle'||!get().living.do('sleep'))return
    stage='sleeping';timer=t;paint();el('homeSkip').focus({preventScroll:true})
    if(reduced.matches)wake()
 }
 el('lf-sleep').onclick=sleep
 el('homeField').onclick=()=>leave('field')
 el('homeSkip').onclick=wake
 el('homeLeave').onclick=()=>leave()
 el('homeLamp').onclick=()=>{lamplit=!lamplit;paint();get().emit('sound','ui')}
 function draw(dt){
    t+=dt
    const u=stage==='sleeping'?t-timer:-1
    if(u>=3.1){wake();return}
    const dim=u<0?0:Math.max(smooth(.36,.58,u)*(1-smooth(.71,1.06,u)),smooth(1.92,2.37,u)*(1-smooth(2.52,2.95,u)))
    el('homeShade').style.opacity=String(dim)
    const sun=u<0?daylight:daylight*(1-smooth(.05,.76,u))+smooth(2.26,2.73,u)
    room.draw(renderer,get(),t,u,lamplit,sun,pan,tilt)
 }
 return {show,draw,look(dx,dy){
   if(stage==='sleeping')return
   pan=clamp(pan+dx,-1.18,1.18);tilt=clamp(tilt+dy,-.51,1.24)
 },click(x,y){if(stage==='idle'&&room.hitBed(x,y))sleep()},key(k){
    if(k==='Tab'){
       const buttons=Array.from(el('homeUI').querySelectorAll('button:not([hidden])'))
       buttons[(buttons.indexOf(document.activeElement)+1)%buttons.length]?.focus()
    }else if(stage==='sleeping'){if(k==='Escape'||k==='KeyE')wake()}
    else if(k==='Escape')leave()
    else if(k==='KeyG')leave('field')
    else if(k==='KeyR')leave('boat')
    else if(k==='KeyE'){if(stage==='idle')sleep();else leave('field')}
 }}
}
