import {islands} from './world.js'
import {icon} from './icons.js'
import {portrait} from './lifeArt.js'

// The five lines on the back of the envelope can be uncovered in any order.
export const traces=[
 '邮局的旧戳底下，露出一行铅笔字。「阿梨，七岁。」',
 '一片干花粘在纸缝里。花瓣底下画着鲸，背上撑了把小红伞。',
 '「雪落进你的鼻孔里，会不会打喷嚏？」旁边画了好大一个圈。',
 '晚霞照透了信封。纸背上有一座歪歪扭扭的灯塔，窗里站着两个小人。',
 '「要是找不到我家，就数灯。第五盏亮的时候，我会在门口等你。」'
]
export const landfalls=[
 '码头上晾着一长排信封。风一吹，邮戳挨个儿翻了个面。',
 '一朵樱花落在邮包上，和信封里夹的那朵一样大。',
 '雪地里有一块影子，正逆着风往山上游。',
 '穿过石拱，留意岩壁上那一抹红。',
 '水边的小灯一亮一灭。有人在提着灯等船。',
 '风车停了一架。仔细听，草丛里还有铃铛响。',
 '断柱下面，一只玻璃瓶滚来滚去。',
 '有风穿过鲸骨，吹出一声很低的长音。',
 '水帘后面，偶尔闪过一点玻璃的蓝光。'
]
export const reply='阿梨，你的伞还在我这儿。伞尖上那颗小铜珠掉了，我拿一颗星星给你补上了。\n\n小邮差，把伞也带回去吧。替我告诉她，灯一亮，我就认得回去的路了。'
const beats=[
 ['晴帆港  ·  退信','这封信又退回来了。雨把地址洇得只剩两个字。','谁寄的？'],
 ['邮差阿梨','我七岁那年，借给一条鲸一把小红伞。那天雨大，我怕它淋湿。','后来呢？'],
 ['邮差阿梨','我搬了家，它还认得路吗？劳驾你，把岛上的五盏灯点起来。','接下这封信']
]
export function opening(){
 const el=id=>document.getElementById(id)
 const root=el('opening'),next=el('nextBeat'),skip=el('skipStory')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let index=0,elapsed=0,onFinish=null
 function page(){
   const [by,line,action]=beats[index]
   el('byline').textContent=by
   el('storyText').textContent=line
   next.querySelector('b').textContent=action
   el('letterFront').hidden=index!==0
   el('author').hidden=index===0
   el('beatMarks').innerHTML=beats.map((_,i)=>'<i class="'+(i===index?'now':'')+'"></i>').join('')
   const caption=el('caption')
   caption.classList.remove('is-shown')
   void caption.offsetHeight
   caption.classList.add('is-shown')
   elapsed=0
 }
 function end(){
   if(!onFinish)return
   const done=onFinish
   onFinish=null;root.hidden=true;done()
 }
 function advance(){
   if(!onFinish)return
   if(index===beats.length-1)end()
   else {index++;page()}
 }
 el('author').innerHTML=portrait(0)
 next.onclick=advance;skip.onclick=end
 return {
   start(finish,replay){
     onFinish=finish;index=0
     root.hidden=false
     next.querySelector('span').innerHTML=icon('next')
     skip.textContent=replay?'返回手记':'跳过'
     page();next.focus({preventScroll:true})
   },
   key(e){
     if(e.code==='Tab'){
        e.preventDefault()
        ;(document.activeElement===next?skip:next).focus()
        return true
     }
     if(e.code==='Space'||e.code==='Enter')return true
     if(e.repeat)return true
     end()
     return e.code==='Escape'
   },
   tick(dt){
     elapsed+=dt
     if(elapsed>=6.8&&!reduced.matches)advance()
     return {index,progress:reduced.matches?.5:Math.min(elapsed/6.8,1)}
   }
 }
}
export function logbook(s){
 const collected=s.lit.length
 const lines=islands.slice(0,5).map(({id,name})=>{
   const got=s.lit.includes(id)
   return '<div class="trace '+(got?'found':'')+'"><span>'+icon(got?'lighthouse':'pin')+name+'</span>'+
     (got?'<p>'+traces[id]+'</p>':'<button class="flat" id="trace'+id+'">标记灯塔 '+icon('next')+'</button>')+'</div>'
 }).join('')
 const end=s.sent?'<article class="letter"><span class="post">'+icon('whale')+'云鲸的回信</span><p>'+reply+'</p></article>'+
   (s.returned?'<p class="homecoming">阿梨把小红伞撑在了小院的信箱上。</p>':'<button id="findAli" class="primary">'+icon('pin')+'把回信捎给阿梨</button>'):''
 return '<div class="stack"><div class="letterHead"><div><small>晴帆港邮局　·　'+collected+' / 5</small><h3>寄往天上的信</h3></div><button id="replay" class="flat">'+icon('back')+'重看序章</button></div>'+
 '<p>把信封举到灯光下，雨水泡花的字迹会重新显出来。</p>'+lines+end+'</div>'
}
