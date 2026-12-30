import {reefs} from './diving.js'
import {divePanel,diveTrip} from './diveUI.js'
import {handset} from './handset.js'
import {viewport,orient,immerse,point,localPoint} from './viewport.js'
import * as T from 'three'
import {opening,landfalls,logbook,reply} from './story.js'
import {drawIcons,icon} from './icons.js'
import {Journey,HERE,saved,parseLog,fresh,optsKey,formatTime} from './journey.js'
import {setupView} from './view.js'
import {fishCount,beds,yard,stations,guest,crops} from './homestead.js'
import {bedroom} from './cottage.js'
import {makeUi} from './lifeUi.js'
import {Soundscape} from './audio.js'
import {clamp,dist,bearing,wrap,TAU,islands,race,ground} from './world.js'
const $=selector=>document.querySelector(selector),el=id=>document.getElementById(id)
drawIcons()
let settings={first:false,sound:true,quality:'auto',cycle:true,touch:matchMedia('(pointer: coarse)').matches,tips:true}
try{Object.assign(settings,JSON.parse(localStorage.getItem(optsKey)||'{}'))}catch{}
const snd=new Soundscape(settings.sound),canvas=el('world')
let diving,homeRoom,view,g,phase='title',modal='',photo=null,stamp=0,time=0,frame=0,dt=0,paused=false
let game=()=>phase==='game',free=()=>game()&&!modal&&!photo
let lastSave=saved(),noteTo=0,cardTo=0,touchX=0,touchZ=0,touchBoost=false,touchJump=false
let keys=new Set(),toastTimer,touchOrigin=null,drag=null
const show=(id,ok=true)=>{el(id).hidden=!ok}
const set=(id,v)=>{let e=el(id);if(e.textContent!==v)e.textContent=v}
const fill=(id,v)=>{let e=el(id);if(e.innerHTML!==v)e.innerHTML=v}
const click=(id,fn)=>el(id).addEventListener('click',fn)
if(Number.isFinite(settings.volume))snd.volume(settings.volume)
const phone=handset(settings,option,()=>openGame('controls'))
const story=opening()
const overlay=el('overlay')
const closeMs=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--modal-close-dur'))||150
let closing
function panelVisible(on){
   clearTimeout(closing)
   overlay.inert=!on
   if(on){
      overlay.classList.remove('is-closing')
      if(overlay.hidden){show('overlay');void overlay.offsetHeight}
      overlay.classList.add('is-open')
   }else{
      overlay.classList.remove('is-open');overlay.classList.add('is-closing')
      const finish=()=>{overlay.classList.remove('is-closing');show('overlay',false)}
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish()
      else closing=setTimeout(finish,closeMs)
   }
}
function titleScreen(){
   show('title')
   settings.titleHour=lastSave?.hour??10.45
   show('gameIntro',!!window.WindwardApp)
   const block=$('.logo')
   block.classList.remove('is-shown');void block.offsetHeight;block.classList.add('is-shown')
   show('titleFull',!window.WindwardApp&&!!document.fullscreenEnabled)
   show('lastTrip',!!lastSave)
   if(lastSave){
      $('#start b').textContent='继续航行'
      const where=lastSave.life.indoors?'海风小屋':nearIsland(lastSave.p).name
      $('#lastTrip span:last-child').textContent=where+' · 第 '+lastSave.life.day+' 天 · '+(lastSave.sent?'信已送达':'灯塔 '+lastSave.lit.length+' / 5')
   }
}
function playOpening(replay=false){
   clearInput();modal='opening';show('hud',false)
   story.start(()=>{
      modal='';view.cut();stamp=0;clearInput();show('hud')
      canvas.focus({preventScroll:true})
      if(replay)openPanel('journal')
      else if(g.canSave)g.message(settings.touch?'向上推摇杆，驶向晴帆港的沙滩。':'按住 W 驶向晴帆港，靠近沙滩后按 E 下船。',4)
   },replay)
}
function hideToast(){clearTimeout(toastTimer);show('toast',false);show('lifeReply',false)}
function toast(s){
   hideToast()
   const id=modal&&el('panel').classList.contains('lifePanel')?'lifeReply':'toast'
   set(id,s);show(id);toastTimer=setTimeout(hideToast,3300)
}
function option(){
  try{localStorage.setItem(optsKey,JSON.stringify(settings))}catch{}
  document.body.classList.toggle('touch',settings.touch)
  show('touchPad',settings.touch)
  phone.resize()
  fill('titleAudio',icon(settings.sound?'sound':'mute'))
  el('titleAudio').ariaLabel=settings.sound?'关闭声音':'打开声音'
}
function applyView(){
  g.first=settings.first===true
  if(!g.first)g.pitch=clamp(g.pitch,-.21,1.12)
  const button=el('pov')
  button.setAttribute('aria-pressed',String(g.first))
  button.title=(g.first?'切换第三人称':'切换第一人称')+' (V)'
  view.cut()
}
function switchView(){
  if(!free())return
  settings.first=!g.first
  if(settings.first){
    if(g.action?.key==='talk'){
       g.cam=bearing(g.p,g.living.people[g.action.id]);g.pitch=.055
    }else if(g.action?.station==='rest'){
       g.cam=bearing(g.p,stations.rest);g.pitch=.115
    }
  }
  applyView();option()
  g.message(g.first?'第一人称 · 拖动画面环顾四周':'第三人称 · 跟随角色',1.65)
  canvas.focus({preventScroll:true})
  g.emit('sound','ui');g.save()
}
click('pov',switchView)
function audioToggle(){
  settings.sound=!settings.sound;snd.on=settings.sound
  if(settings.sound)snd.start();else snd.stop()
  option()
}
click('titleAudio',audioToggle)
const lifeUI=makeUi(()=>g,leavePanel,v=>openGame('life'),toast)
lifeUI.bind()
click('startYard',()=>{immerse();start(true,true);g.living.to()})
function resizeGame(){
   orient();phone.resize();clearInput();bedTap=null;view?.resize();view?.cut()
}
click('rotatePhone',()=>{
   viewport.landscape=!viewport.landscape
   if(viewport.landscape)immerse()
   else {try{screen.orientation?.unlock?.()}catch{}}
   resizeGame()
})
function atReef(){
  return g.pin?.kind==='reef'&&g.s.mode==='boat'&&dist(g.p,g.pin)<15&&!g.route&&!g.fishing
}
function planDive(index,immediate=false){
  if(g.route||g.fishing){toast('请先结束比赛或海钓。');return}
  backPanel=''
  const title=!game(),s=title&&lastSave?lastSave:g.s
  const enter=()=>{
    if(title){immerse();start(true,true)}
    leavePanel()
    g.living.path=null
  }
  openPanel('expedition')
  divePanel(s,index??(atReef()?g.pin.id:undefined),i=>{
    enter()
    const site=reefs[i]
    if(g.s.mode!=='boat'||dist(g.p,site)>=15)Object.assign(g.p,{x:site.x,y:0,z:site.z,yaw:0})
    g.s.mode='boat';g.pin=null;g.resetMotion();g.save()
    clearInput();modal='dive';show('hud',false);hideToast()
    snd.play('splash')
    diving=diveTrip(g,i,view,settings,snd,clearInput,message=>{
      diving=null;modal='';stamp=0;view.cut();show('hud');canvas.focus({preventScroll:true})
      g.message(message,3);snd.play('splash')
    })
  },i=>{
    enter()
    if(g.s.mode!=='boat')g.recall()
    g.mark({...reefs[i],y:2,kind:'reef',id:i})
    g.message('靠近标记后，打开深海探索下潜。')
  },()=>{
    if(title){lastSave=s;try{localStorage.setItem(HERE,JSON.stringify(s))}catch{toast('本次升级未能保存。')}titleScreen()}
    else g.save()
    snd.play('find')
  })
  if(immediate)el('descend')?.click()
}
for(const id of ['titleDive','diveOpen','quickDive'])click(id,()=>planDive())
function enterHouse(){
  clearInput();hideToast();modal='bedroom';show('hud',false);show('overlay',false)
  homeRoom??=bedroom(()=>g,view.renderer,()=>{
    modal='';clearInput();view.cut();show('hud');stamp=0;canvas.focus({preventScroll:true})
  })
  homeRoom.show()
}
function event(kind,v){
   switch(kind){
     case 'message':{
       let s=v.text
       if(settings.touch){
          s=s.replace('空格跳跃，腾空后再按一次展开滑翔翼。','点上箭头跳跃，再点一次展开滑翔翼。').replace('按 Q','点鱼形按钮').replace('按 R',phone.active?'在更多里回船':'点回转箭头').replace('按 F',phone.active?'在更多里召鲸':'点云鲸按钮').replace('按 J','打开手记').replace('再按 E','再点互动按钮').replace('按 E','点互动按钮').replace('按 M','打开海图').replace('A / D 转向，空格收翼。','摇杆转向，上箭头收翼。').replace('空格升高，Shift 降低，E 跳下。','上箭头升高，双箭头降低。')
       }
       noteTo=time+v.seconds;set('note',s);show('note');break
     }
     case 'clearCard':noteTo=cardTo=0;show('arrival',false);show('note',false);break
     case 'discovery':if(cardTo<=time)card('初次抵达',v.name,landfalls[v.id]);break
     case 'card':card(v.tag,v.title,v.body);break
     case 'sound':if(v==='beacon')phone.pulse(v);snd.play(v);break
     case 'fishStart':show('fishing');clearInput();break
     case 'fishStop':show('fishing',false);break
     case 'burst':view.fx.burst(v);break
     case 'spark':view.fx.burst(v,9);break
     case 'haptic':phone.pulse(v);break
     case 'farmFx':view.vfx.trigger({...v,type:'garden',from:g.p});break
     case 'festival':g.message('风灯夜 · 朋友们都来了。',2.55);break
     case 'fx':view.vfx.trigger(v);break
     case 'cut':view.cut();break
     case 'letter':openPanel('letter',v);break
     case 'cat':openPanel('cat');break
     case 'talk':openPanel('talk',v);break
     case 'life':if(v==='rest')enterHouse();else openPanel('life',v);break
     case 'ending':openPanel('ending');break
   }
}
function card(a,b,c){
  $('#arrival small').textContent=a;$('#arrival h2').textContent=b;$('#arrival p').textContent=c;show('arrival')
  cardTo=time+(c?4.3:2.46)
}
function start(useSaved=true,goYard=false){
  phase='game';g=new Journey(view.sites.obs,useSaved&&lastSave?lastSave:fresh(),event)
  applyView();view.vfx.clear();view.cut();clearInput();show('title',false);show('hud');show('fishing',false)
  show('overlay',false);modal='';cardTo=noteTo=0;el('world').focus({preventScroll:true})
  snd.start()
  if(g.s.life.indoors&&!goYard&&g.living.near('rest')){enterHouse();return}
  g.s.life.indoors=false;g.save()
  if(!goYard){
     if(!useSaved||!lastSave)playOpening()
     else if(g.canSave)g.message('第 '+g.s.life.day+' 天 · '+nearIsland(g.s.p).name,2)
  }
}
function clearInput(){
  phone.close();diving?.clear();keys.clear();touchBoost=touchJump=false;touchOrigin=null;touchX=touchZ=0;drag=null
  $('#stick span').style.transform=''
  if(g?.fishing)g.fishing.held=false
}
function input(){
  const down=(...a)=>a.some(k=>keys.has(k))?1:0
  return {x:clamp(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+touchX,-1,1),
  z:clamp(down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+touchZ,-1,1),
  jump:!!down('Space')||touchJump,shift:!!down('ShiftLeft','ShiftRight')||touchBoost||(phone.active&&g.living.local()&&Math.hypot(touchX,touchZ)>.96),
  turn:down('KeyX')-down('KeyZ')}
}
function marker(target){
  if(!target||g.living.local()&&!g.pin||g.fishing||g.action?.key==='deliver'||target.kind==='beacon'&&g.action?.id===target.id&&['light','lift'].includes(g.action.key)){
    show('track',false);return
  }
  const elT=el('track'),w=viewport.width,h=viewport.height,d=dist(g.p,target),x=target.x,z=target.z,y=target.y??4
  if(d<5){show('track',false);return}
  let v=view.project(x,y,z),u=(v.x+1)*w*.5,j=(1-v.y)*h*.5,ang=wrap(bearing(g.p,target)-g.cam)
  const margin=w<600?67:95,edge=v.z>1||u<margin||u>w-margin
  if(edge){u=ang>=0?w-margin:margin;j=h*.51}
  if(!edge&&time<cardTo&&Math.abs(u-w*.5)<240){show('track',false);return}
  // Leave room for the top controls and the temporary navigation hint.
  let top=time<noteTo ? .313 : .244
  if(h<=560&&w<=740&&!edge)top=time<noteTo ? .36 : .43
  else if(w<=660&&time<noteTo)top=.35
  j=clamp(j,h*top,h*(Math.abs(u-w*.5)<w*.13?Math.max(top,.363):.744))
  elT.classList.toggle('edge',edge);elT.style.setProperty('--rot',(ang>=0?90:-90)+'deg')
  elT.style.left=u+'px';elT.style.top=j+'px'
  const msg=(w<600&&edge?'':target.name+' · ')+Math.round(d)+' m'
  if(elT.lastElementChild.textContent!==msg)elT.lastElementChild.textContent=msg
  show('track')
}
const modes={boat:['航行','boat'],foot:['步行','walk'],air:['腾空','wings'],glide:['滑翔','wings'],swim:['游泳','swim'],ride:['乘鲸','whale']}
let oldMode='',oldSun='',prevTips=''
function setActionLabel(label){
 const text=$('#interact strong')
 if(text.textContent!==label)text.textContent=label
}
function tips(){
 const s=g.s,act=g.action,water=s.mode==='boat'
 const important=act&&!['swim','board','drop'].includes(act.key)&&!g.fishing
 show('interact',!!act&&!g.fishing&&(important||settings.touch||act.key==='board'))
 if(act)setActionLabel(act.label)
 show('diveHere',atReef())
 show('diveOpen',!phone.active&&!g.fishing&&!g.route)
 show('quickDive',!g.route&&!g.fishing)
 if(settings.touch){
   phone.update(g,touchOrigin||drag||touchBoost||touchJump||keys.size)
   if(act){
      const type=({swim:'swim',land:'walk',board:'boat',rescue:'boat',talk:'chat',mail:'mail',light:'lighthouse',lift:'wings',deliver:'mail',drop:'wings',plot:'sprout',pick:'bag',station:'house'})[act.key]||'star'
      if(el('actionIcon').dataset.type!==type){
        el('actionIcon').dataset.type=type
        fill('actionIcon',icon(type))
        el('interact').classList.toggle('easy',act.key==='swim')
      }
   }
   show('touchFish',water&&!g.route&&!g.fishing);show('touchJump',!water&&s.mode!=='swim')
   show('touchRide',s.sent&&s.mode!=='ride');show('tips',false)
   el('touchPad').hidden=!!g.fishing
 }else{
   show('tips',settings.tips&&!g.fishing)
   let t=water?[['WASD','驾驶'],['Shift','冲刺'],['E',act?.key==='land'?'靠岸':'下水'],['Q','钓鱼'],['R','调头']]:
    s.mode==='ride'?[['WASD','飞行'],['空格','升高'],['Shift','下降'],['E','跳下']]:
    s.mode==='glide'?[['A D','转向'],['空格','收翼'],['Shift','俯冲'],['R','回船']]:
    [['WASD','移动'],['Shift','跑'],['空格','跳跃 / 滑翔'],['R','回船']]
   if(g.living.local())t=[['1–5','选种'],['E','互动'],['B','行囊']]
   if(s.sent&&s.mode!=='ride'&&!g.living.local())t.push(['F','召鲸'])
   const body=t.map(([k,a])=>'<span><kbd>'+k+'</kbd> '+a+'</span>').join('')
   if(prevTips!==body){fill('tips',body);prevTips=body}
 }
}
function hud(){
  const {p,s,action,route,fishing}=g,target=g.target()
  marker(target)
  lifeUI.hud(settings.touch)
  show('sight',g.first&&!fishing)
  if(noteTo<time)show('note',false)
  if(cardTo<time)show('arrival',false)
  if(fishing){
    $('#fishingLine i').style.left=(100*fishing.bar)+'%'
    $('#fishingLine b').style.left=(100*fishing.target)+'%'
    $('#fishingLine b').classList.toggle('caught',fishing.hit)
    $('#fishingScore span').style.width=(100*fishing.score)+'%'
    set('fishLeft',Math.ceil(19-fishing.time)+' 秒')
  }
  show('raceBar',!!route)
  if(route)set('raceBar','逐风赛　'+route.index+' / 10　'+formatTime(route.time))
  if(frame%3!==0&&oldMode===s.mode)return
  set('objective',g.pin?.kind==='reef'?'深海探索':s.sent?'自由探索':s.lit.length===5?'把信交给云鲸':'点亮五座灯塔')
  set('progress',g.pin?.kind==='reef'?Math.round(dist(g.p,g.pin))+' m':s.sent?s.mail.length+' / 9':s.lit.length+' / 5')
  const place=islands.find(i=>dist(p,i)<i.r+22)
  set('questNext',g.pin?.kind==='reef'?g.pin.name:route?'逐风赛 · 穿过金色风环':s.sent?(s.returned?'瓶中信 · '+(place?.name||'外海'):'给阿梨捎信'):target?.name||'自由探索')
  let a=(Math.round(g.cam*180/Math.PI)+360)%360
  set('heading',['北','东北','东','东南','南','西南','西','西北'][Math.round(a/45)%8]+' '+String(a).padStart(3,'0')+'°')
  if(s.mode!==oldMode){oldMode=s.mode;fill('modeIcon',icon(modes[s.mode][1]));set('mode',modes[s.mode][0]);show('fuel',s.mode==='boat')}
  set('velocity',Math.round(Math.abs(g.speed))+' m/s')
  $('#fuel i').style.transform='scaleX('+g.energy+')'
  let sky=s.hour<6||s.hour>18?'moon':'sun'
  if(oldSun!==sky){oldSun=sky;$('#clock span').innerHTML=icon(sky)}
  $('#clock span:last-child').textContent=String(Math.floor(s.hour)).padStart(2,'0')+':'+String(Math.floor(s.hour%1*60)).padStart(2,'0')
  tips();radar(g,target)
}
function tick(ms){
   if(__DEBUG__&&window.test?.record)return
   const raw=stamp?(ms-stamp)*.001:1/60
   stamp=ms;dt=Math.min(raw,.092);frame++
   let title=!game()
  if(diving){
     if(!document.hidden)diving.frame(dt,input())
     requestAnimationFrame(tick);return
  }
  if(modal==='opening'){
     if(!document.hidden){
        time+=dt
        const beat=story.tick(dt)
        if(modal==='opening')view.draw(g,time,dt,true,null,beat)
     }
     requestAnimationFrame(tick);return
  }
   if(modal==='bedroom'){
     if(!document.hidden)homeRoom.draw(dt)
     requestAnimationFrame(tick);return
   }
   if(!modal&&!photo&&!document.hidden){
     time+=dt
     if(!title){
        let c=input(),left=dt
        while(left>0&&!modal){let a=Math.min(.0167,left);g.tick(a,c,settings.cycle);left-=a}
     }
   }else dt=0
   if(!document.hidden&&(!modal||frame%12===0)){
      view.draw(g,time,dt,title,photo)
      if(!title&&!photo&&!modal)hud()
      snd.tick(time,g.speed,g.s.mode,!!modal)
   }
   requestAnimationFrame(tick)
}
click('start',()=>{immerse();start()})
function boot(){
  try{
    option();view=setupView(canvas,settings.quality,settings)
    g=new Journey(view.sites.obs,fresh(),event)
    view.draw(g,0,0,true,null);show('boot',false);titleScreen()
    if(__DEBUG__)window.test={get g(){return g},view,get state(){return {phase,modal,frame,time,photo}},start,settings,snd,get game(){return game()}}
    window.addEventListener('resize',resizeGame)
    requestAnimationFrame(tick)
  }catch(e){console.error(e);set('bootText','没有成功启动 3D 场景。请用开启图形加速的 Edge 或 Chrome 打开此文件。')}
}
import {drawRadar,drawChart,chartGesture} from './chart.js'
function radar(g,t){drawRadar(el('radar'),g,t)}
import {bottles,shells,letters,nearIsland,residents,catHome} from './world.js'
import {fishTypes,courseStart} from './journey.js'
let backPanel='',selection=null,tab='quest',letterFrom='',reopen=false
const B=(id,content,cls='secondary',k)=>'<button class="'+cls+'" id="'+id+'">'+(k?icon(k):'')+content+'</button>'
const pair=(a,b)=>'<div class="pair">'+a+b+'</div>'
const P=t=>'<p>'+t+'</p>'
const islandHint=['红白灯塔立在彩旗小路尽头。','沿着灯笼门往山上走。','雪山南面有条上山的小路。','从石拱下穿过，向山顶走。','紫色蘑菇入夜后会发光。','风环竞速赛绕牧场一周。','在断柱之间寻找古老的太阳环。','走进鲸骨，听海风穿过去。','从瀑布侧面绕到水幕后面。']
function closePanel(){
   if(modal==='letter'&&letterFrom==='journal'){letterFrom='';openPanel('journal');return}
   if(backPanel){let next=backPanel;backPanel='';openPanel(next);return}
   hideToast();modal='';panelVisible(false);clearInput();stamp=0
   if(game())canvas.focus({preventScroll:true});else el('start').focus({preventScroll:true})
}
function leavePanel(fn){
   backPanel='';letterFrom='';closePanel();fn?.()
}
function openPanel(which,n){
  if(photo)return
  const old=modal
  if(which==='letter')letterFrom=old
  if((which==='help'||which==='reset'||which==='controls')&&old==='pause')backPanel='pause'
  const s=g.s
  modal=which;clearInput();hideToast();g.living.path=null;g.living.follow=0
  panelVisible(true);let size=which==='map'?'wide':which==='journal'?'journal':''
  el('panel').className=['controls','expedition','pause'].includes(which)?which:size
  el('lifeTabs').replaceChildren();el('folioMeta').replaceChildren()
  fill('panelIcon',icon(({expedition:'dive',controls:'compass',help:'compass',map:'map',journal:'book',pause:'pause',reset:'back',restore:'book',cat:'fish',ending:'whale'})[which]||'mail'))
  set('panelTitle',({expedition:'深海探索',controls:'触屏设置',help:'航行指南',map:'风屿海图',journal:'航海手记',pause:'暂停航行',reset:'重新起航',restore:'载入存档',letter:letters[n]?.[0],talk:residents[n]?.name,cat:'一只叫「船长」的猫',ending:'天空的回信'})[which])
  el('body').replaceChildren()
  if(which==='map')mapPanel()
  if(which==='journal')journalPanel()
  if(which==='help')helpPanel()
  if(which==='pause')pausePanel()
  if(which==='controls')phone.customize()
  if(which==='letter'||which==='ending'){
    let end=which==='ending',msg=end?['来自天空',reply,'云鲸']:letters[n]
    let note=end?'回晴帆港，把回信交给阿梨。可以在手记的「旧信」里找到她。'+(settings.touch?'可以再次召唤云鲸。':'按 F 可再次召唤云鲸。'):s.mail.length===9?'九封瓶中信，全部收到。':'已收进航海手记，随时可以重读。'
    fill('body','<div class="stack"><article class="letter"><span class="post">'+icon(end?'whale':'mail')+(end?'已送达 · 风屿邮局':islands[n].name+'  ·  第 '+(n+1)+' 封')+'</span>'+P(msg[1])+'<span class="sig">—— '+msg[2]+'</span><hr></article>'+P(note)+B('ok',end?'骑鲸去看海':'收好这封信','primary',end?'whale':'check')+'</div>')
    click('ok',closePanel)
  }
  if(which==='cat'){
    let ready=fishCount(s.life)>0
    fill('body','<div class="stack"><article class="letter"><span class="post">'+icon('fish')+'晴帆港 · 招募船员</span>'+P(ready?'它盯着你的鱼，又看看你的船，抬起前爪拍了两下木箱。看来它想上船。':'橘猫把一根鱼竿推到你脚边。它脖子上的牌子写着「船长，擅长指挥，报酬一条鱼」。')+'</article>'+P(ready?'带上它后，钓鱼图鉴和累计渔获都会保留。':'回船后'+(settings.touch?'点鱼形按钮':'按 Q')+'钓一条鱼，再回到木箱前找它。')+B('catGo',ready?'分它一条鱼，一起出海':'回船钓鱼','primary',ready?'fish':'boat')+B('catLeave','等会儿再来','flat')+'</div>')
    click('catGo',()=>leavePanel(()=>{
       if(ready)g.befriend()
       else{g.recall();g.mark({...catHome,kind:'cat',name:'船长的木箱',y:catHome.y+2.8});g.startFishing()}
    }))
    click('catLeave',closePanel)
  }
  if(which==='talk')lifeUI.display('talk',n)
  if(which==='life')lifeUI.display(n||'farm')
  if(which==='restore'){
     let a=n
     fill('body','<div class="stack"><h3>载入这份航程吗？</h3>'+P('已发现 '+a.seen.length+' 座主岛，点亮 '+a.lit.length+' 座灯塔，收集 '+a.mail.length+' 封瓶中信。小院第 '+a.life.day+' 天，持有 '+a.life.coins+' 贝币。')+P('载入后会替换本机当前航程。小院和行囊也会一起替换。可以先回到暂停菜单，导出原来的存档。')+B('cancelImport','保留当前航程','secondary')+B('confirmImport','载入这份存档','primary','check')+'</div>')
     click('cancelImport',closePanel)
     click('confirmImport',()=>{backPanel='';lastSave=a;start(true);toast(g.canSave?'航程已载入。':'航程已载入，本次进度请手动导出。')})
  }
  if(which==='reset'){
    fill('body','<div class="stack">'+P('重新开始会清空本次航程、小院、行囊、岛民情谊及竞速纪录。')+B('cancelReset','保留当前航程','primary')+B('confirmReset','清空进度并重新起航','flat warning')+'</div>')
    click('cancelReset',closePanel);click('confirmReset',()=>{backPanel='';lastSave=null;start(false)})
  }
  el('body').scrollTop=0
  el('close').focus({preventScroll:true})
}
function mapPanel(){
 const s=g.s
 const nearest=nearIsland(g.p)
 let mt=g.pin||g.target()
 if(mt?.kind==='reef')selection={...mt,type:'reef'}
 else if(mt?.kind==='race')selection={type:'race',...race[0]}
 else if(mt?.kind==='point')selection={...mt,type:'point'}
 else {let id=mt?.isle??mt?.id??nearest.id;let i=islands[id]||nearest;selection={type:'isle',id:i.id,x:i.x,z:i.z}}
 fill('body','<div class="mapBox"><div class="mapCanvas"><div class="mapPaper"><canvas id="chart" width="1440" height="1440" aria-label="点击海图选择岛屿或在海面标记位置。也可用地点列表选择。"></canvas></div><div class="mapScale"><button id="mapOut" aria-label="缩小">−</button><button id="mapReset" aria-label="海图复位">1×</button><button id="mapIn" aria-label="放大">+</button></div></div><div id="mapDetail" class="stack"></div></div>')
 chartGesture(el('chart'),localPoint,t=>{selection=t;renderPlace()})
 renderPlace()
}
function renderPlace(){
 const s=g.s,t=selection,i=t.type==='isle'?islands[t.id]:null
 let picker='<select aria-label="选择目的地" id="mapSelect">'+islands.map(v=>'<option value="'+v.id+'" '+(v===i?'selected':'')+'>'+v.name+(s.lit.includes(v.id)?'  ·  已点亮':'')+'</option>').join('')+reefs.map((r,j)=>'<option value="reef'+j+'" '+(t.type==='reef'&&t.id===j?'selected':'')+'>潜点 '+(j+1)+' · '+r.name+'</option>').join('')+'<option value="race" '+(t.type==='race'?'selected':'')+'>逐风赛起点</option>'+(t.type==='point'?'<option selected value="point">自选位置</option>':'')+'</select>'
 let text='',dst,extra='',lit=i&&s.lit.includes(i.id),shell,mail
 if(i){
    const missing=shells.filter(o=>o.isle===i.id&&!s.shells.includes(o.id))
    shell=missing.sort((a,b)=>dist(a,g.p)-dist(b,g.p))[0]
    mail=!s.mail.includes(i.id)
    text=P(islandHint[i.id])+'<div class="jStats"><span>'+icon('mail')+(mail?'瓶中信未读':'信已收')+'</span><span>'+icon('shell')+(3-missing.length)+' / 3</span></div>'
    dst={...i.gate,kind:i.main&&!lit?'beacon':'land',id:i.id,y:i.gate.y+3,name:i.name+(i.main?'灯塔':'')}
    if(lit)extra+=B('warp','乘风到灯塔','secondary','wings')
    if(mail||shell)extra+=pair(mail?B('findMail','找信','secondary','mail'):'',shell?B('findShell','找风贝','secondary','shell'):'')
 }else if(t.type==='reef'){
    const reef=reefs[t.id]
    dst={...reef,y:2,kind:'reef',id:t.id}
    text=P('水深 '+reef.depth+' 米 · '+(t.id>s.dive.cleared?'先找到上一个潜点的宝箱':t.id<s.dive.cleared?'宝箱已开启':reef.line))
    extra=B('reefMap','查看藏宝图','secondary','dive')
 }else if(t.type==='race'){
    text=P('驾船穿过起点，按顺序通过 10 道风环。每穿过一环，都会补满冲刺能量。')+P('最快纪录　'+(s.best?formatTime(s.best):'尚未完赛'))
    dst={...race[0],y:6,kind:'race',name:'逐风赛起点'}
 }else{
    text=P('你可以随时打开海图重新选点。抵达后，标记会自动消失。')
    dst={...t,kind:'point',name:'自选位置'}
 }
 let flag=t.type==='race'?'前往赛道起点':lit?'标记灯塔':'标记目的地'
 fill('mapDetail',picker+'<div class="stamp">'+(i?(i.main?(lit?'已点亮':'未点亮'):(s.seen.includes(i.id)?'已到访':'尚未到访'))+' · ':'')+'距离 '+Math.round(dist(g.p,dst))+' m</div>'+text+B('mark',flag,'primary',t.type==='race'?'flag':'pin')+extra+'<div class="rule"></div>'+pair(B('race','逐风赛','flat','flag'),B('cancelPin',g.route?'退出比赛':'清除标记','flat','map'))+'<p class="hint">双指或滚轮缩放，拖动看海图。薄雾表示尚未到访，青色圆环标出潜点。</p>')
 drawChart(el('chart'),g,t)
 el('mapSelect').onchange=()=>{
    const v=el('mapSelect').value
    if(v==='point')return
    if(v.startsWith('reef')){const id=Number(v.slice(4));selection={type:'reef',id,...reefs[id]};renderPlace();return}
    const q=islands[Number(v)]
    selection=q?{type:'isle',id:q.id,x:q.x,z:q.z}:{type:'race',...race[0]};renderPlace()
 }
 const doMark=pt=>leavePanel(()=>{if(g.fishing)g.cancelFishing();g.mark(pt)})
 click('mark',()=>t.type==='race'?leavePanel(()=>g.toRace()):doMark(dst))
 if(el('reefMap'))click('reefMap',()=>planDive(t.id))
 if(el('warp'))click('warp',()=>leavePanel(()=>g.warp(i)))
 if(el('findMail'))click('findMail',()=>doMark({...bottles[i.id],y:bottles[i.id].y+3,kind:'mail',name:i.name+' · 瓶中信'}))
 if(el('findShell'))click('findShell',()=>doMark({...shell,y:shell.y+2,kind:'shell',name:i.name+' · 风贝'}))
 click('cancelPin',()=>leavePanel(()=>{g.mark(null);g.message('已清除标记，继续跟随航程指引。')}))
 click('race',()=>{selection={type:'race',...race[0]};renderPlace()})
}
function journalPanel(){
 const s=g.s
 let bar='<div class="tabs bookTabs">'+[['quest','航程'],['deep','潜水'],['story','旧信'],['mail','瓶中信 '+s.mail.length+'/9'],['fish','鱼类 '+s.fish.length+'/8']].map(([id,name])=>'<button id="'+id+'Tab" aria-pressed="'+(tab===id)+'">'+name+'</button>').join('')+'</div>'
 if(tab==='quest'){
   let quest=s.sent?'信已送达，云鲸会在你按下 F 时赶来。':s.lit.length===5?'回到任意一座亮着的灯塔，按 E 乘风起飞，靠近云鲸时再按 E 把信交给它。':'把这封信送给天上的鲸。找到五座灯塔，走近塔前的金色星标按 E 点亮。再按 E 就能乘风滑向下一座岛。'
   if(s.sent&&!s.returned)quest='云鲸托你捎一封回信。打开「旧信」，找到邮差阿梨。'
   else if(settings.touch)quest=s.sent?'点云鲸图标，让它来接你。':s.lit.length===5?'在灯塔旁乘风起飞，靠近云鲸，点金色按钮交信。':'替阿梨送一封退了好多次的信。走到灯塔前的星标旁，点金色按钮开灯，再点一次就能滑翔。'
   let stats='<div class="jStats">'+[['map','主岛',s.seen.length,9],['lighthouse','灯塔',s.lit.length,5],['shell','风贝',s.shells.length,27]].map(([k,n,a,b])=>'<span>'+icon(k)+n+' '+a+' / '+b+'</span>').join('')+'</div>'
   fill('body',bar+'<div class="stack">'+stats+'<div class="logLead">'+icon('mail')+'<div><small>主线航程　·　灯塔 '+s.lit.length+' / 5</small><h3>'+(s.sent?'晴空之上':'寄往天空的信')+'</h3></div></div><p class="journalText">'+quest+'</p>'+P('每拾到 3 枚风贝，船的冲刺速度就会提升。小地图上，金点是风贝，蓝点是漂流瓶。')+'<div class="rule"></div><h3>船员 · 船长</h3>'+P(s.cat?'晴帆港的橘猫已经上船。它喜欢站在甲板上吹风，偶尔也会钻进邮包。':s.fished?'回到晴帆港，把一条鱼分给蹲在木箱上的橘猫。':'晴帆港的橘猫在等一条鱼。先在船上钓鱼，再到沙滩旁的木箱找它。')+(s.cat?'':B('catPin','标记船长的位置','secondary','pin'))+'<div class="rule"></div><h3>逐风赛</h3>'+P('绕风车牧场穿过 10 道风环。'+(s.best?'最快纪录 '+formatTime(s.best):'你还没有完赛纪录。'))+pair(B('trial','前往起点','secondary','flag'),B('seeMap','打开海图','primary','map'))+'</div>')
   if(el('catPin'))click('catPin',()=>leavePanel(()=>g.mark({...catHome,kind:'cat',name:'船长的木箱',y:catHome.y+2.8})))
   click('trial',()=>leavePanel(()=>g.toRace()));click('seeMap',()=>openPanel('map'))
 }else if(tab==='deep'){
   fill('body',bar+'<div class="stack"><div class="logLead">'+icon('dive')+'<div><small>潮汐与远方　·　宝箱 '+s.dive.cleared+' / 3</small><h3>海底的失物</h3></div></div>'+
   reefs.map((r,i)=>'<button class="entry diveEntry" id="logReef'+i+'">'+icon(i<s.dive.cleared?'chest':'map')+'<span>'+r.name+'　'+r.depth+' m<small>'+(i<s.dive.cleared?r.note:i>s.dive.cleared?'尚未解锁':r.line)+'</small></span></button>').join('')+'</div>')
   reefs.forEach((_,i)=>click('logReef'+i,()=>planDive(i)))
 }else if(tab==='story'){
   fill('body',bar+logbook(s))
   click('replay',()=>leavePanel(()=>playOpening(true)))
   if(el('findAli'))click('findAli',()=>leavePanel(()=>g.living.track(g.living.people[0])))
   for(const i of islands.slice(0,5))if(el('trace'+i.id))click('trace'+i.id,()=>leavePanel(()=>g.mark({...i.gate,kind:'beacon',id:i.id,name:i.name+'灯塔',y:i.gate.y+3})))
 }else if(tab==='mail'){
   fill('body',bar+'<div class="grid">'+letters.map(([title],j)=>{
      let has=s.mail.includes(j)
      return '<button class="entry '+(has?'':'miss')+'" id="mail'+j+'">'+icon(has?'mail':'pin')+'<span>'+(has?title:islands[j].name)+'<small>'+(has?islands[j].name+' · 重读':'在海图上标记')+'</small></span></button>'
   }).join('')+'</div>')
   for(let [j,o] of bottles.entries())click('mail'+j,()=>s.mail.includes(j)?openPanel('letter',j):leavePanel(()=>g.mark({...o,y:o.y+3,kind:'mail',name:islands[j].name+' · 瓶中信'})))
 }else{
   fill('body',bar+'<div class="stack">'+P('已钓起 '+s.fished+' 条鱼。驾驶小船到不同海域，'+(settings.touch?'点鱼形按钮抛竿。':'按 Q 抛竿。'))+'<div class="grid">'+fishTypes.map(([name,color,where],j)=>{
      let got=s.fish.includes(j)
      return '<div class="entry '+(got?'':'miss')+'"><span style="color:'+(got?color:'#667f79')+';font-size:24px">'+icon('fish')+'</span><span>'+(got?name:'未发现')+'<small>'+where+'</small></span></div>'
   }).join('')+'</div></div>')
 }
 for(let v of ['quest','deep','story','mail','fish'])click(v+'Tab',()=>{tab=v;journalPanel();el('body').scrollTop=0})
}


