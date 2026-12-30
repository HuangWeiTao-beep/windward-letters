import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

// Test the WebView-facing contract in a browser, without access to signing keys.
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
  const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,offline:true,reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(10000)
  await p.addInitScript(()=>{
    window.feedback=[]
    window.WindwardApp={pulse(value){window.feedback.push(value)},save(type,b64){window[type]=b64}}
  })
  const tap=id=>p.tap('#'+id)
  await p.goto(pathToFileURL(resolve('dist/index.html')).href)
  await p.waitForSelector('#gameIntro:not([hidden])')
  await tap('gameIntro')
  assert.match(await p.innerText('#introPanel'),/1\.1\.1 更新说明/)
  assert.match(await p.innerText('#introPanel'),/圆点偏移/)
  assert.match(await p.innerText('#introPanel'),/调整按键/)
  await tap('introClose')
  await tap('start')
  await tap('skipStory')
  // Large system fonts and a short WebView must leave the More button usable.
  await p.setViewportSize({width:568,height:240})
  const inset=await p.addStyleTag({content:'#screen{--safe-top:19px;--safe-bottom:21px} #corner #more{font-size:26px!important;font-family:monospace}'})
  await p.waitForSelector('#hands [data-slot=high]:visible')
  const more=await p.locator('#more').boundingBox()
  const dots=await p.locator('#more svg').boundingBox()
  assert.equal(dots.x+dots.width/2,more.x+more.width/2)
  assert.equal(dots.y+dots.height/2,more.y+more.height/2)
  assert((await p.locator('#hands [data-slot=high]:visible').boundingBox()).y>=more.y+more.height)
  await tap('more')
  const menu=await p.locator('#quick').boundingBox()
  assert(menu.y>more.y+more.height && menu.y+menu.height<=240-21)
  assert(await p.isHidden('#hands'))
  await p.keyboard.press('Escape')
  assert(await p.isHidden('#quick'))
  await inset.evaluate(node=>node.remove())
  await p.setViewportSize({width:844,height:390})
  await tap('more')
  await tap('customize')
  await tap('tune-haptic');await tap('tune-haptic')
  assert.deepEqual(await p.evaluate(()=>window.feedback),['harvest'])
  await tap('finishTuning')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#exportSave')
  assert(await p.isHidden('#fullscreen'))
  await tap('exportSave')
  await p.waitForFunction(()=>window.json)
  const save=Buffer.from(await p.evaluate(()=>window.json),'base64')
  assert.deepEqual(JSON.parse(save).lit,[])
  await p.setInputFiles('#fileSave',{name:'save.json',mimeType:'application/json',buffer:save})
  await tap('cancelImport')
  await tap('album')
  await tap('snap')
  await p.waitForFunction(()=>window.png)
  assert.equal(Buffer.from(await p.evaluate(()=>window.png),'base64').subarray(1,4).toString(),'PNG')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#pause')
  assert.deepEqual(errors,[])
  console.log('Android bridge: save export, import, PNG export, back navigation PASS')
} finally { await browser.close() }
