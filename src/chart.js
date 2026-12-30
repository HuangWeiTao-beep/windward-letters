import {lands,islands,shells,bottles,race,profile,TAU,rng,dist,clamp,bearing,ground,LIMIT} from './world.js'
import {reefs} from './diving.js'
const W=1140,C=W*.5,sz=1632,k=sz/W,{sin,cos,PI}=Math
let chart
function circle(c,x,z,r,col,stroke,width=1) {
  c.beginPath();c.arc(x,z,r,0,TAU)
  if(col){c.fillStyle=col;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function poly(c,pts,stroke,width,fill) {
  c.beginPath();pts.forEach(([x,y],i)=>i===0?c.moveTo(x,y):c.lineTo(x,y))
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function landShape(i) {
  const pts=[]
  for(let j=0;j<132;j++){
    let a=j*TAU/132,lo=i.r*.32,hi=i.r*1.35
    for(let k=0;k<11;k++){
       let d=(hi+lo)*.5
       if(profile(i,sin(a)*d,cos(a)*d)<1)lo=d;else hi=d
    }
    pts.push([lo*sin(a),lo*cos(a)])
  }
  return pts
}
function build(){
 chart=document.createElement('canvas');chart.width=chart.height=sz
 const c=chart.getContext('2d'),rand=rng(931)
 c.scale(k,k);c.translate(C,C)
 let b=c.createRadialGradient(-92,-83,10,0,0,803)
 b.addColorStop(0,'#278998');b.addColorStop(.72,'#186879');b.addColorStop(1,'#104e61')
 c.fillStyle=b;c.fillRect(-C,-C,W,W)
 for(let j=0;j<410;j++){
   let x=rand()*W-C,y=rand()*W-C,w=rand()*13+5
   poly(c,[[x-w,y],[x-w*.66,y-3],[x-w*.33,y],[x,y-3],[x+w*.33,y],[x+w*.66,y-3],[x+w,y]],'#d2ffed27',1.8)
 }
 c.lineWidth=1.15;c.strokeStyle='#ecf8d425'
 for(let j=-500;j<=500;j+=100){c.beginPath();c.moveTo(-C,j);c.lineTo(C,j);c.moveTo(j,-C);c.lineTo(j,C);c.stroke()}
 c.strokeStyle='#f5e0ae8c';c.lineWidth=2.1;c.setLineDash([8,8]);c.strokeRect(-LIMIT,-LIMIT,LIMIT*2,LIMIT*2);c.setLineDash([])
 for(let i of lands){
    c.save();c.translate(i.x,i.z);let p=landShape(i)
    for(let [scale,fill,stroke,n] of [[1.29,'#69dcc62a','#b1ebcd66',1.2],[1.14,'#5bc4b888','#a4e0c68c',1.8],[1,'#ffde9c','#0e5768',2],[.86,i.tint,'#fff1b5',2],[.68,'#f6f0c622','#fff9cf77',1.5]]){
       c.save();c.scale(scale,scale);poly(c,p,stroke,n,fill);c.restore()
    }
    if(i.id<9){
       for(let j=0;j<7;j++){
         let a=rand()*TAU,d=i.r*(.19+rand()*.48),x=sin(a)*d,y=cos(a)*d
         if(i.id===2||i.id===3||i.id===8){
           poly(c,[[x-10,y+5],[x,y-15],[x+11,y+5]],null,0,'#194c5959')
           poly(c,[[x,y-15],[x+1,y-4],[x+4,y-8]],null,0,'#fff7dfc9')
         }else {
           circle(c,x,y,rand()*6.1+3,'#114b394b')
           circle(c,x-1.3,y-1.2,2.5,'#fff7df99')
         }
       }
    }
    c.restore()
 }
 // Printed wind rose in the open south-western sea.
 c.save();c.translate(-412,399)
 for(let r of [52,58])circle(c,0,0,r,null,'#ffecc185',2)
 for(let j=0;j<8;j++){
    const h=j%2===0?72:44
    poly(c,[[-10,0],[0,-h],[0,0]],null,0,'#ffe9bbdd')
    poly(c,[[10,0],[0,-h],[0,0]],null,0,'#edbd7588');c.rotate(PI/4)
 }
 c.font='bold 28px Georgia';c.textAlign='center';c.fillStyle='#fff1ca';c.fillText('N',0,-81)
 circle(c,0,0,7,'#105462','#f9cd79',3);c.restore()
 c.setLineDash([5,7]);poly(c,race.map(v=>[v.x,v.z]),'#ffe6a2a6',3);c.setLineDash([])
}
function player(c,x,z,angle,size){
  c.save();c.translate(x,z);c.rotate(angle);c.scale(size,size)
  c.lineJoin='round';poly(c,[[0,-1.1],[.72,.84],[0,.51],[-.72,.84]],'#fdfde8',.17,'#ef623e');c.restore()
}
function diamond(c,x,z,r=9){
  c.save();c.translate(x,z);c.rotate(PI/4);c.lineWidth=2.4;c.strokeStyle='#fffbe3'
  c.fillStyle='#f6ae35';c.fillRect(-r/2,-r/2,r,r);c.strokeRect(-r/2,-r/2,r,r);c.restore()
}
function lamp(c,x,z,on,s=1){
  c.save();c.translate(x,z);c.scale(s,s)
  circle(c,0,0,16,on?'#ffcb58':'#153c4b','#fff8d8',2.4)
  let color=on?'#824324':'#ffedbe'
  poly(c,[[-4.4,8],[-2.8,-1],[2.8,-1],[4.4,8]],null,0,color)
  poly(c,[[-5.4,-5],[0,-10],[5.4,-5]],null,0,color)
  poly(c,[[-6,-2],[6,-2]],color,1.6)
  c.restore()
}
function starFlag(c,x,y,r,clr){
   c.save();c.translate(x,y);c.lineJoin='round'
   poly(c,[[-r*.4,r*.55],[-r*.4,-r*.8],[r*.77,-r*.48],[-r*.45,-r*.19]],'#fff6d7',r*.139,clr)
   c.restore()
}
export function drawRadar(canvas,g,target){
 if(!chart)build()
 const c=canvas.getContext('2d'),s=g.s,p=g.p,w=canvas.width,r=s.mode==='ride'||s.mode==='glide'?190:s.mode==='boat'?127:82,m=w*.5/r
 c.setTransform(1,0,0,1,0,0);c.fillStyle='#0a4359';c.fillRect(0,0,w,w)
 c.drawImage(chart,(p.x+C-r)*k,(p.z+C-r)*k,r*2*k,r*2*k,0,0,w,w)
 c.setTransform(m,0,0,m,(r-p.x)*m,(r-p.z)*m)
 c.fillStyle='#fff3b631';c.beginPath();c.moveTo(p.x,p.z);c.arc(p.x,p.z,r*.67,g.cam-PI/2-.51,g.cam-PI/2+.51);c.fill()
 for(let i of islands.slice(0,5))if(dist(i,p)<r*1.6)lamp(c,i.gate.x,i.gate.z,s.lit.includes(i.id),1.01/m)
 for(let o of bottles)if(!s.mail.includes(o.id)&&dist(o,p)<r)circle(c,o.x,o.z,8/m,'#5cfeff','#116688',2/m)
 for(let o of g.living.spots)if(!s.life.taken.includes(o.id)&&dist(o,p)<r)circle(c,o.x,o.z,4.15/m,'#8dffc3','#105451',1.61/m)
 for(let o of g.living.people)if(dist(o,p)<r)circle(c,o.x,o.z,5.92/m,'#ff7692','#fffbee',2.12/m)
 if(dist({x:18.5,z:37.8},p)<r)circle(c,18.5,37.8,8.61/m,'#297554','#fffad2',2.4/m)
 for(let o of shells)if(!s.shells.includes(o.id)&&dist(o,p)<r)circle(c,o.x,o.z,5.8/m,'#ffc74d','#81502e',1.9/m)
 if(s.mode!=='boat')circle(c,s.boat.x,s.boat.z,8.66/m,'#f54f34','#fff',3.2/m)
 if(dist(p,race[0])<r)starFlag(c,race[0].x,race[0].z,17/m,'#dd7048')
 if(target){
   const a=bearing(p,target),d=Math.min(r*.84,dist(p,target)),X=p.x+d*sin(a),Z=p.z-d*cos(a)
   c.setLineDash([5/m,6/m]);poly(c,[[p.x,p.z],[X,Z]],'#fff3b9',2.4/m);c.setLineDash([])
   diamond(c,X,Z,14/m)
 }
 player(c,p.x,p.z,p.yaw,20/m)
}
export function drawChart(canvas,g,chosen){
 if(!chart)build()
 const c=canvas.getContext('2d'),s=g.s,p=g.p
 const w=canvas.width
 c.setTransform(1,0,0,1,0,0);c.drawImage(chart,0,0,w,w)
 c.scale(w/W,w/W);c.translate(C,C);c.textAlign='center';c.lineCap='round';c.lineJoin='round'
 for(const v of islands)if(!s.seen.includes(v.id)&&v.id!==0){
    const r=v.r*1.7,cloud=c.createRadialGradient(v.x,v.z,0,v.x,v.z,r)
    cloud.addColorStop(0,'#cee5deda');cloud.addColorStop(.64,'#c9e7e1b5');cloud.addColorStop(1,'#badee200')
    circle(c,v.x,v.z,r,cloud)
 }
 if(chosen){
   const i=islands[chosen.id],r=chosen.type==='isle'?i.r*1.28:24
   c.setLineDash([9,8]);circle(c,chosen.x,chosen.z,r,null,'#fff2a0',3.6)
   poly(c,[[p.x,p.z],[chosen.x,chosen.z]],'#ffdb7f',3.6);c.setLineDash([])
   if(chosen.type==='point')diamond(c,chosen.x,chosen.z,21)
 }
 const label=(n,x,z,col='#fff8dd',size=26)=>{
   c.font='700 '+size+'px "Microsoft YaHei", sans-serif'
   c.lineWidth=7.5;c.strokeStyle='#104857';c.fillStyle=col
   c.strokeText(n,x,z);c.fillText(n,x,z)
 }
 for(let i of islands){
    const seen=s.seen.includes(i.id),on=s.lit.includes(i.id)
    if(i.main)lamp(c,i.gate.x,i.gate.z,on,1.28)
    else if(seen)circle(c,i.x,i.z,11,'#fabf67','#fff5c1',2.8)
    label(i.name,i.x,i.z+i.r*.79+22,on?'#ffdd78':'#fffbdf',27)
 }
 for(let j=0;j<reefs.length;j++){
   const q=reefs[j]
   circle(c,q.x,q.z,20,'#074052','#85ffe5',4)
   label(j<s.dive.cleared?'✓':String(j+1),q.x,q.z+9,'#9affec',27)
 }
 starFlag(c,race[0].x,race[0].z,29,'#ed6424')
 label('逐风赛',race[0].x-21,race[0].z+39,'#ffdf99',21)
 if(s.mode!=='boat')circle(c,s.boat.x,s.boat.z,10,'#ea6447','#fff9dd',3)
 player(c,p.x,p.z,p.yaw,20)
 if(g.pin)diamond(c,g.pin.x,g.pin.z,18)
}
export function chartPoint(uv){
 let x=clamp(uv.x*W-C,-LIMIT,LIMIT),z=clamp(uv.y*W-C,-LIMIT,LIMIT)
 const reef=reefs.findIndex(r=>dist(r,{x,z})<31)
 if(reef>=0)return {type:'reef',id:reef,...reefs[reef]}
 const hit=islands.find(i=>dist(i,{x,z})<i.r*1.11||Math.abs(i.x-x)<66&&Math.abs(i.z+i.r*.79+15-z)<19)
 if(hit)return {type:'isle',id:hit.id,x:hit.x,z:hit.z}
 if(dist(race[0],{x,z})<34)return {type:'race',...race[0]}
 return {type:'point',x,z,y:Math.max(2,ground(x,z)+2)}
}

// Store pan in fractions of the unscaled chart so a rotated phone uses the same picking math.
export function chartGesture(canvas,localPoint,choose){
 const box=canvas.parentElement,touches=new Map()
 let zoom=1,x=0,y=0,moved=false,start
 const span=()=>{const [a,b]=touches.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0}
 function update(scale,cx=.5,cy=.5){
    const next=clamp(scale,1,4)
    x=clamp(cx-(cx-x)*next/zoom,1-next,0)
    y=clamp(cy-(cy-y)*next/zoom,1-next,0)
    zoom=next
    canvas.style.transform='translate('+x*100+'%,'+y*100+'%) scale('+zoom+')'
    document.getElementById('mapReset').textContent=Number(zoom.toFixed(1))+'×'
 }
 canvas.onpointerdown=e=>{
    const a=localPoint(e,box)
    canvas.setPointerCapture(e.pointerId)
    if(!touches.size){start=a;moved=false}else moved=true
    touches.set(e.pointerId,a)
 }
 canvas.onpointermove=e=>{
    const prev=touches.get(e.pointerId)
    if(!prev)return
    const p=localPoint(e,box),before=span()
    touches.set(e.pointerId,p)
    if(!moved&&Math.hypot(start.x-p.x,start.y-p.y)<.026)return
    moved=true
    if(before>.01){
      const [a,b]=touches.values()
      update(zoom*span()/before,(a.x+b.x)/2,(a.y+b.y)/2)
    }else{x+=p.x-prev.x;y+=p.y-prev.y;update(zoom)}
 }
 canvas.onpointerup=e=>{
    if(touches.delete(e.pointerId)&&!moved)choose(chartPoint(localPoint(e,canvas)))
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>touches.delete(e.pointerId)
 canvas.onwheel=e=>{e.preventDefault();const p=localPoint(e,box);update(zoom*Math.exp(-e.deltaY*.002),p.x,p.y)}
 for(const [id,m] of [['mapIn',1.5],['mapOut',1/1.5],['mapReset',0]])document.getElementById(id).onclick=()=>update(zoom*m)
}
