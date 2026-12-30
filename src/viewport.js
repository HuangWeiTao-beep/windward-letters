// Layout, 3D projection and picking use the same landscape coordinate space.
const frame=document.getElementById('screen')
const coarse=matchMedia('(pointer: coarse)')
export const viewport={
  get width(){return frame.clientWidth},
  get height(){return frame.clientHeight},
  get phone(){return (coarse.matches||navigator.maxTouchPoints>0)&&Math.min(innerWidth,innerHeight)<=640},
  landscape:true,turned:false
}
export function orient(){
  viewport.turned=viewport.landscape&&viewport.phone&&innerHeight>innerWidth
  frame.classList.toggle('turned',viewport.turned)
  const button=document.getElementById('rotatePhone')
  button.hidden=!viewport.phone||innerWidth>=innerHeight
  button.textContent=viewport.turned?'竖屏':'横屏'
  button.setAttribute('aria-label','切换到'+button.textContent)
}
export function point(e){
  return viewport.turned?{x:e.clientY,y:innerWidth-e.clientX}:{x:e.clientX,y:e.clientY}
}
export function localPoint(e,node){
  const b=node.getBoundingClientRect()
  if(viewport.turned)return {x:(e.clientY-b.top)/b.height,y:(b.right-e.clientX)/b.width}
  return {x:(e.clientX-b.left)/b.width,y:(e.clientY-b.top)/b.height}
}
export async function immerse(){
  if(window.WindwardApp||!viewport.phone||!viewport.landscape)return
  try{
    if(document.fullscreenEnabled&&!document.fullscreenElement)await document.documentElement.requestFullscreen({navigationUI:'hide'})
    await screen.orientation?.lock?.('landscape')
  }catch{
    // Fullscreen and rotation can each be restricted by the browser or its host.
    orient()
  }
}
orient()

// A rotated overflow area still scrolls in the device's axes on some browsers.
for(const page of document.querySelectorAll('#body,.introCard,#quick'))bindSwipe(page)
function bindSwipe(page){
let swipe=null
page.addEventListener('pointerdown',e=>{
  if(viewport.turned&&!e.target.matches('input[type=range],#chart')&&e.isPrimary&&e.pointerType==='touch'&&page.scrollHeight>page.clientHeight){
    swipe={id:e.pointerId,y:point(e).y,top:page.scrollTop}
  }
})
page.addEventListener('pointermove',e=>{
  if(!viewport.turned||swipe?.id!==e.pointerId)return
  const delta=swipe.y-point(e).y
  if(Math.abs(delta)>6||swipe.moved){
    if(!swipe.moved){page.setPointerCapture(e.pointerId);swipe.moved=true}
    page.scrollTop=swipe.top+delta
  }
})
for(const name of ['pointerup','pointercancel'])page.addEventListener(name,e=>{
  if(e.pointerId===swipe?.id)swipe=null
})
}