function helpPanel(){
 const guide=[
   ['WASD','W 前进，S 后退。在船上用 A / D 掌舵，上岸后横向移动。方向键也可以控制。'],
   ['拖动鼠标','转动镜头，滚轮拉近或拉远。也可以按 Z / X 转动视角。'],
   ['E','靠岸下船，接近星标点灯，在亮起的灯塔旁乘风，靠近漂流瓶读信。'],
   ['空格','跳跃，在空中再按一次展开或收起滑翔翼。长按也能自动开翼。'],
   ['Shift','驾船冲刺，步行时奔跑，滑翔时俯冲。'],
   ['R','在外面回船，在船上调转船头。也可以从暂停菜单回港。'],
   ['Q','在船上抛竿。按住空格收线，松开回落，让鱼待在金色区域。'],
   ['V','在户外按 V 或点眼睛图标切换视角。小屋里固定为第一人称，拖动画面可以环顾。出门后恢复原视角。拍照时暂时使用外部镜头。'],
   ['B / G','B 打开海岛生活，查看行囊和岛民心愿。G 回晴帆港小院，R 回船。'],
   ['1–5','在菜园选种。靠近菜畦，按 E 或直接点地块，翻土、播种、浇水和采收。白天可以在吊床小憩。要过夜，去鸡舍后面的海风小屋，进门后点床或按 E。'],
   ['交朋友','小地图上粉红点是岛民，薄荷绿点是可采集的食材。聊天、送礼、交付心愿。两颗心后，听听他们的心事。'],
   ['收信','交情达到一、三、五颗心，隔天能在小院信箱里收到回礼。收集三枚友谊邮戳就能邀请好友一起放风灯。'],
   ['做饭','去灶台快做一锅，或者试试亲自掌勺。精准两次多一份，三次全中再赚 12 贝币。'], 
   ['M / J','海图可标记地点或传送到点亮的灯塔。手记可重读信件、看图鉴和竞速纪录。'],
   ['P / Esc','进入拍照模式，或暂停调整设置。点一下画面也可拖动镜头。'],
   ['F','送信后召唤云鲸。空格上升，Shift 下降，E 跳下滑翔。']
 ]
 if(settings.touch)guide.splice(0,guide.length,
   ['航行','左手向上推摇杆开船，左右转向。用右手拖动画面环顾四周，长按双箭头加速。'],
   ['上岸','驶近沙滩，点「靠岸下船」。走到灯塔旁点亮星标，再乘风起飞。'],
   ['送信','打开左上角的手记，选「旧信」重看序章，或标记还没点亮的灯塔。'],
   ['海图','点右上角海图，找信、找风贝，或传送到亮起的灯塔。'],
   ['探索','点上箭头跳跃，腾空时再点展开滑翔翼。点回转箭头回船。'],
   ['垂钓','在船上点鱼形按钮。按住收线、松开回落，让鱼留在金色区域。'],
   ['小院','点左上角的小院回家。选好种子，点同一块菜地三次，翻土、播种、浇水。点「回家」进屋，点床睡觉。'],
   ['朋友','点背包查看岛民心愿。和朋友聊天、送礼，有时第二天会收到回信。'],
   ['视角','点眼睛切换视角。小屋里固定为第一人称，出门后自动恢复。'],
   ['乘鲸','交信后点云鲸图标召唤它。上箭头升高，双箭头降低。'])
 if(phone.active)guide.splice(1,guide.length-1,
   ['上岸','靠近沙滩，金色按钮会变成「下船」。'],
   ['探索','点跳跃键，再点一次展开滑翔翼。点左上角海图看位置，点地名打开手记。'],
   ['更多','点右上角「•••」切换视角、回船、拍照或调整按键。室内固定为第一人称。'],
   ['小院','在「•••」里去小院。点种子图案换种，点金色按钮翻土、播种、浇水。摇杆推到底可以跑。'],
   ['回家','点右上角背包，选海风小屋，点「进屋」后可以上床睡觉。'],
   ['钓鱼','点鱼形按钮，按住收线、松开回落，让鱼留在金色区域。'],
   ['乘鲸','送信后打开「•••」召唤云鲸。上箭头升高，双箭头下降。'])
  guide.unshift([settings.touch?'深海':'T','从标题或「更多」打开藏宝图。声呐对准目标后向前游，游近拾取图页。绿色十字补氧，氧气耗尽自动回船。'])
 fill('body','<div class="stack">'+P('五座灯塔，五阵风。点亮它们，乘风去给天上的鲸送信。你也可以随时出海钓鱼、参加逐风赛。')+'<div>'+guide.map(([k,v])=>'<div class="helpItem"><span><kbd>'+k+'</kbd></span><div>'+v+'</div></div>').join('')+'</div>'+P('航程自动保存在当前浏览器。换浏览器或移动文件前，可以在暂停菜单导出存档。无痕窗口关闭后可能丢失进度。')+B('gotIt','知道了','primary','check')+'</div>')
 click('gotIt',closePanel)
}
function exportAndroid(blob,kind){
 const file=new FileReader()
 file.onload=()=>window.WindwardApp.save(kind,file.result.split(',')[1])
 file.onerror=()=>toast('无法导出，请重试。')
 file.readAsDataURL(blob)
}
function pausePanel(){
 const toggle=(k,label)=>'<div class="switch"><span>'+label+'</span><button id="set'+k+'" aria-pressed="'+!!settings[k]+'">'+(settings[k]?'已开':'已关')+'</button></div>'
 const choice=(k,label)=>'<button id="res'+k+'" aria-pressed="'+(settings.quality===k)+'">'+label+'</button>'
 const volume=Math.round(snd.mix*100)
 const shortcuts=B('resume','继续航行','primary','boat')+
  pair(B('guide','航行指南','secondary','compass'),B('album','拍照','secondary','camera'))+
  pair(B('logs','手记','secondary','book'),B('worldMap','海图','secondary','map'))+
  B('pauseDive','深海探索','secondary','dive')
 const screenOptions=toggle('sound','音乐与音效')+
  '<label class="volume">音量<input id="volume" type="range" value="'+volume+'" min="0" max="100"><output>'+volume+'%</output></label>'+
  toggle('cycle','昼夜交替')+
  '<div class="switch"><span>时刻</span><span class="choices">'+B('day','白天','')+B('dusk','黄昏','')+B('night','夜晚','')+'</span></div>'+
  '<div class="switch"><span>画质</span><span class="choices">'+choice('low','流畅')+choice('auto','均衡')+choice('high','高清')+'</span></div>'+
  toggle('touch','触屏控制')+toggle('tips','键盘提示')
 const files=pair(B('exportSave','导出存档','flat'),B('chooseSave','载入存档','flat'))+
   '<input type="file" id="fileSave" accept=".json,application/json" hidden>'+
   pair(B('home','返回晴帆港','flat','back'),B('fullscreen',document.fullscreenElement?'退出全屏':'全屏','flat','full'))+
   pair(B('menu','返回标题','flat'),B('newGame','重新起航','flat warning'))
 fill('body','<div class="settingsGrid"><section><h3>第 '+g.s.life.day+' 天 · '+nearIsland(g.p).name+'</h3>'+shortcuts+
  '<p class="hint">'+(g.canSave?'进度已保存在本机':'请手动导出存档')+' · '+Math.floor(g.s.play/60)+' 分钟</p></section><section><h3>画面与操作</h3>'+screenOptions+'</section><section><h3>存档与航程</h3>'+files+'</section></div>')
 click('pauseDive',()=>planDive())
 el('volume').oninput=e=>{
   settings.volume=+e.target.value/100
   snd.volume(settings.volume);e.target.nextElementSibling.textContent=e.target.value+'%'
 }
 el('volume').onchange=option
 if(phone.active){
    el('resume').insertAdjacentHTML('afterend',B('tunePad','触屏设置','secondary','compass'))
    click('tunePad',()=>openPanel('controls'))
 }
 click('exportSave',()=>{
   g.save()
   const blob=new Blob([JSON.stringify(g.s)],{type:'application/json'})
   if(window.WindwardApp)return exportAndroid(blob,'json')
   const url=URL.createObjectURL(blob),link=document.createElement('a')
   link.href=url;link.download='风屿来信-存档-'+Date.now()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),15000)
 })
 click('chooseSave',()=>el('fileSave').click())
 el('fileSave').addEventListener('change',async e=>{
   let f=e.target.files[0];e.target.value=''
   if(!f)return
   let data=null
   try{if(f.size<24001)data=parseLog(await f.text())}catch{}
   if(modal!=='pause'||!e.target.isConnected)return
   if(!data){toast('无法读取这份存档，当前航程已保留。');return}
   backPanel='pause';openPanel('restore',data)
 })
 click('resume',closePanel);click('guide',()=>openPanel('help'));click('album',()=>leavePanel(takePhoto))
 click('logs',()=>openPanel('journal'));click('worldMap',()=>openPanel('map'))
 const refresh=(id)=>{let y=el('body').scrollTop;pausePanel();el('body').scrollTop=y;el(id)?.focus({preventScroll:true})}
 for(let k of ['sound','cycle','touch','tips'])click('set'+k,()=>{
    if(k==='sound')audioToggle()
    else {settings[k]=!settings[k];option()}
    refresh('set'+k)
 })
 for(let k of ['high','auto','low'])click('res'+k,()=>{settings.quality=k;option();view.resize(k,1);refresh('res'+k)})
 for(let [v,n] of [['day',10.3],['dusk',17.98],['night',22.4]])click(v,()=>leavePanel(()=>{g.s.hour=n;g.save()}))
 if(window.WindwardApp)show('fullscreen',false)
 else click('fullscreen',toggleFull)
 click('home',()=>leavePanel(()=>{g.goHarbor();show('fishing',false)}))
 click('newGame',()=>openPanel('reset'))
 click('menu',()=>{
    g.save();lastSave=saved()||structuredClone(g.s);g=new Journey(view.sites.obs,fresh(),event)
    show('hud',false);phase='title';titleScreen();leavePanel()
 })
}
click('titleFull',toggleFull)
const intro=el('introPanel')
function closeIntro(){
 intro.hidden=true
 el('gameIntro').focus({preventScroll:true})
}
click('gameIntro',()=>{intro.hidden=false;el('introClose').focus({preventScroll:true})})
click('introClose',closeIntro)
click('introStart',()=>{intro.hidden=true;planDive()})
intro.addEventListener('click',e=>{if(e.target===intro)closeIntro()})

