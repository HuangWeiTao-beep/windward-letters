import {islands,residents,bottles,dist,clamp} from './world.js'
import {reefs} from './diving.js'
import {art,portrait} from './lifeArt.js'
import {neighbors} from './neighbors.js'
import {stationAction,plotLabel,taskKey,growTime,storyIndex,sealNames,usable,friendship} from './life.js'
import {beds,stations,guest,yard,crops,goods,nice,weather,fishCount,quantity,recipes,enough,upgrades,ready,rate,rainy,fair,stampCount,stampReady,request,special,sellPrice,likes,favorite} from './homestead.js'
import {icon} from './icons.js'
import {describePost,unread,parcelSize} from './postcards.js'
import {cookGame} from './kitchen.js'
const el=id=>document.getElementById(id),hidden=(k,v)=>el(k).hidden=v
const button=(act,txt,kind='',off=false,pressed)=>'<button id="lf-'+act+'" data-life="'+act+'" class="lb '+kind+'" '+(pressed==null?'':'aria-pressed="'+pressed+'" ')+(off?'disabled':'')+'>'+txt+'</button>'
const cash=amount=>'<span class="money">'+art('coin')+amount+'</span>'
const small=(a,b)=>'<span class="lc"><b>'+a+'</b><small>'+b+'</small></span>'
const token=k=>'<span class="token">'+art(k)+'</span>'
const head=(line,n='')=>'<div class="lifeHead"><b>'+line+'</b><small>'+n+'</small></div>'
const note=txt=>'<p class="lifeNote">'+txt+'</p>'
const row=(k,txt,sub,action='')=>'<div class="lifeRow">'+token(k)+small(txt,sub)+action+'</div>'
const pair=(...v)=>'<div class="lpair">'+v.join('')+'</div>'
const orderLabel=(l,i)=>{const a=request(l,i);return nice(a.key)+' × '+a.num}
const needList=(l,need)=>Object.entries(need).map(([k,n])=>'<span class="ingredient '+(quantity(l,k)<n?'short':'')+'">'+art(k)+nice(k)+' '+quantity(l,k)+'/'+n+'</span>').join('')
const hearts=f=>'<span class="hearts" aria-label="情谊 '+f.xp+' / 100">'+Array.from({length:5},(_,k)=>'<i>'+art('heart')+'<i style="clip-path:inset(0 '+clamp(100-5*(f.xp-20*k),0,100)+'% 0 0)">'+art('heart')+'</i></i>').join('')+'<small>'+f.xp+'/100</small></span>'
const places=['field','shop','stove','hen','rest','bell']
const tabNames={farm:'小院',bag:'行囊',friends:'岛民',book:'心愿'}
const opts=(list,sel)=>'<nav class="tabs">'+Object.entries(list).map(([k,v])=>button('tab-'+k,v,'',false,sel===k)).join('')+'</nav>'
const count=(l,k)=>l.plots.filter(k).length
const guide=l=>!l.home?'阿梨在晴帆港给你留了九块菜地和一袋种子。':
 !l.harvest?(l.plots.some(ready)?'第一茬熟了，去亮起的菜畦采收。':l.plots.some(b=>b.wet)?'浇过水的作物会自己长。去鸡舍捡枚蛋吧。':'走近菜畦，翻土、播种，再浇一次水。'):
 !l.friends[0].seal?'请阿梨来喝茶。送一颗雪团萝卜，听听阿梨的心事。':stampCount(l)<3?'请不同岛上的朋友来喝茶，集齐三枚邮戳就能办风灯夜。':!l.festival?'风灯扎好了。叫上朋友，今晚在小院放风灯！':'在行囊里标记采集点，出海找食材，回来做一顿大餐。'
const when=(l,k)=>k==='field'?count(l,ready)+' 块成熟 · '+count(l,b=>b.seed>=0&&!b.wet)+' 块待浇水':
 k==='hen'?l.chicken!==l.day?'栗子在等你':l.fed!==l.day?'可再喂一把麦子':'今天喂过了':
 k==='rest'?'回家睡觉 · '+weather(l.day+1):k==='shop'?fair(l)?'全场收购价提高 50%':'种子 · 卖货 · 扩建':k==='bell'?residents[l.visit]?.name+'在等你' :k==='stove'?'六道岛上料理':'邀请朋友喝茶'
