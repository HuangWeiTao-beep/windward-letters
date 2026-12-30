import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({headless:true,channel:'chrome'}),errors=[]
const live=process.argv[2]==='live',release=live||process.argv[2]==='release'
const target=live?'https://windward-letters.ond6468.chatgpt.site':pathToFileURL(path.resolve(release?'dist/index.html':'game.html')).href
try{
 for(const [width,height] of [[390,844],[844,390],[340,660]]){
   const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1.4,offline:!live})
   p.on('pageerror',e=>errors.push(e.message.slice(0,155)))
   p.setDefaultTimeout(7500)
   const shot=async n=>{await p.waitForTimeout(194);await p.screenshot({path:'checks/fm'+width+'-'+n+'.jpg',quality:85})}
   const tap=async id=>{await p.locator('#'+id).tap()}
   const act=async()=>{await tap('interact');await p.waitForTimeout(449)}
   const go=async k=>{await tap('lifeOpen');await tap('lf-go-'+k);await p.waitForTimeout(212)}
   const clock=async()=>p.evaluate(()=>JSON.parse(localStorage.getItem('wind-isles-letters.v1')).life)
   const layout=async()=>p.evaluate(()=>{
     const active=q=>Array.from(document.querySelectorAll(q)).filter(e=>e.getClientRects().length)
     const clipped=active('button').filter(e=>{let r=e.getBoundingClientRect();return r.x<-.5||r.right>innerWidth+.5}).map(e=>e.id)
     const inter=active('#hud button,#title button').map(e=>[e.id,e.getBoundingClientRect()]),overlaps=[]
     for(let [i,[id,a]] of inter.entries())for(let [k,b] of inter.slice(i+1)){
       if(Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>3&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>3)overlaps.push(id+'-'+k)
     }
     return {clipped,overlaps}
   })
   try{
     await p.goto(target,{timeout:26000})
     await p.waitForSelector('#startYard')
     await shot('00');assert.deepEqual(await layout(),{clipped:[],overlaps:[]});await tap('startYard')
     await p.waitForTimeout(550);await shot('01')
     assert.deepEqual(await layout(),{clipped:[],overlaps:[]})
     await tap('seedToggle');await tap('seed-1');await act();await act();await act()
     let log=await clock()
     assert.equal(log.plots[0].seed,1);assert(log.plots[0].wet)
     await tap('lifeOpen');await shot('02')
     await tap('lf-tab-friends');await shot('03')
     await tap('lf-tab-farm');await tap('lf-go-hen');await p.waitForTimeout(240);await act()
     await go('rest');await act();await tap('lf-sleep');await tap('homeField')
     await p.waitForTimeout(430);await act()
     assert.equal((await clock()).bag.crop1,2)
     await go('stove');await act();await shot('04')
     await tap('lf-tab-chef');await tap('lf-chef-bun');await shot('04b')
     assert.equal((await layout()).clipped.length,0)
     await tap('lf-quit');await tap('lf-tab-quick')
     await tap('lf-cook-bun');await shot('04c')
     assert.equal((await clock()).bag.bun,1)
     await tap('lf-tab-bag');await shot('05')
     await tap('lf-group-food');await tap('lf-item-bun');await tap('lf-eat-bun');await tap('lf-tab-friends');await tap('lf-call-0')
     await p.waitForTimeout(380);await act();await shot('06');await tap('lf-chat-0-0')
     await tap('close');await go('shop');await act();await shot('07')
     await tap('lf-tab-sell');await tap('lf-sell-crop1-1');await tap('close')
     await p.reload();await tap('start');await p.waitForTimeout(363)
     log=await clock()
     assert.equal(log.friends[0].xp,8);assert.equal(log.friends[0].chats,1);assert.equal(log.sold,1);assert(log.buff.left>0)
     console.log(width,'farm, sleep, egg, cook, eat, invite, share a story, sell, continue PASS')
   }catch(e){await shot('err');console.log(width,e.message.slice(0,427));errors.push(e.message.slice(0,110))}
   await p.close()
 }
 console.log('errors',errors);assert.deepEqual(errors,[])
}finally{await b.close()}
