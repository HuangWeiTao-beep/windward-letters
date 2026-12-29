import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import path from 'node:path'
const browser=await chromium.launch({headless:true,channel:'chrome'})
const errors=[]
try{
 for(const width of [390,844]){
  const p=await browser.newPage({viewport:{width,height:width===390?844:390},isMobile:true,hasTouch:true,offline:true,reducedMotion:'reduce'})
  p.setDefaultTimeout(5000)
  p.on('pageerror',e=>errors.push(e.message))
  const touch=await p.context().newCDPSession(p)
  const wait=n=>p.waitForTimeout(n),tap=id=>p.tap('#'+id)
  const swipe=async(id,dx,dy)=>{
    const b=await p.locator('#'+id).boundingBox(),turned=await p.locator('.turned').count()
    const step=async(type,k)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:k==null?[]:[{x:b.x+b.width/2+k*(turned?-dy:dx),y:b.y+b.height/2+k*(turned?dx:dy)}]})
    await step('touchStart',0)
    for(let j=1;j<=6;j++){await step('touchMove',j/6);await wait(30)}
    await wait(280);await step('touchEnd');await wait(250)
  }
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'game.html')).href)
  await p.waitForSelector('#start')
  if(width===390){
    await tap('rotatePhone');assert.equal(await p.locator('.turned').count(),0)
    await tap('rotatePhone')
  }
  await tap('start')
  await p.waitForSelector('#opening')
  await tap('nextBeat');await tap('nextBeat');await tap('nextBeat')
  await wait(400)
  assert(await p.evaluate(()=>world.clientWidth>world.clientHeight))
  await swipe('stick',0,-32)
  assert.notEqual(await p.innerText('#velocity'),'0 m/s')
  await tap('questOpen');await tap('storyTab')
  await swipe('body',0,-110)
  const scroll=await p.locator('#body').evaluate(e=>e.scrollTop)
  console.log(width,'scroll',scroll)
  assert(scroll>0)
  await tap('replay');await tap('skipStory');await tap('trace0')
  await tap('mini');await p.selectOption('#mapSelect','1')
  await tap('chart')
  assert.equal(await p.inputValue('#mapSelect'),'0')
  await tap('close')
  for(const w of [width===390?844:390,width]){
    await p.setViewportSize({width:w,height:w===390?844:390})
    await wait(350)
    assert(await p.evaluate(()=>world.clientWidth>world.clientHeight))
    assert.equal(await p.locator('.turned').count(),w===390?1:0)
  }
  await tap('more');await tap('lifeGo');await wait(200);await tap('seedToggle');await tap('toHouse');await wait(350)
  const turned=await p.locator('.turned').count()
  await p.touchscreen.tap(turned?174:548,turned?548:216)
  await p.waitForSelector('#homeField');await tap('homeField')
  const key='wind-isles-letters.v1'
  await p.addInitScript(k=>{
     if(sessionStorage.getItem('seeded'))return
     sessionStorage.setItem('seeded','yes')
     const s=JSON.parse(localStorage.getItem(k))
     Object.assign(s,{lit:[0,3,1,4,2],seen:[0,1,2,3,4],sent:true})
     delete s.returned
     s.life.visit=0
     localStorage.setItem(k,JSON.stringify(s))
  },key)
  await p.reload();await tap('start');await tap('questOpen')
  assert.equal(await p.locator('.trace.found').count(),5)
  await tap('findAli');await wait(400)
  await tap('interact');await tap('lf-returnLetter')
  assert.match(await p.innerText('#body'),/小红伞/)
  await p.reload();await tap('start')
  assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).returned,key),true)
  await tap('lifeOpen');await tap('lf-go-post');await wait(360)
  await p.screenshot({path:'checks/umbrella-'+width+'.jpg'})
  await tap('interact');await p.waitForSelector('#panelTitle')
  assert.equal(await p.innerText('#panelTitle'),'小院信箱')
  await p.close()
  console.log(width,'landscape, touch, prologue, replay, house, old save, epilogue, mailbox PASS')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
