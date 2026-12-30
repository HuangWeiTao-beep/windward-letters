import {reefs,Dive,upgrade,gear,countPages} from './diving.js'
import {seabed} from './reef.js'
import {icon} from './icons.js'
import {viewport} from './viewport.js'
import {dist,clamp,wrap} from './world.js'

const el=id=>document.getElementById(id)
const set=(id,v)=>{if(el(id).textContent!==v)el(id).textContent=v}
const symbols=['shell','boat','house']
const prizes=['sun','fin','boat']
export function treasureMap(i,mask){
 const site=reefs[i],xy=([x,,z])=>[148+7*x,155-(14-z)*3.25]
 const pts=site.path.map(xy)
 const route=[[148,155],...pts]
 const stroke='#76442d'
 return `<svg class="treasure" viewBox="0 0 300 182" role="img" aria-label="${site.name}藏宝图，已拼好 ${countPages(mask)} 页">
 <defs>
 <radialGradient id="sand"><stop stop-color="#fff5c3"/><stop offset="1" stop-color="#e3b467"/></radialGradient>
 <pattern id="seaGrid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M0 24V0H24" fill="none" stroke="#a87940" opacity=".35"/></pattern>
 </defs>
 <rect width="300" height="182" fill="url(#sand)"/><rect width="300" height="182" fill="url(#seaGrid)"/>
 <g fill="#88ab88" stroke="#658875" stroke-width="2">
 <path d="M0 0H114L103 13 69 18 58 37 28 43 33 56 0 73ZM300 90L264 117 259 138 221 147 206 182H300Z"/>
 <path d="M0 144L32 129 58 150 55 170 83 182H0Z"/></g>
 <g stroke="${stroke}" fill="none" opacity=".7">
 <circle cx="255" cy="41" r="20"/><circle cx="255" cy="41" r="16"/>
 <path d="M255 12 260 37 281 41 259 45 255 69 251 45 229 41 251 37Z" fill="#ffedaf"/>
 <path d="M255 12 255 41 260 37ZM255 69 255 41 251 45ZM229 41 255 41 251 37ZM281 41 255 41 259 45Z" fill="${stroke}"/>
 <path d="M47 72q5 6 10 0t10 0t10 0m142 31q5 6 10 0t10 0t10 0M73 138q5 6 10 0t10 0t10 0"/>
 </g>
 <path d="M${route.join(' L')}" stroke="#b64b29" stroke-width="2.5" fill="none" stroke-dasharray="4 5" stroke-linecap="round"/>
 ${pts.map(([x,y],j)=>`<g transform="translate(${x} ${y})">${j===3&&mask===7?'<path d="M-8-8 8 8M8-8-8 8" stroke="#be3f22" stroke-width="5" stroke-linecap="round"/>':'<circle r="10" fill="'+(mask&1<<j?'#126a6b':'#fff6d6')+'" stroke="#794527"/><text y="5" text-anchor="middle" font-size="14" font-weight="bold" fill="'+(mask&1<<j?'white':stroke)+'">'+(j===3?'?':j+1)+'</text>'}</g>`).join('')}
 <path transform="translate(148 155)" d="M-13 0H14L9 6H-8ZM-1-16V-2H-12ZM2-12V-2H12Z" fill="#195568"/>
 </svg>`
}
export function divePanel(s,index,launch,mark,save){
 const log=s.dive
 let selected=index??Math.min(log.cleared,2)
 function render(){
   const gearTab=selected===3
   const r=reefs[selected],mask=log.pages[selected],done=log.cleared>selected
   el('body').innerHTML=`<div class="atlas">
   <nav>${[...reefs.map(r=>r.name),'潜水装备'].map((name,j)=>`<button data-zone="${j}" aria-pressed="${selected===j}">${icon([...symbols,'tank'][j])}<span>${name}</span><small>${j===3?s.life.coins+' 贝币':j<log.cleared?'已寻获':j>log.cleared?'未解锁':countPages(log.pages[j])+' / 3'}</small></button>`).join('')}</nav>
   ${gearTab?`<div class="rigging"><h3>船上工坊 · ${s.life.coins} 贝币</h3>${gear.map(([k,name,price,desc])=>{
      const cost=price*(1+log[k]),full=log[k]===2
      return `<div>${icon(k==='tank'?k:'fin')}<span><b>${name} · ${log[k]} / 2</b><small>${desc}</small></span><button data-buy="${k}" class="secondary" ${full||s.life.coins<cost?'disabled':''}>${full?'已满级':'升级 · '+cost+' 币'}</button></div>`
   }).join('')}<p>找回三只宝箱，依次获得领航灯、潮汐脚蹼和星海帆。升级会直接使用小院里的贝币。</p></div>`:
   `<div class="expedition">
   <figure>${treasureMap(selected,mask)}<figcaption>${icon(prizes[selected])}${r.prize} · ${done?'已获得':r.reward+' 贝币'}</figcaption></figure>
   <section><small>潜点 0${selected+1}　水深 ${r.depth} m</small><h3>${r.name}</h3>
   <p>${done?r.note:mask===7?r.clue:r.line}</p>
   ${selected<=log.cleared?`<button class="primary" id="descend">${icon('dive')}${dist(s.boat,r)<15&&s.mode==='boat'?'从船上潜水':'乘船前往并下潜'}</button>
   <button class="flat" id="plotReef">${icon('pin')}在海面标记潜点</button>`:`<p class="locked">先打开「${reefs[selected-1].name}」的宝箱</p>`}
   </section></div>`}
   </div>`
   for(const b of el('body').querySelectorAll('[data-zone]'))b.onclick=()=>{selected=+b.dataset.zone;render()}
   for(const b of el('body').querySelectorAll('[data-buy]'))b.onclick=()=>{if(upgrade(s,b.dataset.buy)){save();render()}}
   if(el('descend')){
      el('descend').onclick=()=>launch(selected)
      el('plotReef').onclick=()=>mark(selected)
   }
 }
 render()
}

