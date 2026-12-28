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
    window.WindwardApp={save(type,b64){window[type]=b64}}
  })
  const tap=id=>p.tap('#'+id)
  await p.goto(pathToFileURL(resolve('dist/index.html')).href)
  await p.waitForSelector('#gameIntro:not([hidden])')
  await tap('gameIntro')
  assert.match(await p.innerText('#introPanel'),/1\.0\.1 更新说明/)
  assert.match(await p.innerText('#introPanel'),/相比 1\.0\.0/)
  assert.match(await p.innerText('#introPanel'),/系统的返回键/)
  assert.match(await p.innerText('#introPanel'),/覆盖安装/)
  await tap('introClose')
  await tap('start')
  await tap('skipStory')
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
