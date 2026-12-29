import {islands,residents,dist,bearing,clamp} from './world.js'
import {describePost,unread,parcelSize,remember} from './postcards.js'
import {BODY,HEAD} from './solids.js'
import {newLife,beds,stations,yard,guest,partySpots,isNear,crops,goods,nice,recipes,upgrades,ready,rate,fishCount,consume,quantity,enough,request,stampReady,stampCount,weather,rainy,fair,favorite,sellPrice,tickLife,nextDay} from './homestead.js'
const xp=(f,x)=>f.xp=Math.min(f.xp+x,100)
export const sealNames=['飞信','花伞','极光','夕阳','夜渡','麦田','月牙','海风','山泉']
export const friendship=(l,i)=>Math.floor(l.friends[i].xp/20)
export const storyIndex=(l,i)=>Math.max(0,l.friends[i].chats-(l.friends[i].talk===l.day?1:0))%3
const labels={till:'翻土',sow:'播种',water:'浇水',harvest:'采收'}
export const usable=(l,i)=>i!==4||stampCount(l)>=2
export const taskKey=b=>!b.tilled?'till':b.seed<0?'sow':ready(b)?'harvest':!b.wet?'water':'watch'
export const growTime=(l,b)=>Math.ceil((crops[b.seed].time-b.grow)/(rate(l,'grow')?2:1))
export const plotLabel=(l,b)=>{
 const what=taskKey(b)
 if(what==='till')return '翻土'
 if(what==='sow')return l.seeds[l.pick]?'种'+crops[l.pick].name:'选择种子'
 return (what==='watch'?growTime(l,b)+' 秒 · ':labels[what]+' · ')+crops[b.seed].name
}
export const stationAction=(l,k)=>k==='post'?unread(l)?'收信 · '+unread(l)+' 封新信':'查看小院信箱':k==='hen'?l.chicken!==l.day?'摸摸栗子 · 捡蛋':l.fed!==l.day?'给栗子喂麦子':'看看栗子':k==='rest'?'进屋 · 海风小屋':k==='hammock'?'在吊床上歇一会儿':k==='bell'?l.visit<0?'摇铃邀请岛民':'茶桌 · 查看来客':stations[k].name
export class IslandLife{
 constructor(g,spots=[]){
    this.g=g;this.spots=spots;this.busy=0;this.aim=-1;this.aimTime=0;this.anim=null;this.path=null;this.follow=0
    if(!g.s.life)g.s.life=newLife(g.s)
    this.l=g.s.life;this.people=residents.slice()
    this.guests()
 }
 guests(){
    const {g,l}=this
    const away=new Set(l.party)
    if(l.visit>=0)away.add(l.visit)
    this.people=residents.map((r,i)=>away.has(i)?{...r,...(l.visit===i?guest:partySpots[l.party.indexOf(i)])}:r)
    const w=g.world
    w.away=away
    w.visitors=Array.from(away,i=>({...this.people[i],tag:'visitor',round:true,bottom:yard.y-.16,top:yard.y+2.12,w:.505}))
    w.guestId=l.visit;w.visitor=w.visitors.find(v=>v.id===l.visit)||null
 }
 visiting(i){return this.g.world.away.has(i)}
 visitSpot(i){
   if(this.l.visit===i){this.to('bell');return}
   if(!this.visiting(i))return
   this.to('bell')
   this.tap('pal'+i)
 }
 tick(dt,dawn){
    const {g,l}=this
    this.busy=Math.max(0,this.busy-dt);this.aimTime-=dt
    if(this.anim&&(this.anim.age+=dt)>.61)this.anim=null
    if(this.aimTime<=0||Math.abs(g.speed)>.5)this.aim=-1
    if(this.follow&&!this.path){
       const b=l.plots[this.repeat]
       if(!this.local()||this.aim!==this.repeat||!['sow','water'].includes(taskKey(b)))this.follow=0
       else if(!this.busy){
         this.follow--
         this.farm(this.repeat)
       }
    }
    if(dawn){this.morning();g.save()}
    const ripe=tickLife(l,dt)
    if(ripe>=0&&isNear(g.p)){
       g.emit('sound','find')
       g.emit('spark',{...beds[ripe],y:yard.y+.46})
       if(!g.launch&&g.s.mode==='foot')g.message(crops[l.plots[ripe].seed].name+'熟啦，靠近亮起的菜畦采收。',2.6)
    }
 }
 morning(){
    const {l,g}=this
    const n=nextDay(l)
    this.guests()
    if(g.pin?.kind==='villager')g.pin=null
    this.path=null;this.follow=0
    const day=weather(l.day)
    if(!l.indoors)g.notify('第 '+l.day+' 天 · '+day,'早安，晴帆港',[unread(l)?'信箱有 '+unread(l)+' 封新信。':'',n?n+' 块菜畦熟了。':'',rainy(l)?'雨会浇透菜地。':fair(l)?'赶集了！所有出售价提高一半。':'栗子在鸡舍里等你。'].join(''))
 }
 local(){
    const {p,s}=this.g
    return s.mode==='foot'&&isNear(p)
 }
 near(k){return this.local()&&dist(this.g.p,stations[k])<=3.11}
 beside(i){return this.g.s.mode==='foot'&&dist(this.g.p,this.people[i])<3.8&&Math.abs(this.g.p.y-this.people[i].y)<3.2}
 to(k='field'){
    const {g,l}=this
    if(!Object.hasOwn(stations,k))return
    l.indoors=false
    const [x,z,yaw]=stations[k].land
    g.s.mode='foot';Object.assign(g.p,{x,z,y:g.world.support(x,z,5.13),yaw})
    if(!g.s.seen.includes(0))g.s.seen.push(0)
    g.pin=null;this.path=null;this.follow=0;g.resetMotion();g.pitch=k==='rest'?.115:.55
    if(k==='rest'&&!g.first)g.cam=-.154
    if(g.first&&k==='bell'){
       g.cam=bearing(g.p,l.visit<0?stations.bell:guest)
       g.pitch=l.visit<0?.24:.055
    }
    if(g.first&&k==='shop')g.pitch=.23
    g.zoom=1;this.aim=-1;this.busy=0;this.anim=null
    if(!l.home&&l.visit===-1&&k!=='bell'){l.visit=0;this.guests()}
    l.home=true
    g.updateAction()
    g.emit('clearCard');g.emit('sound','sail');g.emit('spark',g.p);g.save()
    if(k==='field'&&!l.harvest&&!l.plots.some(b=>b.tilled))g.message('点同一块地三次，翻土、播种、浇水。',4.6)
 }
 track(r,type='villager'){
    const {g}=this
    if(type==='villager'&&this.visiting(r.id)){this.visitSpot(r.id);return}
    if(g.fishing)g.cancelFishing()
    g.mark({...r,kind:type,isle:type==='villager'?r.id:r.isle,name:type==='villager'?r.name:nice(r.key)+' · '+islands[r.isle].name,y:r.y+2.46})
 }
 action(){
    const {g,l}=this,p=g.p
    if(g.s.mode!=='foot')return null
    if(this.local()){
       let key='',d=3.08
       for(let k of ['shop','stove','rest','hammock','hen','bell','post']){
          const range=dist(stations[k],p)
          if(range<d){d=range;key=k}
       }
       let id=-1,best=2.89
       for(let b of beds){
          const r=dist(b,p)
          if(r>3.08)continue
          const a=bearing(p,b)-g.cam
          const score=r-.48*Math.cos(a)+(Math.cos(a)<-.28?.73:0)
          if(score<best){best=score;id=b.id}
       }
       if(this.aim>=0&&dist(p,beds[this.aim])<=4.42){id=this.aim;best=0}
       let person=null,range=Math.min(2.97,d+(key==='bell'?.06:-.36),best+.34)
       for(const o of g.world.visitors)if(dist(p,o)<range){person=o;range=dist(p,o)}
       if(person)return {key:'talk',id:person.id,label:'和'+person.name+'聊聊'}
       if(key&&d<=best+.08)return {key:'station',station:key,label:stationAction(l,key)}
       if(id!==-1)return {key:'plot',id,label:plotLabel(l,l.plots[id])}
       if(key)return {key:'station',station:key,label:stationAction(l,key)}
    }
    const spot=this.spots.find(r=>!l.taken.includes(r.id)&&dist(r,p)<2.4&&Math.abs(r.y-p.y)<2.52)
    return spot?{key:'pick',id:spot.id,label:'采集 · '+nice(spot.key)}:null
 }
 // Plan only on a tap. The same collision solver and walking speed apply to guided steps.
 routeTo(dest){
   const {world,p}=this.g
   const pathFree=(a,b)=>{
      const n=Math.ceil(dist(a,b)/.22)
      for(let k=1;k<=n;k++){
         let x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n
         if(world.blocked(x,z,yard.y+.08,HEAD-.08,BODY+.01))return false
      }
      return true
   }
   if(pathFree(p,dest))return [dest]
   const points=[[18.25,34.38],[15.96,34.48],[13.24,33.42],[11.37,33.23],[21.59,34.03],[23.7,33.31],[25.82,33.45],[12.3,42.75],[12.3,37.75],[12.3,32.52],[15.52,42.75],[15.52,37.5],[16.21,32.35],[21.87,32.35],[21.87,37.5],[21.87,42.75],[24.6,42.75],[24.6,37.82],[24.6,32.52]].map(([x,z])=>({x,z}))
   points.push(dest)
   const open=[{at:p,route:[],cost:0}],costs=new Map()
   while(open.length){
      open.sort((a,b)=>b.cost+dist(b.at,dest)-a.cost-dist(a.at,dest))
      const q=open.pop()
      if(q.at===dest)return q.route
      if(q.cost>costs.get(q.at))continue
      for(const to of points){
         let cost=q.cost+dist(q.at,to)
         if(cost>=costs.get(to)||!pathFree(q.at,to))continue
         costs.set(to,cost);open.push({at:to,cost,route:[...q.route,to]})
      }
   }
   return null
 }
 tap(id){
   const {g}=this,plot=Number.isInteger(id)
   const who=plot?-1:id==='visitor'?this.l.visit:id.startsWith('pal')?Number(id.slice(3)):-1
   const target=plot?beds[id]:who>=0&&this.visiting(who)?this.people[who]:stations[id]
   if(!this.local()||!target||id==='visitor'&&this.l.visit<0)return
   if(plot&&this.path?.id===id){this.enqueue(id);return}
   if(plot&&this.aim===id&&this.busy){this.enqueue(id);return}
   this.follow=0
   const close=dist(g.p,target)<(plot?2.6:2.86)
   let steps=close?[]:null
   if(!close&&who>=0){
      for(let j=0;j<16&&!steps;j++){
          const angle=bearing(target,g.p)+Math.ceil(j/2)*(j%2?1:-1)*Math.PI/8
          const pos={x:target.x+2.09*Math.sin(angle),z:target.z-2.09*Math.cos(angle)}
          if(!g.world.blocked(pos.x,pos.z,yard.y+.06,HEAD,BODY+.04))steps=this.routeTo(pos)
      }
   }else if(!close)steps=this.routeTo(plot?target:{x:target.land[0],z:target.land[1]})
   if(!steps){g.message('从小路绕过去，再点一下。',2);return}
   this.path={id,steps,plot,target,who,until:g.t+5}
   this.aim=-1
   if(close&&!this.busy)this.arrive()
 }
 arrive(){
   const {id,plot,target,who}=this.path,g=this.g
   this.path=null;g.speed=0
   if(plot){
      this.aim=id;this.aimTime=5;g.updateAction()
      this.farm(id)
   }else{
      g.p.yaw=bearing(g.p,target)
      if(who>=0){if(this.beside(who))g.emit('talk',who)}
      else this.station(id)
   }
 }
 guide(c){
   const q=this.path
   if(!q)return c
   const {g}=this
   if(!this.local()||c.x||c.z||c.jump||g.t>q.until){
      if(g.t>q.until)g.message('路被挡住了，换个位置再试。',2)
      this.path=null;return c
   }
   const steps=q.steps
   while(steps.length&&dist(g.p,steps[0])<(steps.length===1&&q.plot?1.8:.16))steps.shift()
   if(!steps.length){
      if(!this.busy)this.arrive()
      return c
   }
   const a=bearing(g.p,steps[0])-g.cam
   return {...c,x:Math.sin(a),z:Math.cos(a),shift:false}
 }
 animate(kind,pos){
   const {g}=this
   this.anim={kind,age:0,pos}
   if(dist(g.p,pos)>.21)g.p.yaw=bearing(g.p,pos)
   this.busy=.34
   g.emit('farmFx',{...pos,kind})
   if(kind==='harvest')g.emit('haptic','harvest')
   g.emit('sound',kind==='water'?'splash':kind==='harvest'||kind==='pick'?'find':kind==='sow'?'ui':'hop')
 }
 select(i){
    if(!crops[i]||!usable(this.l,i))return
    this.l.pick=i;this.g.updateAction();this.g.save()
 }
 enqueue(i){
   this.follow=this.repeat===i?Math.min(2,this.follow+1):1
   this.repeat=i
 }
 farm(i){
   const {g,l}=this,b=l.plots[i],pos=beds[i]
   if(!b||!this.local()||dist(g.p,pos)>4.42)return
   const op=taskKey(b),c=crops[b.seed]
   if(this.busy>0){if(this.aim===i&&['sow','water'].includes(op))this.enqueue(i);return}
   this.aim=i;this.aimTime=5
   if(op==='till'){b.tilled=true;g.emit('clearCard')}
   else if(op==='sow'){
      if(!l.seeds[l.pick]||!usable(l,l.pick)){
        this.follow=0;g.emit('life','seeds');return
      }
      b.seed=l.pick;l.seeds[b.seed]--
      b.wet=rainy(l)||l.upgrades.includes('sprinkler')
   }else if(op==='water'){b.wet=true}
   else if(op==='watch'){
      g.message(c.name+'还要 '+growTime(l,b)+' 秒。去摸摸栗子，或回海风小屋睡一晚。',2.8);return
   }else{
      const amount=1+(c.i===1?1:0)
      l.harvest+=amount;l.bag[c.key]+=amount;b.round++
      if(b.round>=c.flushes){b.seed=-1;b.round=0}
      b.grow=0;b.wet=b.seed>=0&&(rainy(l)||l.upgrades.includes('sprinkler'))
      g.message(c.name+' × '+amount+' 已收进行囊。'+(b.seed>=0?(b.wet?'已经开始下一茬。':'再浇水还能结果。'):l.harvest===amount?'可以送给邻居，也可以拿到小摊出售。':''),3.4)
   }
   this.animate(op,pos);g.updateAction();g.save()
 }
 forage(id){
   const {g,l}=this,o=this.spots.find(v=>v.id===id)
   if(!o||this.busy>0||g.s.mode!=='foot'||dist(g.p,o)>2.52||Math.abs(g.p.y-o.y)>2.52||l.taken.includes(id))return
   const n=rate(l,'gather')?2:1
   if(g.pin?.kind==='forage'&&g.pin.id===id)g.pin=null
   l.taken.push(id);l.bag[o.key]+=n;l.foraged+=n
   this.animate('pick',o);g.message(nice(o.key)+' × '+n+'，明早这里还会再长。')
   g.updateAction();g.save()
 }
 station(k){
    const {l,g}=this
    if(!this.near(k))return
    if(k==='rest'){
       l.indoors=true;this.path=null;this.follow=0;g.speed=0
       g.emit('clearCard');g.emit('sound','ui');g.save()
    }
    if(k==='hen'&&l.chicken!==l.day){
       const n=l.upgrades.includes('nest')?2:1
       l.chicken=l.day;l.bag.egg+=n;l.eggs+=n
       this.animate('pick',{...stations.hen,y:yard.y})
       g.message('栗子蹭了蹭你的手。捡到暖壳蛋 × '+n+'，喂一把麦子还会再下一枚。',4)
       g.updateAction();g.save();return
    }
    g.emit('life',k)
 }
 // Revalidate resources and proximity here so a tap or an old menu cannot spend twice.
 do(action,arg,option){
   const {g,l}=this,day=l.day
   const f=l.friends[arg]
   let message='',noise='ui'
   if(['chat','give','deliver','story','accept'].includes(action)&&(!f||!this.beside(arg)))return false
   if(['buy','sell','upgrade'].includes(action)&&!this.near('shop'))return false
   switch(action){
    case 'read':{
       const o=l.post[arg]
       if(!this.near('post')||!o||o.opened||o.day>l.day)return false
       const key=describePost(o)[2],size=parcelSize(o)
       l.bag[key]+=size;o.opened=true
       message='拆开了来信，收到'+nice(key)+' × '+size;noise='find';break
    }
    case 'buy':{
      const c=crops[arg]
      if(!c||!usable(l,arg)||![1,5].includes(option)||l.coins<c.cost*option)return false
      l.coins-=c.cost*option;l.seeds[arg]+=option;l.pick=arg
      message=c.name+'种子 × '+option+'，已选中';break
    }
    case 'sell':{
       if(!Object.hasOwn(goods,arg)||!l.bag[arg]||![1,l.bag[arg]].includes(option))return false
       const earned=sellPrice(l,arg)*option
       l.coins+=earned;l.sold+=option;l.bag[arg]-=option;message='卖出'+nice(arg)+' × '+option+'，收入 '+earned+' 贝币';noise='find';break
    }
    case 'upgrade':{
       let u=upgrades.find(u=>u.id===arg)
       if(!u||l.upgrades.includes(arg)||l.coins<u.price||!enough(l,u.need))return false
       for(const [k,n] of Object.entries(u.need))consume(l,k,n)
       l.coins-=u.price;l.upgrades.push(u.id)
       if(arg==='sprinkler')for(const b of l.plots)if(b.seed>=0)b.wet=true
       message=u.name+'建好啦！';noise='beacon';break
    }
    case 'cook':{
       const r=recipes.find(d=>d.key===arg)
       if(!this.near('stove')||!r||!enough(l,r.need))return false
       for(let [k,n] of Object.entries(r.need))consume(l,k,n)
       const score=[0,1,2,3].includes(option)?option:0,idx=recipes.indexOf(r)
       const amount=(l.upgrades.includes('oven')?2:1)+(score>=2?1:0)
       l.stars[idx]=Math.max(l.stars[idx],score)
       if(score===3)l.coins+=12
       l.bag[arg]+=amount;l.cooked+=amount
       message=nice(arg)+' × '+amount+' 出锅了'+(score===3?'，完美火候奖励 12 贝币':'')
       noise=score===3?'beacon':'find';break
    }
    case 'eat':{
       const r=recipes.find(d=>d.key===arg)
       if(!r||!l.bag[arg])return false
       l.bag[arg]--;l.buff={effect:r.effect,left:r.seconds}
       message='吃下'+nice(arg)+'，'+r.desc;break
    }
    case 'feed':{
       if(!this.near('hen')||l.chicken!==day||l.fed===day||!consume(l,'crop1'))return false
       l.fed=day;l.bag.egg++;l.eggs++;message='栗子把麦粒啄得干干净净。暖壳蛋 × 1';noise='find';break
    }
    case 'nap':{
       if(!this.near('hammock')||g.s.hour<6||g.s.hour>=18)return false
       g.s.hour+=1;g.energy=1;tickLife(l,16);noise='sail'
       g.message('吹了会儿海风。过去一小时，浇过水的菜也长大了。',3.6)
       break
    }
    case 'sleep':{
       if(!l.indoors||!this.near('rest'))return false
       g.s.hour=7.25
       this.morning();noise='sail';break
    }
    case 'call':{
       if(!this.local()||!f||this.visiting(arg)||arg!==0&&!g.s.seen.includes(arg))return false
       l.visit=arg;this.guests()
       if(g.pin?.kind==='villager')g.pin=null
       this.to('bell')
       message=residents[arg].name+'应邀来喝茶了。';break
    }
    case 'sendHome':{
       if(!this.local()||l.visit<0)return false
       message=residents[l.visit].name+'回家了。';l.visit=-1;this.guests();break
    }
    case 'accept':{
       if(f.job===day||l.quest===arg)return false
       l.quest=arg;message='记下了'+residents[arg].name+'的心愿。睡前送达。';break
    }
    case 'deliver':{
       const r=request(l,arg)
       if(f.job===day||l.quest!==arg||!consume(l,r.key,r.num))return false
       l.coins+=r.coins;l.seeds[r.seed]+=2;l.quest=-1;f.job=day;l.jobs++;xp(f,16)
       message='心愿达成！'+r.coins+' 贝币、'+crops[r.seed].name+'种子 × 2，情谊 +16';noise='find';break
    }
    case 'chat':{
       if(f.talk===day||![0,1].includes(option))return false
       f.talk=day;f.choice=option;f.chats++;xp(f,8)
       message='聊了一会儿，情谊 +8';break
    }
    case 'give':{
       if(f.gift===day||!Object.hasOwn(goods,option)||!consume(l,option))return false
       f.gift=day;f.last=Object.keys(goods).indexOf(option)
       const amount=favorite(l,arg,option)?20:recipes.some(r=>r.key===option)?13:8
       xp(f,amount);message='送出'+nice(option)+' · 情谊 +'+amount;noise='find';break
    }
    case 'story':{
       if(!stampReady(l,arg)||![0,1].includes(option))return false
       f.seal=true;f.memory=option;l.coins+=36;l.seeds[stampCount(l)>=2?4:3]+=2
       message='收到「'+sealNames[arg]+'」邮戳、36 贝币和两袋种子';noise='beacon';break
    }
    case 'celebrate':{
       if(!this.local()||stampCount(l)<3)return false
       if(!l.festival){l.festival=true;l.seeds[4]+=5;l.coins+=150}
       if(l.visit===-1)l.visit=l.friends.findIndex(f=>f.seal)
       l.party=residents.map(r=>r.id).filter(i=>l.friends[i].seal&&l.visit!==i)
       this.guests()
       g.s.hour=20.8;this.to('field')
       this.lampTime=g.t;g.pitch=-.126;g.zoom=1.12
       g.emit('festival');noise='beacon';break
    }
    default:return false
   }
   if(['give','chat','deliver'].includes(action))remember(l,arg)
   g.emit('sound',noise);g.updateAction();g.save()
   return message||true
 }
}

