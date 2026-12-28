import * as T from 'three'
import {hull} from '../src/solids.js'
import {Journey} from '../src/journey.js'
import {ground,islands,dist,catHome} from '../src/world.js'
import {makeSites,floorAt} from '../src/sites.js'
import assert from 'node:assert/strict'
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
globalThis.localStorage={setItem(){}}
const scene=new T.Scene(),sites=makeSites(scene),g=new Journey(sites.obs)
const failures=[]
const step=(duration,z=1,shift=true,x=0)=>{for(let t=0;t<duration;t++)g.tick(1/60,{x,z,shift})}
function set(mode,x,z,yaw=0,y=floorAt(x,z)){
 g.s.mode=mode;Object.assign(g.p,{x,z,yaw,y});g.resetMotion()
}
let check=(label,pass)=>{if(!pass)failures.push(label);console.log(label,pass?'ok':'FAIL',g.s.mode,[g.p.x,g.p.y,g.p.z].map(x=>x.toFixed(2)).join(' '))}
set('boat',-15,94,0,0);step(180);check('Prow vs. pier',g.p.z>=77.52)
set('boat',-4,93,0,0);step(190);check('Bow vs. sand',floorAt(g.p.x,g.p.z-2.68)<-.15)
set('foot',-14.9,67.4,-Math.PI/2,1.22);step(26);check('Pier barrels',g.p.x>=-15.49)
set('foot',5.6,40,Math.PI/2);step(40);check('Fence',g.p.x<8.29)
set('foot',-10,46.5);step(35);check('Resident',g.p.z>42.77||Math.abs(g.p.x+10)>.7)
set('foot',catHome.x,51.4);step(40);check('Cat crate',g.p.z>48.7)
set('foot',-14.8,66,0,1.22);g.jump();step(8,0);check('Can jump',g.p.y>1.94)
set('air',-14,12,0,29);g.vy=-20;step(105,0);check('Roof landing',g.s.mode==='foot'&&g.p.y>ground(-14,12)+7)
set('air',18,-7,0,55);step(150,0);check('Lighthouse landing',g.p.y>=islands[0].flat+23)
set('air',38-18,269-13,0,48);step(157,0);check('Mushroom landing',g.p.y>ground(20,256)+8)
set('foot',-339,-322.2,0);step(98);check('Whale ribs tunnel',g.p.z< -336)
set('foot',367,-262,0);step(44);check('Falls entrance',g.p.z < -267)
set('air',367,-270,0,51);step(135,0);check('Falls bridge top',g.p.y>=32.48)
set('boat',10,155,0,0);g.act();step(80,0);let clearance=Infinity
for(let k=0;k<45;k++){
  step(1,1,true,-1)
  for(const [z,w] of hull)clearance=Math.min(clearance,Math.hypot(g.p.x-10,g.p.z-155-z)-w)
}
check('Swimmer vs. parked boat',clearance>.512)
for(const [label,u,v,y] of [['Mast',0,-.66,6.7],['Sail',-1.7,-2,3.6],['Deck',.13,1.27,1]]){
  set('air',10+u,155+v,0,18);step(145,0)
  check(label+' landing',g.s.mode==='foot'&&g.p.y>=y&&g.action?.key==='board')
  g.act();check(label+' back aboard',g.s.mode==='boat'&&Math.abs(g.p.x-10)<.002&&Math.abs(g.p.z-155)<.002)
  Object.assign(g.s.boat,{x:10,y:0,z:155,yaw:0})
}
for(let shift of [false,true]){
  const inbound=new Journey(sites.obs)
  let count=0
  for(let n=0;n<250;n++){
    inbound.tick(.0167,{z:1,x:0,shift})
    if(!inbound.land)continue
    const a=new Journey(sites.obs,JSON.parse(JSON.stringify(inbound.s)))
    a.act();count++
    for(let j=0;j<610&&a.action?.key!=='light';j++)a.tick(.0167,{x:0,z:1,shift:true})
    if(a.action?.key!=='light')failures.push('land at frame '+n+', sprint='+shift)
  }
  assert(count>=60)
  console.log(shift?'Sprint':'Sail','approach windows checked',count)
}
const g2=new Journey(sites.obs);for(let k=0;k<420;k++)g2.tick(.016,{x:0,z:1});console.log('harbor',g2.p,g2.land)
console.log('failed',failures.length,failures)
if(process.argv.includes('--strict'))assert.deepEqual(failures,[])
