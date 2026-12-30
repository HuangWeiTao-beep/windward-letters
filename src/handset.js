import {viewport} from './viewport.js'
import {icon} from './icons.js'
import {art} from './lifeArt.js'
import {weather,crops} from './homestead.js'
import {taskKey} from './life.js'
import {clamp} from './world.js'

const by=id=>document.getElementById(id)
const defaults={size:100,alpha:100,left:32,right:26,rise:28,quiet:true,dynamic:true,haptic:true}
const sliders={size:['按钮大小',90,120,'%'],alpha:['不透明度',50,100,'%'],left:['摇杆左距',8,84,''],right:['按键右距',8,84,''],rise:['离底高度',8,64,'']}
const toggles={quiet:'静止 5 秒后淡出',dynamic:'动态镜头',haptic:'触觉反馈'}
const short={land:'下船',board:'上船',rescue:'回船',talk:'交谈',light:'点灯',lift:'起飞',mail:'读信',deliver:'送信',pick:'采集',drop:'滑翔',cat:'互动'}
const stations={post:'信箱',hen:'鸡舍',rest:'进屋',stove:'做饭',shop:'买卖',bell:'茶桌',hammock:'小憩'}
const plots={till:'翻土',sow:'播种',water:'浇水',harvest:'采收',watch:'生长'}
function caption(a,l){
  if(a.key==='plot'){
    const kind=taskKey(l.plots[a.id])
    return kind==='watch'?parseInt(a.label)+'秒':plots[kind]
  }
  if(a.key==='station')return stations[a.station]||'查看'
  return short[a.key]||a.label.slice(0,2)
}
export function handset(settings,persist,openLayout){
  const hud=by('hud'),quick=by('quick'),hands=by('hands'),more=by('more'),seed=by('seedToggle')
  const prefs=settings.handset={...defaults,...settings.handset}
  let active=false,lastSeed='',lastMotion=0
  // Reuse the game controls and their event handlers when the screen changes.
  const positions=[]
  for(const [target,ids] of [[quick,['lifeGo','pov','photo','journal','touchR','touchRide']],[hands,['interact','touchRun','touchFish','touchJump']],[by('corner'),['lifeOpen','pause']]]){
    for(const id of ids){
      const node=by(id),marker=document.createComment(id)
      node.before(marker);positions.push({node,marker,target})
    }
  }
  function wake(){
    lastMotion=performance.now()
    hud.classList.remove('quiet')
  }
  function close(){
    const wasOpen=!quick.hidden||hud.classList.contains('choosing')
    quick.hidden=true;hud.classList.remove('choosing')
    more.setAttribute('aria-expanded','false');seed.setAttribute('aria-expanded','false')
    return wasOpen
  }
  function apply(){
    for(const [key,[,min,max]] of Object.entries(sliders)){
      prefs[key]=clamp(Number(prefs[key])||defaults[key],min,max)
      const ratio=key==='size'||key==='alpha'
      hud.style.setProperty('--pad-'+key,ratio?prefs[key]/100:prefs[key]+'px')
    }
    wake()
  }
  function resize(){
    const next=!!settings.touch&&viewport.width>=480&&viewport.width>viewport.height
    if(next===active)return
    close();active=next;lastSeed=''
    document.body.classList.toggle('wideTouch',active)
    for(const {node,marker,target} of positions){
      if(active)target.append(node)
      else marker.after(node)
    }
    if(!active){
      for(const id of ['interact','touchJump','touchRun','touchFish']){
        by(id).removeAttribute('data-slot')
      }
      by('lifeOpen').hidden=by('lifeGo').hidden=by('touchRun').hidden=false
      by('interact').removeAttribute('aria-label')
      by('interact').removeAttribute('title')
      by('interact').classList.remove('easy')
      by('actionIcon').dataset.type=''
    }
    wake()
  }
  more.onclick=()=>{
    const isClosed=quick.hidden
    close();quick.hidden=!isClosed;more.setAttribute('aria-expanded',String(isClosed))
    if(isClosed)quick.scrollTop=0
  }
  quick.addEventListener('click',e=>{if(e.target.closest('button'))close()})
  by('customize').onclick=openLayout
  seed.onclick=()=>{
    const open=!hud.classList.contains('choosing')
    close();hud.classList.toggle('choosing',open);seed.setAttribute('aria-expanded',String(open))
  }
  by('seedBar').addEventListener('click',close)
  document.addEventListener('pointerdown',e=>{
    if(!active)return
    const waking=hud.classList.contains('quiet')
    wake()
    if(e.target===by('world')&&(waking||!quick.hidden||hud.classList.contains('choosing'))){
      close();e.stopPropagation();return
    }
    if(!e.target.closest('#more,#quick,#seedToggle,#seedBar'))close()
  },true)
  window.addEventListener('keydown',wake)
  function slot(id,pos,label){
    const b=by(id)
    if(b.dataset.slot!==pos)b.dataset.slot=pos
    if(label&&b.dataset.caption!==label)b.dataset.caption=label
  }
  function update(g,moving){
    if(!active)return
    const {mode,life:l}=g.s,a=g.action,yard=document.body.classList.contains('inYard')
    const boat=mode==='boat',fast=boat&&a?.key!=='land'
    hands.hidden=!!g.fishing
    by('more').hidden=!!g.fishing
    by('lifeOpen').hidden=!!(g.fishing||g.route)
    by('lifeGo').hidden=!!g.route
    by('customize').hidden=!!g.fishing
    if(g.fishing||(!yard||mode!=='foot')&&hud.classList.contains('choosing'))close()
    const useAction=a&&!fast
    if(a){
      slot('interact',fast?'high':'main',caption(a,l))
      if(by('interact').title!==a.label){
        by('interact').setAttribute('aria-label',a.label)
        by('interact').title=a.label
      }
    }
    slot('touchRun',fast?'main':boat?'high':'side',mode==='ride'?'下降':'加速')
    slot('touchFish','side')
    slot('touchJump',useAction?'high':'main',mode==='ride'?'上升':mode==='glide'?'收翼':mode==='air'?'滑翔':'跳跃')
    by('touchRun').hidden=yard&&mode==='foot'
    const label=boat?'调头':'回船'
    if(by('touchR').dataset.label!==label)by('touchR').dataset.label=label
    const viewText=g.first?'第三人称':'第一人称'
    if(by('pov').dataset.label!==viewText)by('pov').dataset.label=viewText
    seed.hidden=!yard||mode!=='foot'
    const key=[yard,l.day,l.pick,l.seeds[l.pick]].join('/')
    if(key!==lastSeed){
      lastSeed=key
      by('localInfo').innerHTML='<b>晴帆港 · 小院</b><small>'+icon('sun')+'第 '+l.day+' 天 · '+weather(l.day)+'</small>'
      const c=crops[l.pick]
      seed.innerHTML=art(c.key)+'<b>'+l.seeds[l.pick]+'</b>'+icon('up')
      seed.setAttribute('aria-label',c.name+'剩余 '+l.seeds[l.pick]+'，切换种子')
    }
    hud.classList.toggle('sailing',boat&&(Math.abs(g.speed)>.8||g.energy<.96))
    if(moving||g.fishing||g.route||g.living.path||!quick.hidden||hud.classList.contains('choosing'))wake()
    hud.classList.toggle('quiet',!!prefs.quiet&&performance.now()-lastMotion>5000)
  }
  function pulse(kind){
    if(!settings.touch||!prefs.haptic)return
    try{
      if(window.WindwardApp?.pulse)window.WindwardApp.pulse(kind)
      else navigator.vibrate?.(kind==='beacon'?32:kind==='harvest'?18:10)
    }catch{}
  }
  function customize(){
    const body=by('body')
    body.innerHTML='<div class="tune">'+Object.entries(sliders).map(([key,[title,min,max]])=>
      '<label>'+title+'<input id="tune-'+key+'" type="range" min="'+min+'" max="'+max+'"><output></output></label>').join('')+
      Object.entries(toggles).map(([key,label])=>'<button class="flat" id="tune-'+key+'">'+label+'<b></b></button>').join('')+
      '<div class="pair"><button class="flat" id="defaults">恢复默认</button><button class="primary" id="finishTuning">完成</button></div></div>'
    function sync(){
      apply()
      for(const [key,[,,,unit]] of Object.entries(sliders)){
        const input=by('tune-'+key)
        input.value=prefs[key];input.nextElementSibling.textContent=prefs[key]+unit
      }
      for(const key of Object.keys(toggles)){
        const button=by('tune-'+key)
        button.setAttribute('aria-pressed',String(prefs[key]))
        button.lastElementChild.textContent=prefs[key]?'开':'关'
      }
    }
    for(const key of Object.keys(sliders)){
      const input=by('tune-'+key)
      input.oninput=()=>{prefs[key]=+input.value;sync()}
      input.onchange=persist
    }
    for(const key of Object.keys(toggles))by('tune-'+key).onclick=()=>{
      prefs[key]=!prefs[key];sync();persist()
      if(key==='haptic')pulse('harvest')
    }
    by('defaults').onclick=()=>{Object.assign(prefs,defaults);sync();persist()}
    by('finishTuning').onclick=()=>by('close').click()
    sync()
  }
  apply()
  return {resize,update,close,pulse,customize,get active(){return active}}
}
