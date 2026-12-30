import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'chrome',headless:true})
const errors=[]
try{
 const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,offline:true,reducedMotion:'reduce'})
 p.setDefaultTimeout(6500)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,300))})
 const cdp=await p.context().newCDPSession(p)
 const tap=id=>p.tap('#'+id)
 const shot=async name=>{if(process.argv.includes('--shots'))await p.screenshot({path:'checks/'+name+'.jpg',quality:94})}
 const stored=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('wind-isles-letters.v1')))
 const wait=ms=>p.waitForTimeout(ms)
 await p.goto(pathToFileURL('dist/index.html').href)
 await tap('titleDive')
 await p.tap('[data-zone="1"]');assert(await p.isHidden('#descend'))
 await p.tap('[data-zone="0"]')
 await tap('plotReef');await tap('diveHere')
 for(let i=0;i<3;i++){
    if(i){
       await tap('more');await tap('quickDive')
       await tap('descend')
       await tap('lamp');await tap('lamp')
    }
    await tap('diveLog')
    const air=await p.innerText('#airNum')
    await wait(1100)
    assert.equal(await p.innerText('#airNum'),air)
    await tap('diveResume')
    for(let j=0;j<4;j++){
       await tap('searchReef')
       if(j===0||j===3)await shot('site-'+i+'-'+j)
       const rect=await p.locator('#stick').boundingBox()
       const step=(type,k)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:k==null?[]:[{x:rect.x+rect.width/2,y:rect.y+rect.height/2-k}]})
       await step('touchStart',0);await step('touchMove',42)
       try{await p.waitForFunction(()=>/拾取|开箱/.test(document.querySelector('#searchReef').innerText),null,{timeout:18000})}
       catch(e){await shot('failed');throw e}
       await step('touchEnd')
       if(j===3)await shot('chest'+i)
       await tap('searchReef')
       if(j<3){
          const bits=(await stored()).dive.pages[i]
          assert.equal(bits.toString(2).split('1').length-1,j+1)
       }
    }
    const order=[[1,0,2],[2,1,0],[0,2,1]][i]
    const seal=n=>p.tap('[data-seal="'+n+'"]')
    await seal(order[1]);assert.match(await p.innerText('#combination'),/不对/)
    for(const n of order)await seal(n)
    await shot('reward'+i)
    await tap('toBoat')
    assert.equal((await stored()).dive.cleared,i+1)
    console.log('Treasure',i+1,'PASS')
 }
 await p.reload();await tap('start')
 await wait(400);await shot('sail')
 assert.equal((await stored()).dive.cleared,3)
 await tap('mini');await tap('mapIn');assert.equal(await p.innerText('#mapReset'),'1.5×')
 await tap('mapReset');await p.selectOption('#mapSelect','reef2');await tap('reefMap')
 await p.tap('[data-zone="3"]')
 await p.tap('[data-buy="tank"]')
 assert.equal((await stored()).dive.tank,1)
 await tap('close');await tap('lifeOpen');await tap('lf-tab-bag');await tap('lf-group-sea');await tap('lf-item-sea2')
 assert.match(await p.innerText('.satchel aside'),/星海帆/)
 await tap('close')
 await tap('questOpen');await tap('deepTab');await tap('logReef0');await tap('descend')
 await tap('surface')
 assert.equal((await stored()).life.coins,200)
 assert.deepEqual(errors,[])
 console.log('Chart, relics, journal and gear PASS')
}finally{await browser.close()}