async function toggleFull(){
   try{
     if(document.fullscreenElement)await document.exitFullscreen()
     else if(viewport.phone&&viewport.landscape)await immerse()
     else await document.documentElement.requestFullscreen()
     if(modal==='pause'){const y=el('body').scrollTop;pausePanel();el('body').scrollTop=y;el('fullscreen').focus({preventScroll:true})}
   }catch{toast('当前窗口无法全屏。')}
}
function openGame(which){
  if(!game()||photo)return
  if(modal===which){closePanel();return}
  if(g.fishing)g.cancelFishing()
  if(which==='pause')g.save()
  backPanel='';letterFrom='';openPanel(which)
}
function takePhoto(){
 if(!game()||modal)return
 if(photo){photo=null;show('hud');show('cameraTools',false);view.cut();clearInput();canvas.focus();return}
 if(g.fishing)g.cancelFishing()
 photo={yaw:g.cam,pitch:clamp(g.pitch,-.79,1.47),zoom:g.zoom,hour:g.s.hour,fov:view.camera.fov}
 clearInput();show('hud',false);show('cameraTools')
 el('sunTime').value=g.s.hour;el('lens').value=97-photo.fov
}
click('snap',()=>{
 if(!photo)return
 view.draw(g,time,0,false,photo)
 canvas.toBlob(blob=>{
   if(!blob){toast('照片保存失败，请重试。');return}
   if(window.WindwardApp)return exportAndroid(blob,'png')
   let url=URL.createObjectURL(blob),a=document.createElement('a')
   a.href=url;a.download='风屿来信-'+nearIsland(g.p).name+'-'+Date.now()+'.png';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),25000)
   toast('照片已生成，请查看浏览器下载。')
 },'image/png')
})
el('sunTime').oninput=e=>{if(photo)photo.hour=Number(e.target.value)}
el('lens').oninput=e=>{if(photo)photo.fov=97-Number(e.target.value)}
click('instructions',()=>openPanel('help'))
click('close',closePanel);click('mini',()=>openGame('map'));click('pause',()=>openGame('pause'))
click('journal',()=>openGame('journal'));click('questOpen',()=>{tab=g.s.sent&&!g.s.returned?'story':'quest';openGame('journal')})
click('photo',takePhoto);click('photoClose',takePhoto)
el('overlay').addEventListener('click',e=>{if(e.target===el('overlay'))closePanel()})
click('diveHere',()=>planDive(g.pin?.id,true))
click('interact',()=>{if(free())g.act();if(free())canvas.focus({preventScroll:true})});click('fishClose',()=>{g.cancelFishing();canvas.focus({preventScroll:true})})
click('touchR',()=>{if(free())g.recall()})
click('touchRide',()=>{if(free())g.summon()})
click('touchFish',()=>{if(free())g.startFishing()})
function heldButton(id,fn){
   let item=el(id)
   item.onpointerdown=e=>{if(!free())return;e.preventDefault();item.setPointerCapture(e.pointerId);item.classList.add('held');fn(true)}
   item.onlostpointercapture=item.onpointerup=item.onpointercancel=()=>{item.classList.remove('held');fn(false)}
}
heldButton('reel',a=>{if(g.fishing)g.fishing.held=a})
heldButton('touchJump',a=>{touchJump=a;if(a)g.jump()})
heldButton('touchRun',a=>{touchBoost=a})
function stickUpdate(e){
 if(!touchOrigin||touchOrigin.id!==e.pointerId)return
 const pos=point(e)
 let x=(pos.x-touchOrigin.x)/touchOrigin.r,y=(pos.y-touchOrigin.y)/touchOrigin.r,k=Math.max(1,Math.hypot(x,y))
 touchX=Math.abs(x/k)<.12?0:x/k;touchZ=Math.abs(y/k)<.12?0:-y/k
 $('#stick span').style.transform='translate('+(touchX*touchOrigin.r)+'px,'+(-touchZ*touchOrigin.r)+'px)'
}
el('stick').onpointerdown=e=>{
 if(!free()&&!diving?.active)return
 e.preventDefault();const b=el('stick').getBoundingClientRect();touchOrigin={id:e.pointerId,...point({clientX:b.left+b.width*.5,clientY:b.top+b.height*.5}),r:b.width*.36}
 el('stick').setPointerCapture(e.pointerId);stickUpdate(e)
}
el('stick').onpointermove=stickUpdate
el('stick').onlostpointercapture=()=>{touchX=touchZ=0;touchOrigin=null;$('#stick span').style.transform=''}
let bedTap=null
canvas.onpointerdown=e=>{
 const pos=point(e)
 bedTap=null
 if(modal==='bedroom'&&e.button===0){canvas.setPointerCapture(e.pointerId);bedTap={id:e.pointerId,x:pos.x,y:pos.y,lastX:pos.x,lastY:pos.y};return}
 if(!game()||modal&&!diving?.active||e.button>0||drag)return
 canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:pos.x,y:pos.y,ox:pos.x,oy:pos.y,moved:0}
}
canvas.onpointermove=e=>{
 const pos=point(e)
 if(modal==='bedroom'&&bedTap?.id===e.pointerId){homeRoom.look((pos.x-bedTap.lastX)*.0056,(pos.y-bedTap.lastY)*.0046);bedTap.lastX=pos.x;bedTap.lastY=pos.y;return}
 if(!drag||e.pointerId!==drag.id)return
 const dx=(pos.x-drag.x)*.0056,dy=(pos.y-drag.y)*.0046
 if(photo){photo.yaw=wrap(photo.yaw+dx);photo.pitch=clamp(photo.pitch+dy,-.79,1.47)}
 else if(diving)diving.look(dx,dy)
 else if(free()&&!g.fishing)g.look(dx,dy)
 drag.moved=Math.max(drag.moved,Math.hypot(drag.ox-pos.x,drag.oy-pos.y))
 drag.x=pos.x;drag.y=pos.y
}
canvas.onpointerup=e=>{
 const pos=point(e)
 if(modal==='bedroom'&&bedTap?.id===e.pointerId){
   if(Math.hypot(bedTap.x-pos.x,bedTap.y-pos.y)<8)homeRoom.click(pos.x,pos.y)
   bedTap=null;return
 }
 if(!free()||!drag||drag.id!==e.pointerId||drag.moved>7||!g.living.local())return
 const uv=localPoint(e,canvas),mouse=new T.Vector2(uv.x*2-1,1-uv.y*2)
 const ray=new T.Raycaster();ray.setFromCamera(mouse,view.camera)
 const at=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-yard.y-.164),new T.Vector3())
 const b=at&&beds.find(b=>Math.abs(b.x-at.x)<=1.26&&Math.abs(b.z-at.z)<=1.26)
 let hit=b?.id,nearest=b?at.distanceTo(ray.ray.origin):Infinity
 // An ear of wheat projects into the row behind it. Prefer the nearest visible plant.
 for(const o of beds){
   const plant=g.s.life.plots[o.id]
   if(plant.seed<0||!plant.wet)continue
   const t=plant.grow/crops[plant.seed].time
   const height=t<.56?.42:([.74,1.52,1.22,1.36,.89][plant.seed])*(.36+.64*t)
   const box=new T.Box3(new T.Vector3(o.x-.97,yard.y+.13,o.z-.95),new T.Vector3(o.x+.97,yard.y+.14+height,o.z+.95))
   const v=ray.ray.intersectBox(box,new T.Vector3()),length=v?.distanceTo(ray.ray.origin)
   if(v&&length<nearest){hit=o.id;nearest=length}
 }
 for(const key of ['shop','hen','rest','hammock','stove','bell','post','visitor',...g.s.life.party.map(i=>'pal'+i)]){
   const friend=key.startsWith('pal')
   if(key==='visitor'&&g.s.life.visit<0)continue
   const o=friend?g.living.people[Number(key.slice(3))]:key==='visitor'?guest:stations[key],h=key==='shop'?3.21:friend||key==='visitor'||key==='hen'?2.14:1.5
   const d=friend||key==='visitor'||key==='post'?.62:1.54
   const box=key==='rest'?new T.Box3(new T.Vector3(27.5,yard.y,28.2),new T.Vector3(32.5,yard.y+6.67,32.1)):new T.Box3(new T.Vector3(o.x-d,yard.y,o.z-.91),new T.Vector3(o.x+d,yard.y+h,o.z+.98))
   const v=ray.ray.intersectBox(box,new T.Vector3()),length=v?.distanceTo(ray.ray.origin)
   if(v&&length<nearest){hit=key;nearest=length}
 }
 if(hit!=null)g.living.tap(hit)
}
canvas.onlostpointercapture=e=>{if(bedTap?.id===e.pointerId)bedTap=null;if(drag?.id===e.pointerId)drag=null}
canvas.addEventListener('wheel',e=>{
 if(!game()||modal)return;e.preventDefault()
 if(g.first&&!photo)return
 let t=photo||g;t.zoom=clamp(t.zoom*Math.exp(.0012*e.deltaY),photo?.48:.72,photo?4.5:1.88)
},{passive:false})
const recognised=new Set('Digit1 Digit2 Digit3 Digit4 Digit5 KeyV KeyG KeyB KeyW KeyA KeyS KeyD ArrowDown ArrowLeft ArrowRight ArrowUp ShiftLeft ShiftRight Space KeyM KeyJ KeyP KeyQ KeyF KeyR KeyT KeyE KeyX KeyZ KeyH Escape'.split(' '))
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 const k=e.code
 if(diving){
    if(!diving.active&&k!=='Escape')return
    if(recognised.has(k)||k==='KeyL'){
      e.preventDefault();if(!e.repeat){keys.add(k);diving.key(k)}
    }
    return
 }
 if(!intro.hidden){if(k==='Escape'){e.preventDefault();closeIntro()}return}
 if(k==='Escape'&&phone.close()){e.preventDefault();return}
 if(modal==='opening'&&story.key(e))return
 if(k==='KeyV'&&free()){e.preventDefault();if(!e.repeat)switchView();return}
 if(modal==='bedroom'){
   if(k==='Space'||k==='Enter'){if(e.repeat)e.preventDefault();return}
   e.preventDefault();if(!e.repeat)homeRoom.key(k);return
 }
 if(modal){
   if(k==='Tab'){
     const list=Array.from(el('panel').querySelectorAll('button:not(:disabled),select,input:not([hidden])')),idx=list.indexOf(document.activeElement)
     if(e.shiftKey&&idx<=0){e.preventDefault();list.at(-1)?.focus()}
     else if(!e.shiftKey&&idx===list.length-1){e.preventDefault();list[0]?.focus()}
     return
   }
   if(k==='Escape'||k==='KeyM'&&modal==='map'||k==='KeyJ'&&modal==='journal'||k==='KeyB'&&modal==='life'){
     e.preventDefault();if(!e.repeat)closePanel()
   }
   return
 }
 if(!game()){
    if((k==='Enter'||k==='Space')&&!e.repeat&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();start()}
    return
 }
 if(photo){
    if(!e.repeat&&(k==='Escape'||k==='KeyP')){e.preventDefault();takePhoto()}
    else if(k==='Enter'&&document.activeElement.tagName!=='BUTTON')el('snap').click()
    return
 }
 if(!recognised.has(k))return
 if(document.activeElement?.matches('button:focus-visible')&&k==='Space'&&!keys.has(k))return
 e.preventDefault();if(e.repeat)return;keys.add(k)
 if(k==='Escape'&&g.fishing){g.cancelFishing();return}
 if(k==='Escape')openGame('pause')
 if(k==='KeyM')openGame('map')
 if(k==='KeyT')planDive()
 if(k==='KeyJ')openGame('journal')
 if(k==='KeyH')openGame('help')
 if(k==='KeyP')takePhoto()
 if(k==='KeyB'&&!g.fishing&&!g.route)openGame('life')
 if(k==='KeyG'&&!g.fishing&&!g.route)g.living.to()
 if(k.startsWith('Digit'))lifeUI.choose(Number(k.slice(5))-1)
 if(k==='KeyE')g.act()
 if(k==='KeyQ')g.startFishing()
 if(k==='KeyR')g.recall()
 if(k==='KeyF')g.summon()
 if(k==='Space')g.jump()
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>{clearInput();diving?.pause();if(free()){g.save();openGame('pause')}})
window.addEventListener('pagehide',()=>{if(game())g.save()})
document.addEventListener('visibilitychange',()=>{
  stamp=0;clearInput()
  if(document.hidden){
    diving?.pause();snd.stop()
    if(game())g.save()
    if(free())openGame('pause')
  }else if(settings.sound&&game())snd.start()
})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(game())g.save();toast('显示连接中断，等待恢复。')})
canvas.addEventListener('webglcontextrestored',()=>{view.resize();view.cut();toast('显示已恢复。')})
requestAnimationFrame(boot)

