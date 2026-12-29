import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import assert from 'node:assert/strict'
const mode=process.argv[2],live=mode==='live',target=live?'https://windward-letters.ond6468.chatgpt.site':pathToFileURL(path.resolve(mode==='release'?'dist/index.html':'game.html')).href
const browser=await chromium.launch({channel:'msedge',headless:true})
const errors=[]
try{
for(const [width,height] of [[1200,720],[390,844],[844,390]]){
 const mobile=width<1000
 const p=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,offline:!live})
 p.setDefaultTimeout(7800)
 p.on('pageerror',e=>{console.log(e.message.slice(0,150));errors.push(e.message)})
 const click=async id=>{
   if(mobile&&['pov','lifeGo'].includes(id))await p.tap('#more')
   if(mobile&&id==='toHouse')await p.tap('#seedToggle')
   await p.locator('#'+id)[mobile?'tap':'click']()
 },key=k=>p.keyboard.press(k),wait=n=>p.waitForTimeout(n)
 const enabled=()=>p.locator('#pov').getAttribute('aria-pressed')
 const shot=async n=>{await wait(280);await p.screenshot({path:'checks/eye'+width+'-'+n+'.jpg',quality:91})}
 try{
  await p.goto(target,{timeout:35000});await click('start')
  if(await p.locator('#skipStory').isVisible())await click('skipStory')
  assert.equal(await enabled(),'false')
  if(mobile)await click('pov');else await key('v')
  await p.waitForSelector('#sight')
  assert.equal(await enabled(),'true')
  await shot('sea')
  await click('lifeGo');await wait(380);await shot('yard')
  if(!mobile){
     await p.mouse.move(305,320);await p.mouse.down();await p.mouse.move(461,322,{steps:5});await p.mouse.up()
     await p.waitForFunction(()=>!document.getElementById('heading').innerText.includes('000°'))
     await key('g')
  }
  await click('interact');await wait(370)
  await click('interact');await wait(360)
  await click('interact');await wait(500)
  await click('toHouse');await p.waitForSelector('#homeLamp');await shot('indoor')
  assert.equal(await p.locator('#homeView').count(),0)
  await key('v');assert.equal(await enabled(),'true')
  await click('lf-sleep')
  await key('v');assert.equal(await enabled(),'true')
  await p.waitForSelector('#homeField');await shot('wake')
  await p.reload();await click('start')
  await p.waitForSelector('#homeLeave')
  assert.equal(await enabled(),'true')
  await click('homeLeave');await p.waitForSelector('#sight');await shot('outside')
  await click('lifeGo');await wait(290)
  await click('interact');await wait(340)
  const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('wind-isles-letters.v1')))
  assert.equal(s.life.day,2);assert.equal(s.life.bag.crop0,1)
  await click('pov');await p.waitForSelector('#sight',{state:'hidden'});assert.equal(await enabled(),'false')
  await p.reload();await click('start')
  assert.equal(await enabled(),'false')
  await click('lifeGo');await click('toHouse');await p.waitForSelector('#homeLeave')
  await key('v');assert.equal(await enabled(),'false')
  await shot('from-third')
  await p.reload();await click('start');await p.waitForSelector('#homeLamp')
  await key('v');await click('homeLeave');if(mobile)await p.tap('#more');await p.waitForSelector('#pov')
  assert.equal(await enabled(),'false')
  assert.equal(await p.locator('#sight').isVisible(),false)
  if(mode)assert(await p.evaluate(()=>!window.test))
  assert.deepEqual(errors,[])
  console.log(width,'first person, garden, room, overnight, camera preference survives reload, return to third person PASS')
 }catch(e){await shot('err');throw e}
 await p.close()
}
}finally{await browser.close()}