export function diveTrip(g,index,view,settings,snd,clear,exit){
 const d=new Dive(g.s,index),reef=seabed(d,view.renderer,settings.quality)
 const ui=el('deep'),touch=settings.touch
 let vertical=new Map(),paused=false,until=0,last='',finished=false
 const btn=(id,k,title)=>'<button id="'+id+'" title="'+title+'" aria-label="'+title+'">'+icon(k)+'</button>'
 ui.innerHTML=`<div id="airMeter"><div>${icon('tank')}<b id="airNum"></b><span id="depthNum"></span></div><i><em></em></i></div>
 <button id="diveLog">${icon('map')}<span>${d.site.name}<small id="diveGoal"></small></span></button>
 <div class="diveTools">${d.lamp?btn('lamp','sun','领航灯 L'):''}${btn('surface','boat','回船 R')}${btn('divePause','pause','暂停')}</div>
 <div id="sonarMark"><span></span><b></b></div>
 <div id="belowHint" role="status"></div><div id="splashName" class="t-stagger"><small class="t-stagger-line">潜 点　0${index+1}</small><strong class="t-stagger-line t-stagger-line--2">${d.site.name}</strong></div>
 <div id="diveKeys">${btn('rise','up','上浮 · 空格')}${btn('sink','down','下潜 · Shift')}<button id="searchReef"></button></div>
 <section id="diveSheet" hidden></section>`
 ui.hidden=false
 const reveal=block=>{
    block.classList.remove('is-shown')
    void block.offsetHeight
    block.classList.add('is-shown')
 }
 reveal(el('splashName'))
 if(touch)ui.append(el('stick'))
 ui.style.setProperty('--alpha',settings.handset.alpha/100)
 const hint=(message,seconds=3)=>{set('belowHint',message);until=d.time+seconds;el('belowHint').hidden=false}
 const directions=touch?'推摇杆朝视线游动，拖画面转向':'WASD 游动，拖动转向，空格上浮，Shift 下潜'
 hint(directions,5)
 function stop(reason=''){
   if(finished)return
   finished=true;clear();vertical.clear()
   if(touch)el('touchPad').append(el('stick'))
   ui.hidden=true;ui.classList.remove('reading');ui.replaceChildren();reef.dispose()
   g.save();exit(reason||'已回船 · 藏宝图进度已保留')
 }
 function resume(){
   clear();paused=false;ui.classList.remove('reading');el('diveSheet').hidden=true
   el('world').focus({preventScroll:true})
 }
 function pause(win=false){
   if(paused)return
   clear();vertical.clear();paused=true;ui.classList.add('reading')
   const sheet=el('diveSheet')
   sheet.hidden=false
   sheet.innerHTML=`<article><figure>${treasureMap(index,d.mask)}</figure><section>
   <small>${d.site.name} · ${win?'寻宝成功':'氧气 '+Math.ceil(d.air)+' 秒'}</small>
   <h2>${win?d.site.prize+'  +'+d.site.reward+' 贝币':'藏宝图　'+countPages(d.mask)+' / 3'}</h2>
   <p>${d.done?d.site.note:d.mask===7?d.site.clue:directions+'。'+(touch?'点声呐':'按 E')+'对准图页，游近后拾取。绿色十字能补氧。'}</p>
   <div><button id="diveResume">${win?'继续探索':'继续潜水'}</button><button id="toBoat">${win?'带回船上':'返回船上'}</button></div></section></article>`
   if(win){
      const reward=sheet.querySelector('section')
      reward.classList.add('t-stagger')
      reward.querySelector('h2').classList.add('t-stagger-line')
      reward.querySelector('p').classList.add('t-stagger-line','t-stagger-line--2')
      reveal(reward)
   }
   el('toBoat').onclick=()=>stop()
   el('diveResume').onclick=resume
   el('diveResume').focus({preventScroll:true})
 }
 // The three stamps are the combination. Reading the inscription pauses the oxygen timer.
 function unlock(){
   pause()
   const sheet=el('diveSheet'),order=[[1,0,2],[2,1,0],[0,2,1]][index]
   const seals=[['灯塔','lighthouse'],['贝壳','shell'],['帆船','boat']]
   const clue=['海螺先响，塔灯随后亮起，最后一艘船离港。','船先搁浅，贝壳爬满甲板，塔灯最后熄灭。','第一束光从塔上照来，小船跟着光走，最后只剩一枚贝壳。'][index]
   let step=0
   sheet.innerHTML='<article class="lock"><section><small>宝箱 · 依照刻字顺序点亮三枚印章</small><h2>铜锁上的旧刻字</h2><p>'+clue+'</p><div>'+
    seals.map(([name,k],j)=>'<button data-seal="'+j+'">'+icon(k)+name+'</button>').join('')+'</div><button id="later">再等等</button><output id="combination">0 / 3</output></section></article>'
   el('later').onclick=resume
   for(const seal of sheet.querySelectorAll('[data-seal]'))seal.onclick=()=>{
     if(+seal.dataset.seal!==order[step]){
       step=0
       for(const b of sheet.querySelectorAll('[data-seal]'))b.disabled=false
       set('combination','顺序不对，再试一次')
       snd.play('splash');return
     }
     seal.disabled=true;set('combination',++step+' / 3');snd.play('find')
     if(step===3){resume();action(true)}
   }
   sheet.querySelector('button').focus({preventScroll:true})
 }
 function action(unlocked=false){
   if(paused)return
   const o=d.target()
   if(o?.id===3&&d.range(o)<=3.25&&unlocked!==true){unlock();return}
   const result=d.use()
   if(result==='return'){stop();return}
   if(result==='sonar'){snd.play('ui');hint(touch?'向上推摇杆，游向金光':'按住 W 游向金光',2);return}
   g.save();snd.play(result==='treasure'?'beacon':'find')
   if(result==='treasure'){pause(true);return}
   d.burst=d.time;d.origin=o
   hint(d.mask===7?d.site.clue:'图页入手 · '+countPages(d.mask)+' / 3　'+(touch?'点声呐找下一页':'按 E 找下一页'),3)
 }
 function lamp(){
   if(!el('lamp'))return
   d.lamp=!d.lamp;el('lamp').setAttribute('aria-pressed',String(d.lamp))
 }
 if(el('lamp')){el('lamp').onclick=lamp;el('lamp').setAttribute('aria-pressed','true')}
 el('surface').onclick=()=>stop()
 el('diveLog').onclick=el('divePause').onclick=()=>pause()
 el('searchReef').onclick=()=>action()
 for(const id of ['rise','sink']){
    const b=el(id)
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);vertical.set(e.pointerId,id==='rise'?1:-1)}
    b.onpointerup=b.onlostpointercapture=b.onpointercancel=e=>vertical.delete(e.pointerId)
 }
 function frame(dt,ctrl){
   if(!paused){
      const event=d.tick(dt,{...ctrl,vertical:clamp(+ctrl.jump-Number(ctrl.shift)+[...vertical.values()].reduce((a,b)=>a+b,0),-1,1)})
      if(event==='empty'){stop('氧气用尽，已安全回船。图页仍在。');return}
      if(event==='low')hint('氧气不足！游向绿色十字或回船',5)
      if(event==='air'){snd.play('find');hint('补充氧气 · '+Math.ceil(d.air)+' 秒',2)}
      el('airMeter').classList.toggle('low',d.air<16)
      set('airNum','氧气 '+Math.ceil(d.air)+' s')
      el('airMeter').querySelector('em').style.transform='scaleX('+d.air/d.full+')'
      set('depthNum',(-d.p.y).toFixed(1)+' m')
      set('diveGoal',d.done?'宝箱已开启':d.mask===7?'寻找宝箱':'图页 '+countPages(d.mask)+' / 3')
      el('belowHint').hidden=d.time>until
      if(d.time>2&&el('splashName').classList.contains('is-shown')){
         el('splashName').classList.replace('is-shown','is-hiding')
      }
      const o=d.target(),near=o&&d.range(o)<=3.25
      const label=d.done?'回船':near?o.id===3?'开箱':'拾取':'声呐'
      if(last!==label){
         last=label;el('searchReef').innerHTML=icon(d.done?'boat':near?o.id===3?'chest':'mail':'sonar')+'<b>'+label+(touch?'':' E')+'</b>'
      }
      const mark=el('sonarMark')
      mark.hidden=!o||near
      if(!mark.hidden){
        const angle=wrap(Math.atan2(o.x-d.p.x,d.p.z-o.z)-d.yaw)
        const pitch=Math.atan2(d.p.y-o.y,dist(d.p,o))-d.pitch
        const x=clamp(angle*46,-39,39),y=clamp(pitch*55,-21,18)
        mark.style.left=(50+x)+'%';mark.style.top=(50+y)+'%'
        mark.classList.toggle('ping',d.time<d.ping)
        mark.querySelector('b').textContent=(Math.abs(angle)>1.1?(angle<0?'向左 ':'向右 '):'')+Math.ceil(d.range(o))+' m'
      }
   }
   reef.render(viewport.width,viewport.height)
   snd.tick(d.time,0,'swim',true)
 }
 return {frame,pause,clear:()=>vertical.clear(),get active(){return !paused},
    look(dx,dy){if(!paused){d.yaw=wrap(d.yaw+dx);d.pitch=clamp(d.pitch+dy,-1.3,1.46)}},
    key(k){
      if(k==='Escape'){if(paused)resume();else pause();return}
      if(paused)return
      if(k==='KeyE')action()
      if(k==='KeyL')lamp()
      if(k==='KeyR')stop()
      if(k==='KeyM')pause()
    }}
}
