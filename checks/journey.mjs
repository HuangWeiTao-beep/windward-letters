import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {islands,dist,bearing,wrap} from '../src/world.js'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'msedge',headless:true}),problems=[]
const p=await b.newPage({viewport:{width:1280,height:720}})
p.on('console',m=>{if(m.type()==='error')problems.push(m.text())})
p.on('pageerror',e=>problems.push(e.message))
p.setDefaultTimeout(8500)
const press=k=>p.keyboard.press(k)
let held=new Set()
async function control(...keys){
  keys=keys.filter(k=>k)
  for(let old of held)if(!keys.includes(old)){await p.keyboard.up(old);held.delete(old)}
  for(let k of keys)if(!held.has(k)){await p.keyboard.down(k);held.add(k)}
}
const shot=async n=>{await p.screenshot({path:'checks/play-'+n+'.jpg',quality:94})}
const now=()=>p.evaluate(()=>{let g=test.g;return {t:+g.s.play.toFixed(2),s:g.s.mode,p:g.p,l:g.s.lit,act:g.action?.key,id:g.action?.id,cam:g.cam,speed:g.speed,ready:g.launch,st:g.steer,dialog:test.state.modal,fish:g.fishing}})
const go=async (ids)=>{
 await p.goto(pathToFileURL(process.cwd()+'/game.html').href)
 await p.waitForFunction(()=>window.test)
 await press('Enter')
 await control('w');await p.waitForFunction(()=>test.g.p.z<60.1&&test.g.action?.key==='land');await control()
 await press('e');await control('w','Shift')
 await p.waitForFunction(()=>test.g.action?.key==='light')
 await control();await press('e')
 console.log('at port',await now())
 for(let [u,id] of ids.entries()){
    const i=islands[id]
    await press('m');await p.selectOption('#mapSelect',''+id);await p.click('#mark')
    await press('e')
    let elapsed=Date.now(),next=[false,false,false],avg=0,stuck=0,prev=null
    for(;Date.now()-elapsed<52000;){
       let o=await now(),q=o.p,dd=dist(i.gate,q),r=wrap(bearing(q,i.gate)-o.cam),dy=q.y-i.gate.y
       if(o.act==='light'&&o.id===id){await control();break}
       if(o.dialog){console.log(o);throw Error(o.dialog)}
       if(!next[0]&&o.s==='glide'&&dd>120){next[0]=true;await shot('fly'+id)}
       if(!next[1]&&dd<109){next[1]=true;await shot('approach'+id)}
       if(!next[2]&&dd<25){next[2]=true;await shot('close'+id)}
       let key=r-o.st*.19>.061?'d':r-o.st*.19<-.061?'a':''
       if(o.s==='glide'||o.ready>0){
          if(dd<9&&dy>9){await control();await press('Space')}
          else if(o.ready>0)await control(key)
          else if(dd>Math.max(20,dy*6.1))await control('w',key)
          else if(dd>dy*3.8)await control('',key)
          else if(dd>dy*1.93)await control('Shift',key)
          else await control('s','Shift',key)
       }else{
          let f=Math.cos(r),s=Math.sin(r)
          if(prev&&Math.abs(prev-dd)<.04)stuck++;else stuck=0
          let push=stuck>7&&stuck%63<32
          await control(f>.38?'w':f<-.38?'s':'',push?'d':s>.38?'d':s<-.38?'a':'',dd>6?'Shift':'')
          if(push&&o.s==='foot'&&stuck%13===8)await press('Space')
          prev=dd
       }
       await p.waitForTimeout(52)
    }
    await control()
    const a=await now()
    console.log('at',i.name,a)
    if(a.act!=='light')throw Error('did not reach '+i.name)
    await press('e');await shot('lit'+id)
 }
 await press('e')
 await p.waitForFunction(()=>test.g.action?.key==='deliver');await shot('whale')
 await press('e');await p.waitForSelector('#ok');await shot('ending');await p.click('#ok')
 await control('w','Space');await p.waitForTimeout(1450);await control()
 console.log('ride',await now());await shot('ride')
 await press('e');await p.waitForTimeout(380);assert.equal((await now()).s,'glide');await press('f')
 assert.equal((await now()).s,'ride')
 await press('r');assert.equal((await now()).s,'boat')
 await p.reload();await p.click('#start');assert(await p.evaluate(()=>test.g.s.sent===true))
 await press('f');await p.waitForTimeout(240);assert.equal((await now()).s,'ride')
 console.log('continued',await now())
 assert.deepEqual(problems,[]);console.log('END TO END PASS')
}
try{await go([3,2,1,4])}catch(e){console.log(await now());await shot('fail');throw e}finally{await b.close()}