function agenda(l){
 const i=l.quest
 return i===-1?'':row(request(l,i).key,residents[i].name+'想要 '+orderLabel(l,i),'今天睡前送达 · '+quantity(l,request(l,i).key)+' 份在包里',button('locate-'+i,'找人','gold'))
}
function mailbox(l,selected){
 const post=l.post[selected]
 if(post&&post.day<=l.day){
    const [title,body,key]=describePost(post),name=residents[post.i].name
    return '<article class="postcard"><div>'+portrait(post.i)+'<span>第 '+post.day+' 天 · '+islands[post.i].name+'</span></div><h3>'+title+'</h3><div class="letterBody">'+body+'</div><div class="written">—— '+name+'</div></article>'+
    row(key,nice(key)+' × '+parcelSize(post),post.opened?'已经收进行囊':'和信一起寄来的小礼物',post.opened?icon('check'):button('read-'+selected,'收下礼物','gold'))+button('letters','返回信箱','full')
 }
 const ordered=l.post.map((o,index)=>({...o,index})).filter(o=>o.day<=l.day).sort((a,b)=>Number(a.opened)-Number(b.opened)||b.day-a.day)
 return head('远方的朋友',ordered.length+' / 27 封回信')+note('每位朋友达到一颗、三颗、五颗心时，隔天会寄来一封信。礼物可以留到以后再领，信也能反复读。')+
 (ordered.length?ordered.map(o=>row('post',describePost(o)[0],residents[o.i].name+' · 第 '+o.day+' 天',button('postcard-'+o.index,o.opened?'重读':'拆信',o.opened?'':'gold'))).join(''):row('post','信箱里还没有信','和朋友聊聊天，送一份对方喜欢的礼物吧。'))+
 (ordered.length<l.post.length?note('有 '+(l.post.length-ordered.length)+' 封信在路上，明早送到。'):'')+
 button('tab-friends','看看朋友们','full')
}
function farm(l){
 let n=stampCount(l)
 const compact=document.body.classList.contains('wideTouch')
 return (compact?'':'<section class="farmBanner">'+art(rainy(l)?'rain':'yard')+'<div><strong>第 '+l.day+' 天 · '+weather(l.day)+'</strong><p>'+guide(l)+'</p></div>'+cash(l.coins)+'</section>')+
 '<div class="destGrid">'+places.map(k=>button('go-'+k,token(k)+small(stations[k].name,k==='bell'&&l.visit===-1?'邀请朋友喝茶':when(l,k))+(k==='field'?'<span class="goTag">前往</span>':icon('next')),k==='field'?'fieldDest':'')).join('')+'</div>'+
 (compact?note(guide(l)):'')+row('post','小院信箱',unread(l)?unread(l)+' 封新信等着你':l.post.some(o=>o.day>l.day)?'有信在路上，明早送到':'一、三、五颗心时会收到朋友的来信',button('go-post','去收信',unread(l)?'gold':''))+
 agenda(l)+head('晴帆港的风灯夜',n+' / 9 枚友谊邮戳')+
 '<div class="seals">'+l.friends.map((f,i)=>'<i class="'+(f.seal?'won':'')+'">'+(f.seal?sealNames[i]:icon('star'))+'</i>').join('')+'</div>'+
 (n>=3?button('party',l.festival?'再放一次风灯':'点亮小院 · 一起放风灯','gold full'):note('和一位岛民达到两颗心，听完心事就能得到邮戳。集齐三枚，点亮一院风灯。'))
}
function seeds(l,brief=false){
 return head('随身种子','点击选择')+'<div class="seedList">'+crops.map((c,i)=>button('seed-'+i,art(c.key)+'<span>'+c.name+'</span><small>'+(usable(l,i)?'× '+l.seeds[i]:'两枚邮戳')+'</small>','',!usable(l,i)||!l.seeds[i],l.pick===i)).join('')+'</div>'+
 (brief?note('如果种子用完了，海风小摊随时补货。')+button('go-shop','去海风小摊','gold full'):'')
}
function harvestMap(a){
 const l=a.l
 return head('去哪里采集','每天清晨重新长出')+['berry','honey','herb','gem'].map(k=>{
    const spots=a.spots.filter(r=>r.key===k&&!l.taken.includes(r.id))
    const nearest=spots.sort((r,s)=>dist(a.g.p,r)-dist(a.g.p,s))[0]
    return row(k,nice(k)+' · 还有 '+spots.length+' 处',nearest?islands[nearest.isle].name+' · '+Math.round(dist(a.g.p,nearest))+' 米':'今天已全部采完',nearest?button('find-'+nearest.id,'标记最近'):'')
 }).join('')
}
function bag(l,a,filter,chosen,log){
 const categories={all:'全部',seed:'种子',catch:'渔获',food:'料理',goods:'物产',sea:'深海'}
 const stuff=crops.filter(c=>l.seeds[c.i]).map(c=>({id:'seed'+c.i,name:c.name+'种子',key:c.key,n:l.seeds[c.i],type:'seed',text:c.detail,action:button('seed-'+c.i,l.pick===c.i?'已装备':'选用种子','gold')}))
 for(const k of Object.keys(goods)){
   if(!l.bag[k])continue
   const cooked=recipes.find(r=>r.key===k)
   stuff.push({id:k,name:nice(k),key:k,n:l.bag[k],type:cooked?'food':k.startsWith('fish')?'catch':'goods',
    text:(cooked?cooked.desc:sourceOf(k))+' 售价 '+sellPrice(l,k)+' 贝币。',action:cooked?button('eat-'+k,'吃掉','gold'):''})
 }
 for(const [j,r] of reefs.entries())if(j<log.cleared){
   stuff.push({id:'sea'+j,name:r.prize,symbol:['sun','fin','boat'][j],n:1,type:'sea',text:r.name+' · '+['下潜时可以开灯。','游速额外提升 1 米每秒。','船帆染成星海蓝。'][j]})
 }
 const items=stuff.filter(v=>filter==='all'||v.type===filter)
 const item=items.find(v=>v.id===chosen)||items[0]
 const image=v=>v.symbol?icon(v.symbol):art(v.key)
 const grade=v=>v.type==='sea'?'珍藏':v.key==='gem'||v.key==='fish7'||v.key==='crop4'||v.type==='food'?'稀有':'日常'
 const buff=recipes.find(r=>r.effect===l.buff.effect&&l.buff.left>0)
 return '<div class="tabs bagTabs">'+Object.entries(categories).map(([k,v])=>button('group-'+k,v,'',false,k===filter)).join('')+'</div>'+
 (item?'<div class="satchel"><div class="slots">'+items.map(v=>button('item-'+v.id,image(v)+'<small>×'+v.n+'</small><span>'+v.name.replace('种子','')+'</span>','slot '+(grade(v)==='日常'?'':'rare'),false,item===v)).join('')+
 '</div><aside>'+image(item)+'<small>'+categories[item.type]+' · '+grade(item)+'</small><b>'+item.name+'</b><p>'+item.text+'</p>'+(item.action||'')+'</aside></div>':
 note(filter==='sea'?'打开深海宝箱后，领航灯、脚蹼和船帆会收藏在这里。':'还没有这类物品。'))+
 (buff?note(nice(buff.key)+'还剩 '+Math.ceil(l.buff.left)+' 秒。'+buff.desc):'')+
 pair(button('go-shop','去小摊卖货'),button('go-stove','去灶台做饭','gold'))+harvestMap(a)
}

