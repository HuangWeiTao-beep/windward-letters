import assert from 'node:assert/strict'
import * as T from 'three'
import {Dive,reefs,upgrade,airTime} from '../src/diving.js'
import {fresh,parseLog,Journey} from '../src/journey.js'
import {seabed} from '../src/reef.js'
import {makeSites} from '../src/sites.js'
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
globalThis.matchMedia=()=>({matches:true})
const old=fresh()
delete old.dive
let s=parseLog(JSON.stringify(old))
assert.equal(s.dive.cleared,0)
const initial=s.life.coins
assert(upgrade(s,'tank'));assert(!upgrade(s,'fins'))
assert.equal(s.life.coins,initial-32)
assert.equal(airTime(s.dive),96)
const {obs}=makeSites(new T.Scene())
const idle={x:0,z:0,turn:0,vertical:0}
for(const i of [0,1,2]){
 const spot=reefs[i]
 Object.assign(s.boat,{x:spot.x,z:spot.z})
 const g=new Journey(obs,s)
 assert.equal(g.p.x,spot.x)
 const d=new Dive(s,i)
 const world=seabed(d,null,'auto')
 for(let j=0;j<4;j++){
    const o=d.target()
    d.align()
    for(let t=0;t<800&&d.range(o)>2.5;t++)d.tick(1/60,{...idle,z:1})
    assert.ok(d.range(o)<=3.25,spot.name+' · '+j)
    assert.equal(d.use(),j===3?'treasure':'page')
    assert.equal(parseLog(JSON.stringify(s)).dive.pages[i],d.mask)
 }
 world.dispose()
 assert.equal(s.dive.cleared,i+1)
 assert.equal(d.use(),'return')
 s=parseLog(JSON.stringify(s))
}
assert.equal(s.life.coins,initial-32+36+58+90)
const d=new Dive(s,2)
d.air=8;Object.assign(d.p,d.vents[0])
assert.equal(d.tick(.01,idle),'air')
d.air=.01;assert.equal(d.tick(.02,idle),'empty')
assert.equal(parseLog(JSON.stringify({...s,dive:{pages:[8,7,7],cleared:3,tank:999}})).dive.cleared,0)
console.log('Legacy, sites, reefs, rewards, upgrades and oxygen PASS')
