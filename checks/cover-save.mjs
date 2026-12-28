import * as T from 'three'
import {Journey,parseLog,fresh,saved} from '../src/journey.js'
import {islands,rng,dist,shells,bottles,residents,catHome} from '../src/world.js'
import assert from 'node:assert/strict'
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
let last
globalThis.localStorage={setItem:(k,v)=>last=v,getItem:k=>last}
const {makeSites}=await import('../src/sites.js')
const {obs}=makeSites(new T.Scene())
const rr=rng(853)
for(let o of [...residents,...bottles,...shells,catHome]){
  const blocked=obs.filter(v=>dist(v,o)<v.r+.32&&v.top>=o.y&&v.bottom<o.y+1.8)
  if(blocked.length)console.log("object close to",o.name||o.id,blocked.length)
}
let g=new Journey(obs),seen=new Set()
function validate(){
  g.save()
  const cleaned=saved()
  assert.ok(cleaned,JSON.stringify(g.s))
  seen.add(g.s.mode)
  let reloaded=new Journey(obs,cleaned)
  assert.deepEqual(reloaded.p,g.p)
  assert.deepEqual(reloaded.s.lit,g.s.lit)
  assert.deepEqual(reloaded.s.mail,g.s.mail)
  return reloaded
}
validate()
g.act()
for(let j=0;j<80;j++){g.tick(.01667);validate()}
g.recall()
for(let i=0;i<5;i++){
  g.s.lit.push(i);g.warp(islands[i]);validate()
  g.act()
  for(let j=0;j<440;j++){
    g.tick(.01667,{z:1,x:0})
    if(i===4&&g.action?.key==='deliver')g.act()
    if(j%35===0)g=validate()
  }
  if(i===4){assert(g.s.sent);g.summon();validate();g.act();validate()}
  g.recall();validate()
}
for(let i=0;i<25000;i++){
  if(i%820===1)g.summon()
  if(i%487===1)g.recall()
  if(i%365===1)g.act()
  if(i%88===1)g.jump()
  g.tick(.013+rr()*.004,{x:rr()-.32,z:.7+rr()*.3,jump:rr()>.52,shift:rr()>.53})
  if(i%25===0)g=validate()
}
assert.equal(seen.size,6)
let rejected=0
for(let bad of [{...fresh(),mode:'ride'}, {...fresh(),sent:true},{...fresh(),v:3},{...fresh(),p:{x:0,y:0}}, {...fresh(),lit:[0,0]},{...fresh(),lit:[-1]}, {...fresh(),fish:[0,8]}, {...fresh(),play:-7}, {...fresh(),hour:24},{...fresh(),shells:['something']},[],null,4]){
 assert.equal(parseLog(JSON.stringify(bad)),null);rejected++
}
console.log('Saved during travel and resumed',Array.from(seen),rejected,'bad saves rejected.')