function speak(line){
 if(!line||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const words=line.textContent
 line.setAttribute('aria-label',words)
 line.dataset.full=words
 const voice=document.createElement('span')
 voice.setAttribute('aria-hidden','true')
 line.replaceChildren(voice)
 let end=0
 const timer=setInterval(()=>{
   if(!line.isConnected||end>=words.length){clearInterval(timer);return}
   voice.textContent=words.slice(0,++end)
 },32)
 line.onclick=()=>{clearInterval(timer);voice.textContent=words}
}
function board(l){
 return head('今天的心愿','次日更新')+note('一次记下一件心愿。面对面交付，赚贝币、种子和情谊。')+
 residents.map((r,i)=>{
    const a=request(l,i),done=l.friends[i].job===l.day,has=quantity(l,a.key)>=a.num
    return row(a.key,r.name+' · '+orderLabel(l,i),done?'今天的忙已经帮完了':(has?'已备好':'还缺 '+(a.num-quantity(l,a.key))+' 份')+' · 报酬 '+a.coins+' 贝币',done?'':button('locate-'+i,l.quest===i?'去交付':'找岛民',l.quest===i?'gold':''))
 }).join('')+head('小院记录')+note('采收 '+l.harvest+' 份　采集 '+l.foraged+' 份　捡蛋 '+l.eggs+' 枚　料理 '+l.cooked+' 份　心愿 '+l.jobs+' 个')
}
function friends(g){
 const l=g.s.life
 return head('来坐坐吧','每位朋友每天可收一份礼物')+note(l.party.length?'大家一起来放风灯了。点「去见面」找朋友聊聊天，睡一晚后客人就会回家。':'到访过的岛屿，可以邀请岛民来小院喝茶。茶桌只坐一位客人，换人或睡觉后客人就会回家。')+
 residents.map((r,i)=>{
    const f=l.friends[i],guest=g.living.visiting(i),met=g.s.seen.includes(i)||i===0
    return '<div class="residentRow">'+portrait(i)+'<div><b>'+r.name+'</b><small class="address">'+(l.party.includes(i)?'风灯夜':guest?'正在小院':islands[i].name)+'</small>'+hearts(f)+'<p>'+(f.seal?'「'+sealNames[i]+'」邮戳 · ':'')+(met?'喜欢'+likes[i].map(nice).join('、'):'先去岛上走一趟')+'</p></div><span class="residentButtons">'+
    (guest?button('locate-'+i,l.party.includes(i)?'去见面':'茶桌见','gold'):met?button('call-'+i,'邀请喝茶','gold'):'')+button('pin-'+i,'标记位置','bare')+'</span></div>'
 }).join('')
}
function exchange(l,tab){
 const want=special(l)
 let s=opts({buy:'买种子',sell:'卖东西',work:'扩建小院'},tab)+
 '<div class="wallet">'+art('shop')+'<b>今日高价 · '+nice(want)+'</b>'+cash(l.coins)+'</div>'
 if(fair(l))s+=note('今天赶集，所有物品的卖价再提高一半。')
 if(tab==='buy'){
   s+=crops.map((c,i)=>row(c.key,c.name+'　'+c.cost+' 贝币',c.detail+' '+c.time+' 秒 · 有 '+l.seeds[i]+' 袋',
      usable(l,i)?'<div class="shopBuy">'+button('buy-'+i+'-1','买 1','gold',l.coins<c.cost)+button('buy-'+i+'-5','买 5','',l.coins<c.cost*5)+'</div>':'<span class="quiet">未解锁</span>')).join('')
   if(l.coins<3)s+=note('可以捡蛋或采集后卖掉。没钱也没种子时，第二天会收到救急种子。')
   return s+note('一袋种一块地。萝卜和花每块收一份，麦子收两份。番茄能连续摘三次。')+button('go-field','回菜地','full')
 }
 if(tab==='sell'){
   let owned=Object.keys(goods).filter(k=>l.bag[k])
   return s+(owned.length?owned.map(k=>row(k,nice(k)+' × '+l.bag[k],'单价 '+sellPrice(l,k)+' 贝币',button('sell-'+k+'-1','卖 1','gold')+(l.bag[k]>1?button('sell-'+k+'-'+l.bag[k],'全卖'):'') )).join(''):note('暂时没有可卖的东西。去鸡舍捡枚暖壳蛋，或到海边采些野莓。'))+
    pair(button('go-hen','去鸡舍'),button('go-field','回菜地','gold'))
 }
 return s+upgrades.map(u=>row(u.id==='nest'?'hen':u.id==='oven'?'stove':'rain',u.name+' · '+u.price+' 贝币',u.desc+(l.upgrades.includes(u.id)?'':needList(l,u.need)),l.upgrades.includes(u.id)?'已建好':button('upgrade-'+u.id,'建造','gold',l.coins<u.price||!enough(l,u.need)))).join('')+note('红色数字表示食材不足。每个岛都有可采集的植物、蜜巢或晶石。')
}
function stove(l,tab){
  const chef=tab==='chef'
  return opts({quick:'快速烹饪',chef:'亲自掌勺'},tab||'quick')+
  head('现做料理',l.upgrades.includes('oven')?'珊瑚烤炉 · 每锅两份':'每锅一份')+
  note(chef?'每道菜有三次掌勺机会。抓准两次多一份，三次全中再赚 12 贝币。没抓准也能正常出锅。':'做好后到行囊里吃，也可以送给朋友或卖给小摊。用鱼做菜时优先使用银帆鱼。')+
  recipes.map((r,i)=>row(r.key,nice(r.key)+' · '+r.seconds+' 秒'+(chef?'<span class="bestCook" aria-label="最高 '+l.stars[i]+' 星">'+'★'.repeat(l.stars[i])+'☆'.repeat(3-l.stars[i])+'</span>':''),r.desc+needList(l,r.need),button((chef?'chef-':'cook-')+r.key,chef?'掌勺':'做一锅','gold',!enough(l,r.need)))).join('')+
  button('tab-bag','打开行囊','full')
}
function conversation(g,i,view){
 const l=g.s.life,f=l.friends[i],n=neighbors[i],v=residents[i],a=request(l,i),today=l.day,job=f.job===today,asked=l.quest===i
 const q=n[1+storyIndex(l,i)],replied=f.talk===today,likesToday=f.gift===today
 const has=quantity(l,a.key)
 const name=v.name
 let intro='<div class="speaker">'+portrait(i,['given','thanks','returned','complete'].includes(view)||replied)+'<div><small>'+(l.party.includes(i)?'风灯夜':l.visit===i?'风铃茶桌':islands[i].name)+' · 第 '+l.day+' 天</small><strong>'+name+'</strong>'+hearts(f)+'</div></div>'
 const say=t=>'<div class="speech">'+t+'</div>'
 const back=()=>button('reply-'+i,'再聊点别的','full')
   if(i===0&&view==='returned')return intro+say('伞尖上那点光，你看见了吗？原来星星也会生锈，得拿袖口蹭一蹭。')+note('阿梨把小红伞撑在了小院的信箱上。下回再下雨，信就不会湿了。')+back()
   if(i===0&&g.s.sent&&!g.s.returned&&!view)return intro+say('它还记得我？快，念给我听。')+button('returnLetter','把云鲸的回信交给阿梨','gold full')+back()
 if(view==='gifts'){
   let owned=Object.keys(goods).filter(k=>l.bag[k])
   return intro+say(n[0])+head('挑一份礼物','红心表示最喜欢')+(owned.length?'<div class="gifts">'+owned.map(k=>button('give-'+i+'-'+k,art(k)+small(nice(k),'持有 '+l.bag[k])+(favorite(l,i,k)?art('heart'):''),'',likesToday)).join('')+'</div>':note('还没带礼物。去捡枚蛋，或在沙滩边找一找野莓。'))+back()
 }
 if(view==='story'&&stampReady(l,i)){
    const m=n[4]
    return intro+say(m[0])+button('story-'+i+'-0',m[1],'answer')+button('story-'+i+'-1',m[3],'answer')+back()
 }
 if(view==='thanks'&&f.seal)return intro+say(n[4][2+2*f.memory])+head('友谊邮戳 · '+sealNames[i],stampCount(l)+' / 9')+note('收到 36 贝币和两袋'+(stampCount(l)<2?'晚霞花':'星铃瓜')+'种子。'+(stampCount(l)===2?'小摊从今天起出售星铃瓜。':stampCount(l)===3?'现在可以在小院里放风灯了！':''))+back()
 if(view==='hint')return intro+say(v.line)+say(v.hint)+(g.s.mail.includes(i)?'':button('bottle-'+i,'标记这座岛的漂流瓶','full'))+back()
 let words=(f.seal?n[5][f.memory]+' ':'')+(replied?q[f.choice*2+2]:q[0])
 if(view==='given'&&likesToday){
    const k=Object.keys(goods)[f.last]
    words=favorite(l,i,k)?'你还记得我喜欢'+nice(k)+'！'+n[0]:'谢谢你带来的'+nice(k)+'，我把它收好了。'
 }
 if(view==='complete'&&job)words='这就够了。谢谢你还记得我的事。给，带点种子回去吧！'
 let body=intro+say(words)
 if(!replied&&(view==='given'||view==='complete'))body+=say(q[0])
 if(!replied)body+=pair(button('chat-'+i+'-0',q[1],'answer'),button('chat-'+i+'-1',q[3],'answer'))
 if(stampReady(l,i))body+=button('heart-'+i,art('heart')+'有件心事，想单独说给你听','gold full')
 body+=pair(button('gifts-'+i,likesToday?'今天已送礼':'送份礼物','',likesToday),button('hint-'+i,'打听岛上的事'))
 body+=head('今日心愿',job?'已完成':asked?'已记下 · 当天有效':'睡前送达')+
 row(a.key,orderLabel(l,i),'有 '+has+' 份 · '+a.coins+' 贝币和两袋种子',job?icon('check'):asked?button('deliver-'+i,'交给对方','gold',has<a.num):button('accept-'+i,l.quest===-1?'接下':'换成这件','gold'))
 if(!job&&has<a.num)body+=note(sourceOf(a.key))
 if(f.seal)body+=note('友谊邮戳「'+sealNames[i]+'」已收入小院。')
 return body+button('bye','回头见','bare full')
}
function sourceOf(k){
 if(k==='egg')return '小院的栗子每早都会下蛋。'
 if(k==='fish')return '回船后抛竿，哪种鱼都行。'
 if(k.startsWith('crop'))return '在海风小摊买种子，回菜地播种。'
 if(recipes.some(r=>r.key===k))return '到小院的户外灶台查看食材和做法。'
 return '找小地图上的浅绿色圆点，走近后采集。'
}

const nameOf={farm:'海岛生活',bag:'海岛生活',friends:'海岛生活',book:'海岛生活',shop:'海风小摊',stove:'户外灶台',bell:'风铃茶桌',hen:'栗子的鸡舍',hammock:'帆布吊床',seeds:'选择种子',talk:'见面聊聊',party:'风灯夜',post:'小院信箱'}
export function makeUi(get,leave,open,toast){
 let filter='all',chosen='',page='farm',person=-1,view='',lastKey=''
 function go(k){
    const g=get()
    leave(()=>g.living.to(k))
 }
 function display(what,i=-1,stage=''){
    page=what;person=i;view=stage|| (what==='shop'?'buy':'')
    redraw()
 }
 function redraw(stay=false){
    const g=get(),a=g.living,l=a.l,root=el('body')
    let scroll=stay?root.scrollTop:0
    el('panel').className='lifePanel'+(page==='talk'||page==='hammock'||page==='hen'||page==='post'||page==='party'?' personal':'')
    el('panelIcon').innerHTML=icon(({shop:'store',stove:'pot',post:'mail',talk:'chat',bell:'chat',party:'star',seeds:'sprout'})[page]||'house')
    el('panelTitle').textContent=nameOf[page]||'海岛生活'
    const section=Object.hasOwn(tabNames,page)
    const tabs=el('lifeTabs')
    const symbols={farm:'house',bag:'bag',friends:'chat',book:'mail'}
    el('panel').classList.toggle('folio',section)
    el('folioMeta').innerHTML=section?'<b>晴帆港</b><small>第 '+l.day+' 天 · '+weather(l.day)+'</small>'+cash(l.coins):''
    tabs.innerHTML=section?Object.entries(tabNames).map(([key,title])=>button('tab-'+key,icon(symbols[key])+title,'',false,key===page)).join(''):''
    for(const btn of tabs.querySelectorAll('button'))btn.onclick=()=>route(btn.dataset.life)
    let s=''
    if(page==='farm')s+=farm(l)
    if(page==='post')s+=mailbox(l,person)
    if(page==='friends'||page==='bell')s+=(page==='bell'&&l.visit>=0?button('sendHome','送'+residents[l.visit].name+'回家','full'):'')+friends(g)
    if(page==='book')s+=board(l)
    if(page==='bag')s+=bag(l,a,filter,chosen,g.s.dive)
    if(page==='seeds')s+=seeds(l,true)
    if(page==='talk')s+=conversation(g,person,view)
    if(page==='shop')s+=exchange(l,view)
    if(page==='stove')s+=stove(l,view)
    if(page==='hen'){
       const done=l.fed===l.day
       s+=row('hen','栗子 · 累计捡蛋 '+l.eggs+' 枚',done?'它把脑袋埋在翅膀底下，睡着了。':'它歪着头，轻轻啄了啄你的鞋尖。')+
       (done?note('今天已经喂过栗子了，明天再来吧。'):row('crop1','喂一把麦子','额外收获一个暖壳蛋。现有 '+l.bag.crop1+' 份。',button('feed','喂食','gold',!l.bag.crop1)))+button('go-field','去菜地看看','full')
    }
    if(page==='hammock'){
       const day=g.s.hour>=6&&g.s.hour<18
       s+=row('rest',day?'听着海浪打个盹':'夜里海风凉，回屋睡吧',day?'歇一小时，浇过水的作物会继续生长。当天的心愿和来客都会保留。':'吊床只在白天用。海风小屋就在鸡舍后面，进去睡个好觉。')+
          pair(day?button('nap','小憩一小时'):button('bye','再逛逛'),button('go-rest','回海风小屋','gold'))
    }
    if(page==='party')s+=row('bell','点亮小院的风灯',l.festival?'再看一次风灯升起来。':'三位朋友帮你把灯都扎好了。还有 150 贝币和 5 袋星铃瓜种子等着你。')+note('送过邮戳的朋友会来小院聚会，直到明早。之后每晚港口都会亮起风灯。')+pair(button('bye','等等再去'),button('celebrate','一起放风灯','gold'))
    root.innerHTML='<div class="lifePage">'+s+'</div>'
    if(page==='talk'){
       const portrait=root.querySelector('.speaker'),lines=document.createElement('div')
       lines.className='lines'
       while(portrait.nextSibling)lines.append(portrait.nextSibling)
       portrait.after(lines)
       speak(lines.querySelector('.speech'))
    }
    root.scrollTop=scroll
    for(const btn of root.querySelectorAll('[data-life]'))btn.onclick=()=>route(btn.dataset.life)
 }
 function route(id){
    const g=get(),a=g.living,l=a.l,[op,value,x]=id.split('-'),i=Number(value)
    const run=(k,arg,extra)=>{
      const result=a.do(k,arg,extra)
      if(!result){toast('条件还没满足，先看看需要什么。');return false}
      if(typeof result==='string'&&k!=='call')toast(result)
      return true
    }
    el('lifeReply').hidden=true
    if(op==='returnLetter'&&person===0&&g.s.sent&&!g.s.returned){
       g.s.returned=true;g.save();g.emit('sound','beacon')
       display('talk',0,'returned');return
    }
    if(op==='group'){filter=value;chosen='';redraw();return}
    if(op==='item'){chosen=value;redraw(true);return}
    if(op==='bye'){leave();return}
    if(op==='tab'){
       if(['buy','sell','work'].includes(value))display('shop',-1,value)
       else if(['quick','chef'].includes(value))display('stove',-1,value)
       else display(value)
       return
    }
    if(op==='go'){go(value);return}
    if(op==='postcard'){display('post',i);return}
    if(op==='letters'){display('post');return}
    if(op==='read'){if(run('read',i))redraw(true);return}
    if(op==='find'){
       const target=a.spots.find(o=>o.id===i&&!l.taken.includes(i))
       if(target)leave(()=>a.track(target,'forage'))
       return
    }
    if(op==='seed'){a.select(i);if(page==='seeds')leave();else redraw(true);return}
    if(op==='chef'){
       const r=recipes.find(v=>v.key===value)
       if(!r||!a.near('stove')||!enough(l,r.need))return
       el('panel').className='lifePanel personal'
       el('panelTitle').textContent='亲自掌勺'
       el('body').scrollTop=0
       const mount=el('body').firstElementChild
       const back=()=>display('stove',-1,'chef')
       cookGame(a,value,mount,score=>{
         const result=a.do('cook',value,score)
         if(!result){back();return}
         const txt=score===3?'火候正好！多做了一份，还得到 12 贝币。':score===2?'两次恰到好处，多做了一份！':'香气扑鼻，刚做好的料理已收入行囊。'
         const amount=(l.upgrades.includes('oven')?2:1)+(score>=2?1:0)
         mount.innerHTML='<div class="chefFinish">'+art(value)+'<div class="chefStars">'+'★'.repeat(score)+'☆'.repeat(3-score)+'</div><strong>'+nice(value)+' × '+amount+'</strong></div>'+note(txt)+pair(button('tab-chef','再做一道'),button('tab-bag','打开行囊','gold'))
         for(const b of mount.querySelectorAll('button'))b.onclick=()=>route(b.dataset.life)
       },back)
       return
    }
    if(op==='party'){display('party');return}
    if(op==='call'){
       if(!a.local())a.to('bell')
       if(run('call',i))leave(()=>g.message(residents[i].name+'应邀来喝茶了。'))
       return
    }
    if(op==='locate'){
       if(a.beside(i))display('talk',i)
       else if(a.visiting(i))leave(()=>a.visitSpot(i))
       else if(i===0||g.s.seen.includes(i)){
          if(!a.local())a.to('bell')
          if(run('call',i))leave(()=>g.message(residents[i].name+'应邀来喝茶了。'))
       }else leave(()=>a.track(a.people[i]))
       return
    }
    if(op==='sendHome'){if(run(op))redraw();return}
    if(op==='pin'){leave(()=>a.track(a.people[i]));return}
    if(op==='bottle'){
       const r=bottles[i]
       leave(()=>g.mark({...r,kind:'mail',name:islands[i].name+' · 瓶中信',y:r.y+2.8}));return
    }
    if(['gifts','hint','reply','heart'].includes(op)){display('talk',i,op==='heart'?'story':op);return}
    if(['give','chat','story','accept','deliver'].includes(op)){
       if(run(op,i,op==='give'?x:+x))display('talk',i,({give:'given',deliver:'complete',story:'thanks'})[op]||'')
       return
    }
    if(op==='nap'||op==='celebrate'){if(run(op))leave();return}
    if(run(op,op==='buy'?i:value,+x))redraw(true)
 }
 function bind(){
    el('startYard').innerHTML=icon('house')+'<b>去小院</b>'
    el('lifeOpen').onclick=()=>open('farm')
    el('lifeGo').onclick=()=>get().living.to()
    el('seedBar').innerHTML=crops.map(c=>'<button id="seed-'+c.i+'" aria-label="'+c.name+'种子" title="'+c.name+'">'+art(c.key)+'<i></i><kbd>'+(c.i+1)+'</kbd></button>').join('')
    el('seedBar').insertAdjacentHTML('beforeend','<button id="toHouse" title="回海风小屋" aria-label="回家，进入海风小屋">'+art('rest')+'<span>回家</span></button>')
    el('toHouse').onclick=()=>{
       const a=get().living
       if(!a.local())return
       a.to('rest');a.station('rest')
    }
    for(let [j] of crops.entries())el('seed-'+j).onclick=()=>choose(j)
 }
 function choose(i){
   const g=get(),l=g.s.life
   if(!g.living.local())return
   if(!usable(l,i)){toast('集齐两枚友谊邮戳，解锁星铃瓜。');return}
   if(!l.seeds[i]){toast(crops[i].name+'种子用完了，去海风小摊补货吧。');return}
   g.living.select(i);lastKey='';g.message('已选中'+crops[i].name+' · '+crops[i].time+' 秒长成',1.5)
 }
 function hud(touch){
   const g=get(),a=g.living,l=a.l,local=a.local(),v=g.action
   const key=[l.day,l.coins,l.pick,l.seeds.join(','),stampCount(l),touch,local,!!g.route,!!g.fishing,unread(l),l.buff.effect,Math.ceil(l.buff.left),l.quest].join('/')
   if(lastKey!==key){
      lastKey=key
      document.body.classList.toggle('inYard',local)
      hidden('lifeBar',!!g.fishing||!!g.route)
      el('lifeGo').innerHTML=icon(local?'sprout':'house')+(local?'菜地':'小院')+' <kbd>G</kbd>'
      el('lifeGo').title=local?'回到菜地 (G)':'回到小院 (G)'
      el('lifeOpen').innerHTML=icon('bag')+(unread(l)?'<i class="newMail" title="有新信">'+unread(l)+'</i>':'')+'<span class="bagLabel">行囊</span><span class="dayLabel">第 '+l.day+' 天<span> · '+weather(l.day)+'</span></span>'+cash(l.coins)+(touch?'':'<kbd>B</kbd>')
      hidden('seedBar',!local)
      for(let [i,b] of l.seeds.entries()){
         const btn=el('seed-'+i)
         btn.querySelector('i').textContent=usable(l,i)?b:'锁'
         btn.className=(l.pick===i?'equipped ':'')+(usable(l,i)&&b?'':'empty')
         btn.setAttribute('aria-pressed',String(i===l.pick))
      }
      const boost=recipes.find(r=>r.effect===l.buff.effect&&l.buff.left>0)
      const info=(boost?nice(boost.key)+' '+Math.ceil(l.buff.left)+'s':'')+(l.quest!==-1? (boost?'　':'')+residents[l.quest].name+' · '+orderLabel(l,l.quest):'')
      el('lifeHint').textContent=info
      hidden('lifeHint',!info||g.fishing||g.route)
   }
   if(local){
     const msg=el('cropHint')
     const label=v?.key==='plot'?plotLabel(l,l.plots[v.id]):crops[l.pick].name+'种子'
     if(msg.textContent!==label)msg.textContent=label
   }
 }
 return {display,bind,choose,hud}
}
