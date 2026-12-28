import * as T from 'three'
import {Journey,fresh} from '../src/journey.js'
import {bottles,shells,residents,islands,lands,catHome,dist,ground,rng,TAU} from '../src/world.js'
import {makeSites,floorAt} from '../src/sites.js'
import {BODY,HEAD,boatClear,freeSea} from '../src/solids.js'
import assert from 'node:assert/strict'
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
globalThis.localStorage={setItem(){}}
const scene=new T.Scene(),sites=makeSites(scene),g=new Journey(sites.obs),w=g.world,rand=rng(9933)
let maxError=0,n=0
for(const {i,root} of sites.zones){
  const geom=root.children.find(c=>c.isMesh&&c.geometry.index)?.geometry
  const pos=geom.attributes.position.array,idx=geom.index.array
  for(let k=0;k<idx.length;k+=39){
    const a=idx[k]*3,b=idx[k+1]*3,c=idx[k+2]*3
    const x=(pos[a]+pos[b]+pos[c])/3,y=(pos[a+1]+pos[b+1]+pos[c+1])/3,z=(pos[a+2]+pos[b+2]+pos[c+2])/3
    if(y<-.25)continue
    maxError=Math.max(maxError,Math.abs(y-i.surface(x,z)));n++
  }
}
console.log('surface errors',maxError,n)
let blocked=[]
for(let r of residents.concat(bottles,shells,[catHome])){
 const range=residents.includes(r)?3.6:shells.includes(r)?2.52:4
 let count=0
 for(let j=0;j<40;j++){
    const x=r.x+Math.sin(TAU*j/40)*range*.78,z=r.z+Math.cos(TAU*j/40)*range*.78,y=floorAt(x,z)
    if(y>=-.25&&Math.abs(y-r.y)<2.65&&!w.blocked(x,z,y+.22,2,.565))count++
 }
 if(count<2)blocked.push([r.name||r.id,r.isle,r.x,r.z,count])
}
console.log('unreachable items',blocked)
const clips={}, examples=[],camera=[],stuck=[]
let total=0,bumps=0,frames=0,hover=0,log=[],susp=0
const pos=(o)=>[o.x,o.y,o.z].map(x=>+x.toFixed(3))
for(let i of islands){
 for(let j=0;j<28;j++){
   let a=TAU*j/28,p=g.p
   const rr=i.r*(.27+rand()*.7)
   Object.assign(p,{x:i.x+rr*Math.sin(a),z:i.z+rr*Math.cos(a),yaw:-a,y:62})
   g.s.mode='air';g.resetMotion()
   let ctl={x:0,z:0,shift:true}
   for(let k=0;k<645;k++){
      if(k>150&&k%92===0){ctl.z=rand()>.18?1:-1;ctl.x=2*rand()-1;ctl.shift=rand()>.2}
      if(k>250&&k%157===0)g.jump()
      const before={...p}
      g.tick(1/60,ctl,false)
      if(g.s.mode==='air'&&Math.abs(before.y-p.y)<.0001&&g.vy<-2&&p.y>.1){
         if(++hover===14){susp++;if(log.length<6)log.push([i.id,j,k,pos(p),w.blocked(p.x,p.z,p.y-.1,2.1,BODY)?.tag])}
      }else hover=0
      const h=g.s.mode==='swim'?1.22:2.1
      let o=w.blocked(p.x,p.z,p.y+.14,h-.14,.36)
      if(o){
        clips[o.tag]=(clips[o.tag]||0)+1
        if(examples.length<10&&clips[o.tag]<4)examples.push([i.id,j,k,o.tag,pos(p),g.s.mode])
      }
      if(Math.abs(p.y-before.y)>1.2||dist(p,before)>.63){
        if(bumps<9)stuck.push([i.id,j,k,pos(before),pos(p)])
        bumps++
      }
      if(k%22===0&&!o&&g.s.mode==='foot'){
         let theta=k*.34,r=5.5,look={x:p.x,y:p.y+1.44,z:p.z},dx=r*Math.cos(theta),dz=r*Math.sin(theta),dy=1.4
         let f=w.boom(look,dx,dy,dz),x=p.x+f*dx,z=p.z+f*dz,y=look.y+f*dy
         if(w.blocked(x,z,y-.06,.12,.09)||y<floorAt(x,z)+.08)camera.push(pos({x,y,z}))
         frames++
      }
      total++
   }
 }
}
console.log('Solid count',w.all.length,'frames',total,'clips',clips,'examples',JSON.stringify(examples))
console.log('hover',susp,JSON.stringify(log))
console.log('spikes',bumps,JSON.stringify(stuck),'obstructed views',camera.length,'of',frames)
if(process.argv.includes('--strict')){
 assert.equal(susp,0);assert.equal(blocked.length,0);assert(maxError<.001);assert.deepEqual(clips,{});assert.equal(bumps,0);assert.equal(camera.length,0)
}
