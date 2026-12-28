import {art} from './lifeArt.js'
import {recipes,nice,enough} from './homestead.js'

const directions={
 bun:['摊开面糊','给蛋饼翻面','盛进盘子'],
 soup:['下鱼片','调成小火','撒葱花'],
 tea:['温茶壶','投入花瓣','倒茶'],
 jam:['压碎野莓','拌入蜂蜜','收汁'],
 pizza:['铺番茄','转动烤盘','撒上香草'],
 bento:['煎鱼','卷蛋','盖上饭盒']
}
// No ingredients leave the bag until the last timed input. A closed panel cancels the round.
export function cookGame(living,key,mount,done,back){
 const r=recipes.find(v=>v.key===key),{l,g}=living
 if(!r||!living.near('stove')||!enough(l,r.need))return
 const glyph=art(key),steps=directions[key]
 mount.innerHTML='<div class="chefStage"><div class="chefDish"><i></i><i></i><i></i>'+glyph+'</div>'+
 '<div><strong>'+nice(key)+'</strong><div class="chefStars" aria-label="三次掌勺机会"><b>☆</b><b>☆</b><b>☆</b></div></div></div>'+
 '<p id="chefHelp" aria-live="polite"></p>'+
 '<div id="chefTrack"><span></span><i></i></div>'+
 '<button class="lb gold full" id="lf-flip"></button>'+
 '<button class="lb bare full" id="lf-quit">先不做了，保留食材</button>'
 const btn=mount.querySelector('#lf-flip'),quit=mount.querySelector('#lf-quit')
 const track=mount.querySelector('#chefTrack'),hint=mount.querySelector('#chefHelp')
 const pointer=track.querySelector('i'),zone=track.querySelector('span')
 const marks=mount.querySelectorAll('.chefStars b')
 const index=recipes.indexOf(r)
 let start=0,turn=0,score=0,position=0,center=0,radius=0,elapsed=0
 function next(now,msg){
    start=now;elapsed=0
    center=[.6,.31,.72,.43,.67,.36][(turn+index)%6]
    radius=[.185,.16,.14][turn]
    zone.style.left=(center-radius)*100+'%'
    zone.style.width=radius*200+'%'
    hint.textContent=msg+'指针进入绿色区域时点下方按钮。'
    btn.textContent=(turn+1)+' / 3　'+steps[turn]
    btn.setAttribute('aria-label',steps[turn])
 }
 const active=()=>btn.isConnected&&!!btn.getClientRects().length
 function draw(now){
    if(!active())return
    elapsed=Math.max(0,now-start)
    const u=(elapsed/[1670,1420,1230][turn])%2
    position=1-Math.abs(1-u)
    pointer.style.left=position*100+'%'
    track.classList.toggle('onTarget',Math.abs(position-center)<=radius)
    requestAnimationFrame(draw)
 }
 quit.onclick=back
 btn.onkeydown=e=>{if(e.repeat)e.preventDefault()}
 btn.onclick=()=>{
    if(!active()||elapsed<180||turn>=3)return
    const hit=Math.abs(position-center)<=radius
    if(hit)score++
    marks[turn].textContent=hit?'★':'·'
    marks[turn].className=hit?'lit':'miss'
    g.emit('sound',hit?'find':'ui')
    turn++
    if(turn===3){done(score);return}
    next(performance.now(),hit?'火候刚好！':'差了一点。')
 }
 next(performance.now(),'')
 btn.focus({preventScroll:true})
 requestAnimationFrame(draw)
}
