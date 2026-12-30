import {traces} from './story.js'
import {readDive} from './diving.js'
import {ground,landAt,nearIsland,spawn,race,islands,letters,shells,bottles,dist,bearing,TAU,rad,clamp,mix,wrap,turn,ease,LIMIT,sat,catHome,residents} from './world.js'
import {floorAt,Solids,boatClear,freeSea,BODY,HEAD} from './solids.js'
import {whaleAt} from './whale.js'
import {IslandLife} from './life.js'
import {readLife,newLife,rate,consume,fishCount} from './homestead.js'
const {cos,sin,abs,hypot,max,min,PI,sqrt,floor}=Math
export const HERE='wind-isles-letters.v1'
export const optsKey=HERE+'-settings'
export function saved(){
 try{return parseLog(localStorage.getItem(HERE))}catch{return null}
}
export function parseLog(json){
 try{
    if(typeof json!=='string'||json.length>24000)return null
    const s=JSON.parse(json)
    if(!s||s.v!==1)return null
    s.cat=s.cat===true
    const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.y)&&Number.isFinite(p.yaw)&&abs(p.x)<=LIMIT+1&&abs(p.z)<=LIMIT+1&&p.y<240&&p.y>-5&&abs(p.yaw)<10000
    if(!point(s.p)||!point(s.boat)||!['boat','foot','swim','air','glide','ride'].includes(s.mode))return null
    for(let [key,n] of [['lit',5],['seen',9],['mail',9],['shells',27],['fish',8]]) {
      if(!Array.isArray(s[key])||s[key].some(i=>!Number.isInteger(i)||i<0||i>=n)||new Set(s[key]).size!==s[key].length)return null
    }
    if(!Number.isFinite(s.hour)||!Number.isFinite(s.play)||!Number.isFinite(s.best)||!Number.isFinite(s.fished)||typeof s.sent!=='boolean')return null
    if(s.play<0||s.play>1e9||s.hour<0||s.hour>=24||s.best<0||s.best>200||!Number.isSafeInteger(s.fished)||s.fished<0||s.fished>1e9)return null
    if(s.arrive&&!point(s.arrive))return null
    if(s.sent&&s.lit.length<5||s.mode==='ride'&&!s.sent||s.boat.y!==0)return null
    const pos=({x,y,z,yaw})=>({x,y,z,yaw})
    const clean={v:1,p:pos(s.p),boat:pos(s.boat),mode:s.mode,sent:s.sent,cat:s.cat,hour:s.hour,play:s.play,best:s.best,fished:s.fished,arrive:s.arrive?pos(s.arrive):null}
    for(const k of ['lit','seen','mail','shells','fish'])clean[k]=s[k].slice()
    if(s.motion&&['speed','vy','launch','energy','cam','pitch'].every(k=>Number.isFinite(s.motion[k])&&abs(s.motion[k])<360)){
       const m=s.motion
       clean.motion={speed:clamp(m.speed,-10,42),vy:clamp(m.vy,-26,42),launch:clamp(m.launch,0,3),energy:sat(m.energy),cam:wrap(m.cam),pitch:clamp(m.pitch,-1.31,1.45)}
    }
    clean.returned=clean.sent&&s.returned===true
    clean.life=readLife(s.life,clean)
    clean.dive=readDive(s.dive)
    return clean
 }catch{return null}
}
export function fresh(){
 return {v:1,mode:'boat',p:{...spawn},boat:{...spawn},lit:[],seen:[],mail:[],shells:[],fish:[],fished:0,best:0,cat:false,sent:false,returned:false,hour:10.3,play:0,arrive:null,life:newLife(),dive:readDive()}
}
export function formatTime(t){const v=Math.round(t*10);return String(floor(v/600)).padStart(2,'0')+':'+((v%600)/10).toFixed(1).padStart(4,'0')}
const wingSamples=[[-3.48,.82,2.48],[3.48,.82,2.48],[-2.24,.36,2.58],[2.24,.36,2.58],[-1.08,.11,2.8],[1.08,.11,2.8],[0,-.94,2.88]]
export const courseStart={x:-62,y:0,z:80,yaw:bearing({x:-62,z:80},race[0])}
export const fishTypes=[
 ['银帆鱼','#87c5dc','晴帆港与外海'],['桃花鲷','#ec8590','绯樱岬'],['蓝尾鳕','#609cc8','霜松岭与鲸骨滩'],['落日鲀','#fc963f','落日峡'],['星灯鱼','#a292dd','萤灯湾与夜海'],['金线鲈','#e5ad3a','风车牧场'],['青玉鱼','#3eb5a5','月牙古城与翡翠瀑'],['云纹锦鲤','#e26147','集齐 9 枚风贝后的外海']
]
export class Journey{
 constructor(obs=[],s=fresh(),emit=()=>{}){
    this.s=s;this.obs=obs;this.emit=emit;this.p=s.p
    this.world=(obs.solids||new Solids()).session()
    this.cooldown=0;this.canopy=1;this.stepPhase=0;this.impact=0
    this.cam=s.p.yaw;this.pitch=.205;this.orbit=0;this.zoom=1
    this.speed=this.steer=this.boost=this.walk=this.vy=this.launch=this.airTime=this.edgeTime=this.autoTime=this.coyote=0
    this.energy=1;this.pin=null;this.route=null;this.raceWait=0;this.fishing=null
    this.airborne=s.mode==='air'||s.mode==='glide'
    this.t=0;this.w=whaleAt(s.play)
    this.land=null;this.canSave=true;this.recent=null;this.nextSave=0
    this.control={x:0,z:0,shift:false,jump:false,turn:0}
    if(s.motion){
       this.cam=s.motion.cam;this.pitch=s.motion.pitch;this.energy=s.motion.energy
       if(this.airborne){this.speed=s.motion.speed;this.vy=s.motion.vy;this.launch=s.motion.launch}
    }
    this.living=new IslandLife(this,obs.forage)
    this.restorePosition()
    this.action=null;this.updateAction()
 }
 // Restore legacy saves without discarding any progress.
 restorePosition(){
   const {s,p,world}=this
   if(!freeSea(world,s.boat))Object.assign(s.boat,spawn)
   world.anchor(s.mode==='boat'?null:s.boat)
   if(s.mode==='boat'){Object.assign(p,s.boat);return}
   if(s.mode==='ride'){p.y=max(p.y,this.cruiseFloor());return}
   const swimming=s.mode==='swim'
   if(s.mode==='foot')p.y=max(0,world.support(p.x,p.z,p.y+.46))
   const original={x:p.x,z:p.z}
   const clear=q=>!world.blocked(q.x,q.z,q.y+.08,HEAD-.08,BODY-.015)
   if(!clear(p)||p.y<1.24&&dist(p,s.boat)<4)world.slide(p,0,0,BODY,HEAD,.06,s.boat)
   if(!clear(p)||dist(original,p)>4){
     search:for(let j=0;j<48;j++){
        const radius=.28*j
        for(let k=0;k<24;k++){
           const x=original.x+sin(k*TAU/24)*radius,z=original.z+cos(k*TAU/24)*radius
           const y=world.support(x,z,p.y+.91)
           if(y<-.19&&!swimming||!clear({x,y:max(y,0),z}))continue
           Object.assign(p,{x,y:max(y,0),z});break search
        }
     }
   }
   if(!this.airborne){
     const h=world.support(p.x,p.z,p.y+.46)
     p.y=max(h,0);s.mode=h<-.27?'swim':'foot'
   }
 }
 message(text,seconds=3){this.emit('message',{text,seconds})}
 save(){
    const {speed,vy,launch,energy,cam,pitch}=this
    this.s.motion={speed,vy,launch,energy,cam,pitch}
    try {localStorage.setItem(HERE,JSON.stringify(this.s))}
    catch{if(this.canSave){this.canSave=false;this.message('浏览器没有开放本地存储，本次航程不会保留。',6)}}
 }
 notify(tag,title,body){this.emit('card',{tag,title,body})}
 target(){
   if(this.route){
     let j=this.route.index
     return {...race[j],y:4,name:'第 '+(j+1)+' 道风环',kind:'race',id:j}
   }
   let t=this.pin
   if(t) {
     if(t.kind==='villager'&&dist(t,this.p)<3.4||t.kind==='forage'&&this.s.life.taken.includes(t.id)||t.kind==='cat'&&this.s.cat||t.kind==='beacon'&&this.s.lit.includes(t.id)||t.kind==='mail'&&this.s.mail.includes(t.id)||t.kind==='shell'&&this.s.shells.includes(t.id)||t.kind==='point'&&dist(t,this.p)<7||t.kind==='land'&&dist(t,this.p)<12){
        this.pin=null;this.message('已到达标记地点')
     }else return t
   }
   if(this.s.sent)return null
   if(this.s.arrive&&(this.s.mode==='air'||this.s.mode==='glide'))return {...this.w,name:'云鲸 · 寄出信件',kind:'whale'}
   const launch=this.s.lit.length===5
   let pool=islands.filter(i=>i.main&&(launch||!this.s.lit.includes(i.id)))
   const i=pool.reduce((a,b)=>dist(this.p,a.gate)<dist(this.p,b.gate)?a:b)
   return {...i.gate,y:i.gate.y+3.6,id:i.id,kind:'beacon',name:launch?'借风追鲸':i.name+'灯塔'}
 }
 mark(t){
   this.pin=t;this.route=null;this.raceWait=3
   if(t)this.message('已标记 · '+t.name)
 }
 look(dx,dy,photo=false){
   this.cam=wrap(this.cam+dx)
   this.pitch=clamp(this.pitch+dy,this.first?-1.31:photo?-.63:-.21,this.first?1.45:photo?1.42:1.12)
   this.orbit=2.1
 }
 resetMotion(){
   this.living.path=null;this.living.follow=0
   this.speed=this.steer=this.boost=this.walk=this.vy=this.launch=this.airTime=this.orbit=this.coyote=0
   this.fishing=null;this.route=null
   this.cam=this.p.yaw;this.pitch=.205;this.raceWait=1;this.energy=1
   if(this.s.mode==='boat')Object.assign(this.s.boat,this.p)
   this.world.anchor(this.s.mode==='boat'?null:this.s.boat)
   this.canopy=1;this.impact=0;this.cooldown=0;this.s.arrive=null;this.exhausted=false;this.autoTime=0;this.emit('fishStop');this.emit('cut');this.updateAction()
 }
 recall(){
   if(this.fishing){this.cancelFishing();return}
   const s=this.s,p=this.p
   if(s.mode==='boat'){
      const d=this.findShore()
      p.yaw=d&&abs(wrap(p.yaw-bearing(p,d)))<1.3?bearing(d,p):wrap(p.yaw+PI)
      let x=p.x+sin(p.yaw)*4,z=p.z-cos(p.yaw)*4
      if(abs(x)<LIMIT&&abs(z)<LIMIT&&boatClear(this.world,x,z,p.yaw)){p.x=x;p.z=z}
      s.boat={...p};this.message('已调转船头')
   }else{
      s.mode='boat';Object.assign(p,s.boat);this.message('已回到船上')
      const d=this.findShore()
      if(d)p.yaw=bearing(d,p)
   }
   this.world.anchor(null);this.world.gates(0)
   if(!freeSea(this.world,p))Object.assign(p,spawn)
   this.resetMotion();this.save()
 }
 goHarbor(){
    Object.assign(this.p,spawn);this.s.boat={...spawn};this.s.mode='boat';this.pin=null
    this.resetMotion();this.message('已回到晴帆港外');this.save()
 }
 toRace(){
    Object.assign(this.p,courseStart);this.s.boat={...courseStart};this.s.mode='boat';this.pin=null
    this.resetMotion();this.raceWait=0;this.pin={...race[0],y:5,name:'逐风赛 · 起点',kind:'race'}
    this.message('穿过金色风环开始计时，依次通过 10 道风环。',5);this.save()
 }
 warp(i){
    if(!this.s.lit.includes(i.id))return
    const {x,y,z}=i.gate
    Object.assign(this.p,{x,y:this.world.support(x,z+.36,y+.48),z:z+.36,yaw:PI});this.s.mode='foot';this.pin=null;this.resetMotion()
    this.emit('burst',{x,y:y+2,z});this.message('乘风抵达 · '+i.name);this.save()
 }
 summon(){
    if(!this.s.sent||this.s.mode==='ride'||this.fishing)return
    this.p.y=max(78,this.p.y);this.s.mode='ride';this.p.yaw=this.cam
    this.resetMotion();this.pitch=.36;this.message('坐稳了！空格升高，Shift 降低，E 跳下。',5);this.save()
 }
 findShore(){
   const p=this.p
   if(!landAt(p.x,p.z,20))return null
   let best=null,val=999
   for(let k=0;k<20;k++){
     let a=p.yaw+(k%2?1:-1)*Math.ceil(k/2)*TAU/20
     for(let r=2;r<=13.1;r+=1.2){
       const x=p.x+sin(a)*r,z=p.z-cos(a)*r,y=floorAt(x,z)
       if(y>=.19&&y<3.9&&r+.095*k<val){
         // Only offer a lateral jump onto the pier when actually beside it.
         // A boat facing the beach should not jump across an entire fairway.
         if(x>=-17.6&&x<=-12.5&&z>50&&z<74&&abs(x-p.x)>4.2&&r>7.4)continue
         if(this.world.blocked(x,z,y+.14,HEAD,BODY+.08))continue
         if(r<3.9&&k<4)continue
         best={x,z,y};val=r+.095*k;break
       }
     }
   }
   return best
 }
 updateAction(){
   const s=this.s,p=this.p,d=dist
   let a=null
   if(this.fishing)a={key:'fish',label:'收线'}
   else if(s.mode==='boat'){
     this.land=this.findShore()
     a=this.land?{key:'land',label:'靠岸下船'}:{key:'swim',label:'跳入海里'}
   }else if(s.mode==='ride')a={key:'drop',label:'跳下滑翔'}
   else{
      const ct=s.arrive&&dist(p,this.w)<36&&abs(p.y-this.w.y)<29&&['glide','air'].includes(s.mode)
      const neighbor=this.living.people.find(v=>d(p,v)<3.76&&abs(p.y-v.y)<3.23&&s.mode==='foot')
      const m=bottles.find(v=>!s.mail.includes(v.id)&&d(p,v)<4.25&&abs(p.y-v.y)<4.8)
      const i=islands.find(v=>v.main&&abs(p.y-v.gate.y)<5.2&&(d(p,v.gate)<5.66||d(p,v.tower)<5.38))
      const local=this.living.action()
      if(ct)a={key:'deliver',label:'把信交给云鲸'}
      else if(m)a={key:'mail',id:m.id,label:'读漂流瓶里的信'}
      else if(i)a={key:s.lit.includes(i.id)?'lift':'light',id:i.id,label:!s.lit.includes(i.id)?'点亮'+i.name+'灯塔':s.lit.length===5&&!s.sent?'借风追鲸':'乘风起飞'}
      else if(!s.cat&&d(p,catHome)<4.11&&abs(p.y-catHome.y)<3.8&&s.mode==='foot')a={key:'cat',label:fishCount(s.life)?'给橘猫一条鱼':'摸摸橘猫'}
      else if(local&&local.key!=='pick')a=local
      else if(neighbor)a={key:'talk',label:neighbor.id===0&&s.sent&&!s.returned?'捎回云鲸的信':'和'+neighbor.name+'聊聊',id:neighbor.id}
      else if(local)a=local
      else if(d(p,s.boat)<6.5&&(p.y<4.45||s.mode==='foot'&&d(p,s.boat)<4.2&&p.y<=7.1))a={key:'board',label:'上船'}
      else if(s.mode==='swim')a={key:'rescue',label:'回到小船'}
   }
   this.action=a;return a
 }
 act(){
   if(this.living.path){if(this.living.path.plot)this.living.enqueue(this.living.path.id);return}
   const s=this.s,p=this.p,a=this.updateAction()
   if(!a){this.message('靠近灯塔的金色星标或漂流瓶，再按 E 互动。');return}
   switch(a.key){
    case 'fish':return
    case 'land':
    case 'swim':{
      s.boat={...p};this.world.anchor(s.boat)
      if(this.land){
        const dest=this.land,i=landAt(dest.x,dest.z,12)
        const onDock=dest.x>-17.6&&dest.x< -12.5&&dest.z>50&&dest.z<74
        if(onDock){dest.x=-14.83;dest.z=min(71.7,dest.z);dest.y=floorAt(dest.x,dest.z)}
        this.world.slide(dest,0,0,BODY,HEAD,.27,s.boat)
        p.yaw=onDock?0:this.pin?.kind==='cat'&&i?.id===0?bearing(dest,catHome):i?.main?bearing(dest,i.gate):i?bearing(dest,i):p.yaw
        Object.assign(p,dest);s.mode='foot';this.emit('fx',{type:'step',...p});this.message('空格跳跃，腾空后再按一次展开滑翔翼。',4)
      }else{
        p.x=clamp(p.x+cos(p.yaw)*2.1,-LIMIT,LIMIT);p.z=clamp(p.z+sin(p.yaw)*2.1,-LIMIT,LIMIT)
        p.y=1;s.mode='air';this.world.slide(p,0,0,BODY,HEAD,.06,s.boat);this.emit('sound','splash');this.message('游向沙滩，或按 R 回船。')
      }
      this.resetMotion()
      break
    }
    case 'board':case 'rescue':this.recall();break
    case 'light':{
      s.lit.push(a.id);if(!s.seen.includes(a.id))s.seen.push(a.id)
      if(this.pin?.id===a.id&&this.pin.kind==='beacon')this.pin=null
      const i=islands[a.id]
      if(s.mode==='air'||s.mode==='glide'){
         Object.assign(p,i.gate);p.z+=.36;p.y=this.world.support(p.x,p.z,p.y+.48);s.mode='foot';this.vy=this.launch=this.speed=this.airTime=0;this.emit('cut')
      }
      this.emit('fx',{type:'ignite',...i.gate,id:i.id});this.emit('burst',i.gate);this.emit('sound','beacon')
      this.notify('灯塔  '+s.lit.length+' / 5',i.name,traces[a.id])
      if(s.lit.length===5){
        this.pin=null;this.message('五盏灯都亮了。再按 E 乘风起飞，在空中把信交给云鲸。',8)
      }else this.message('再按 E 乘风滑翔，或按 M 选择下一座岛。',5)
      break
    }
    case 'lift':{
      let i=islands[a.id]
      const final=s.lit.length===5&&!s.sent
      if(final)this.pin=null
      let target=this.target()
      // Approach the harbour lighthouse from the clear side of the orchard fence.
      if(i.id===3&&target?.kind==='beacon'&&target.id===0)target={...target,z:target.z-2.58}
      let yaw=final?bearing(i.gate,{x:0,z:40}):target&&dist(p,target)>12?bearing({x:i.gate.x,z:i.gate.z+.36},target):this.cam
      this.emit('clearCard')
      Object.assign(p,{...i.gate,z:i.gate.z+.36,y:i.gate.y+.88,yaw})
      this.cam=p.yaw;this.orbit=0;this.pitch=.29
      this.s.mode='air';this.launch=2.98;this.speed=0;this.vy=final?38.1:40.4;this.airTime=0
      if(final){
         s.arrive={x:p.x+sin(yaw)*55,z:p.z-cos(yaw)*55,y:p.y+44,yaw:wrap(yaw+1.06)}
         this.w={...s.arrive}
         this.message('朝云鲸滑翔，靠近时按 E 寄信。',6)
      }else this.message('已自动展开滑翔翼。A / D 转向，空格收翼。',4)
      this.emit('fx',{type:'lift',...p,id:i.id});this.emit('sound','launch');this.emit('burst',p)
      break
    }
    case 'deliver':{
      s.sent=true;this.pin=null;this.emit('clearCard')
      Object.assign(p,this.w);p.y=max(p.y,72)
      s.mode='ride';this.resetMotion();this.pitch=.43
      this.emit('burst',p);this.emit('sound','beacon');this.emit('ending');break
    }
    case 'drop':{
      p.x+=sin(p.yaw)*5;p.z-=cos(p.yaw)*5;p.y+=6.45;s.mode='glide';this.canopy=0;this.speed=16;this.vy=-1.2;this.airTime=1;this.emit('cut');this.message('随时按 F 召唤云鲸。')
      break
    }
    case 'plot':this.living.farm(a.id);return
    case 'station':this.living.station(a.station);return
    case 'pick':this.living.forage(a.id);return
    case 'cat':this.emit('cat');break
    case 'talk':this.emit('talk',a.id);break
    case 'mail':{
      if(!s.mail.includes(a.id))s.mail.push(a.id)
      this.emit('burst',bottles[a.id]);this.emit('letter',a.id);this.emit('sound','find');break
    }
   }
   this.updateAction();this.save()
 }
 jump(){
   const p=this.p,s=this.s
   if(this.fishing||s.mode==='ride'||s.mode==='boat')return
   if(s.mode==='foot'||this.coyote>0){
     s.mode='air';this.vy=8.9;this.airTime=0;this.coyote=0;this.emit('sound','hop');this.emit('haptic','jump')
   }else if(s.mode==='air'&&!this.launch&&this.cooldown<=0){
     s.mode='glide';this.canopy=0;this.speed=max(10,this.speed);this.vy=min(this.vy,2)
     p.yaw=this.cam;this.emit('sound','sail')
   }else if(s.mode==='glide'){
     s.mode='air';this.launch=0;this.airTime=0;this.cooldown=.34
   }
 }
 befriend(){
     if(this.s.cat||!consume(this.s.life,'fish'))return
     this.s.cat=true
     if(this.pin?.kind==='cat')this.pin=null
     this.emit('burst',catHome);this.emit('sound','find')
     this.notify('新船员','船长','它叼走了鱼，还给你留了半个船头。')
     this.updateAction();this.save()
 }
 startFishing(){
   if(this.fishing){this.cancelFishing();return}
   if(this.s.mode!=='boat'||this.route)return
   const s=this.s,region=nearIsland(this.p),d=dist(region,this.p)-region.r
   let id=d<81?[0,1,2,3,4,5,6,2,6][region.id]:(s.shells.length>=9?7:0)
   if(id===0&&(s.hour<6||s.hour>=19))id=4
   const n=1+(id===7?.24:id*.018)
   this.speed=0;this.fishing={id,time:0,n,line:.27,bar:.5,target:.5,score:.15,held:false,hit:false}
   this.emit('fishStart');this.emit('sound','splash');this.updateAction()
 }
 cancelFishing(){
    this.fishing=null;this.emit('fishStop');this.updateAction()
 }
 tickFish(dt,c){
    let f=this.fishing;f.time+=dt
    let t=f.time*f.n
    f.target=.5+.27*sin(t*1.74)+.09*sin(t*3.41)
    f.bar=clamp(f.bar+((f.held||c.jump)?.74:-.54)*dt,.173,.827)
    f.hit=abs(f.bar-f.target)<.173
    f.score=clamp(f.score+dt*(f.hit?.33:-.078),0,1)
    if(f.score>=1){
       const {id}=f,s=this.s
       if(!s.fish.includes(id))s.fish.push(id)
       s.fished++;s.life.bag['fish'+id]++;this.cancelFishing()
       this.notify('渔获  '+s.fish.length+' / 8',fishTypes[id][0],'已放进行囊，可以做菜、送人或出售。')
       this.emit('sound','find');this.emit('burst',this.p);this.save()
    }else if(f.time>=19){
       this.cancelFishing();this.message('鱼游走啦，按 Q 重新抛竿。')
    }
 }

 move(dx,dz,boat=false){
   const p=this.p,s=this.s
   let x=p.x+dx,z=p.z+dz
   if(abs(x)>LIMIT||abs(z)>LIMIT){
      if(this.t>this.edgeTime){this.edgeTime=this.t+6;this.message('外面是远洋风暴，沿海图往回走吧。')}
      x=clamp(x,-LIMIT,LIMIT);z=clamp(z,-LIMIT,LIMIT)
   }
   const world=this.world
   if(boat){
      if(!boatClear(world,x,z,p.yaw)){
        // Recede to the contact point, then try sliding along the tangent.
        let a=0,b=1
        for(let k=0;k<5;k++){
           let u=(a+b)*.5
           if(boatClear(world,p.x+u*dx,p.z+u*dz,p.yaw))a=u;else b=u
        }
        x=p.x+dx*a;z=p.z+dz*a
        if(Math.abs(dx)>.001&&boatClear(world,p.x+dx,z,p.yaw))x=p.x+dx
        else if(Math.abs(dz)>.001&&boatClear(world,x,p.z+dz,p.yaw))z=p.z+dz
        this.speed*=.32
      }
   }else if(s.mode!=='ride'){
     let step=s.mode==='foot'?.46:.065,prevY=p.y
     const n=max(1,Math.ceil(hypot(dx,dz)/.20)),head=s.mode==='swim'?1.31:HEAD
     let q={x:p.x,z:p.z,y:prevY}
     for(let k=0;k<n;k++){
       const lastX=q.x,lastZ=q.z
       q.x+=(x-p.x)/n;q.z+=(z-p.z)/n
       world.slide(q,dx,dz,BODY,head,step,s.boat)
       // Prevent corner oscillation in a slot narrower than the character.
       if(world.blocked(q.x,q.z,prevY+step,head-step,BODY-.008)){
          q.x=lastX;q.z=lastZ;break
       }
     }
     x=q.x;z=q.z
     if(this.launch<=0&&s.mode==='foot'&&hypot(x-p.x,z-p.z)<.12*hypot(dx,dz))this.speed*=.45
   }
   p.x=x;p.z=z
 }
 cruiseFloor(){
    const {p,world}=this
    let low=31
    // The wing and tail can sweep 24 m around the saddle. A continuous
    // approach slope keeps the climb below 18 m/s even at full speed.
    const consider=o=>{
       const x=p.x-o.x,z=p.z-o.z
       if(o.top+14>low&&abs(x)<125&&abs(z)<125)
          low=max(low,o.top+14-.48*max(0,sqrt(x*x+z*z)-24-o.r))
    }
    for(const o of world.tall)consider(o)
    for(const i of islands)if(abs(i.x-p.x)<202&&abs(i.z-p.z)<202)
       for(const o of i.ridges||[])consider(o)
    return low
 }
 ride(dt,c){
    const p=this.p
    this.steer=mix(this.steer,c.x,ease(5,dt))
    p.yaw=wrap(p.yaw+this.steer*dt*1.34)
    this.speed=mix(this.speed,14+c.z*22,ease(1.87,dt))
    let target=p.y+dt*(c.jump?20:c.shift?-22:0)
    let x=sin(p.yaw)*this.speed*dt,z=-cos(p.yaw)*this.speed*dt
    this.move(x,z)
    const low=this.cruiseFloor()
    p.y=clamp(target,low,155)
    if(this.orbit<=0)this.cam=turn(this.cam,p.yaw,ease(4,dt))
 }
 sail(dt,c){
    let p=this.p,s=this.s
    const fast=(c.shift||c.jump||this.autoTime>0)&&this.energy>.01&&c.z>=0&&!this.exhausted
    this.autoTime=max(0,this.autoTime-dt)
    this.boost=mix(this.boost,fast?1:0,ease(6,dt))
    this.energy=clamp(this.energy+(fast&&!rate(s.life,'sail')?-.196:.115)*dt,0,1)
    if(this.energy<.015)this.exhausted=true
    if(this.energy>.21)this.exhausted=false
    let cruise=c.z*(c.z>=0?14.8:8.5)
    if(fast)cruise=30.5+floor(s.shells.length/3)*.86
    this.speed=mix(this.speed,cruise,ease((c.z||fast)?1.81:1.28,dt))
    this.steer=mix(this.steer,c.x,ease(8.5,dt))
    const nextYaw=wrap(p.yaw+this.steer*dt*(1.94-.69*sat(abs(this.speed)/31)))
    if(boatClear(this.world,p.x,p.z,nextYaw))p.yaw=nextYaw
    else if(abs(this.steer)>.025){
      // Turning beside a quay pushes the hull gently off the obstruction.
      const push=min(.19,dt*9)
      for(let d of [PI,PI/2,-PI/2,0]){
         const x=p.x+push*sin(p.yaw+d),z=p.z-push*cos(p.yaw+d)
         if(boatClear(this.world,x,z,nextYaw)){p.x=x;p.z=z;p.yaw=nextYaw;break}
      }
    }
    this.move(sin(p.yaw)*this.speed*dt,-cos(p.yaw)*this.speed*dt,true)
    Object.assign(s.boat,p)
    if(this.orbit<=0&&(abs(this.steer)>.01||abs(this.speed)>.55))this.cam=turn(this.cam,p.yaw,ease(5.65,dt))
    this.raceWait=max(0,this.raceWait-dt)
    if(!this.route&&this.raceWait<=0&&dist(p,race[0])<7.8){
       this.route={time:0,index:1};this.pin=null;this.message('逐风赛开始！穿过下一道风环。');this.emit('sound','sail')
    }
    if(this.route){
       const r=this.route,k=r.index,d=dist(race[k],p)
       r.time+=dt
       if(d<8.25){
          this.emit('burst',race[k]);this.emit('sound','find')
          this.autoTime=.89;this.energy=1;this.exhausted=false;r.index++
          if(r.index===race.length) {
             const best=s.best<=0||r.time<s.best
             if(best)s.best=r.time
             this.notify(best?'逐风赛 · 新纪录':'逐风赛 · 完赛',formatTime(r.time),'已穿过全部风环。最快纪录  '+formatTime(s.best))
             this.route=null;this.raceWait=3;this.save()
          }
       }else if(d>152||r.time>180){this.route=null;this.raceWait=2;this.message('已离开赛道。打开海图可回到起点。')}
    }
 }
 walkOrFly(dt,c){
    const s=this.s,p=this.p
    this.coyote=max(0,this.coyote-dt)
    this.cooldown=max(0,this.cooldown-dt)
    const oldX=p.x,oldZ=p.z,oldY=p.y,oldMode=s.mode
    const air=s.mode==='air',glide=s.mode==='glide',swim=s.mode==='swim',fly=glide||this.launch>0
    if(fly){
       this.steer=mix(this.steer,c.x,ease(8,dt))
       this.cam=wrap(this.cam+dt*this.steer*1.98);p.yaw=turn(p.yaw,this.cam,ease(5.68,dt))
       const speed=this.launch>2.16?0:this.launch>0?14.8:14.6+(c.z>0?7.5:11.8)*c.z+(c.shift?5.6:0)
       this.speed=mix(this.speed,speed,ease(3.2,dt))
       this.move(sin(p.yaw)*this.speed*dt,-cos(p.yaw)*this.speed*dt)
    }else {
       const m=min(1,hypot(c.x,c.z))
       const desired=m*(swim?(c.shift?7:4.75):(c.shift?10.2:6.32)*(rate(s.life,'run')?1.25:1))
       this.speed=mix(this.speed,desired,ease(air?5.3:11.8,dt))
       if(m>.05){
          const angle=this.cam+Math.atan2(c.x,c.z)
          p.yaw=turn(p.yaw,angle,ease(15.4,dt))
          this.move(sin(angle)*this.speed*dt,-cos(angle)*this.speed*dt)
       }else if(air&&this.speed>.12)this.move(sin(p.yaw)*this.speed*dt,-cos(p.yaw)*this.speed*dt)
    }
    let h=this.world.support(p.x,p.z,p.y+(!air&&!glide?.46:.07))
    if(glide){
       const ca=cos(p.yaw),sa=sin(p.yaw)
       let fold=1
       for(let [u,v,w] of wingSamples){
          const x=p.x+u*ca-v*sa,z=p.z+u*sa+v*ca
          if(floorAt(x,z)>p.y+w-.29||this.world.blocked(x,z,p.y+w-.27,.55,.61)){
             fold=min(fold,abs(u)>3?.55:abs(u)>2?.30:0)
          }
       }
       if(fold<.12||p.y-h<.72){
          s.mode='air';this.cooldown=.47;this.airTime=0;this.speed*=.61;this.vy=min(this.vy,-1.8)
       }
       this.canopy=min(fold,mix(this.canopy,fold,ease(11,dt)))
    }else this.canopy=0
    if(air||glide){
       this.airTime+=dt
       if(this.launch>0){
         this.launch=max(0,this.launch-dt)
         this.vy-=dt*12.5
         if(!this.launch){s.mode='glide';this.vy=-1.65}
       }else if(glide){
         this.vy=mix(this.vy,c.shift?-5.23:rate(s.life,'wing')?-1.24:-1.95,ease(5,dt))
       }else{
         this.vy=max(-26,this.vy-21*dt)
         if(c.jump&&this.airTime>.34&&this.vy<1.8&&p.y>h+.53)this.jump()
       }
       let dy=this.vy*dt
       if(dy>0){
          const cap=this.world.ceiling(p.x,p.z,p.y+HEAD,p.y+HEAD+dy)
          if(cap<p.y+HEAD+dy-.00001){
             this.vy=0;this.launch=0;dy=max(0,cap-p.y-HEAD-.01)
          }
       }
       p.y+=dy
       // Air riding up over the whale's back cushions a slow approach. Leaving
       // the current or flying underneath does not lock player movement.
       if(s.arrive&&!this.launch&&p.y>this.w.y+.3){
          const range=dist(p,this.w),lip=9.66-max(0,range-18)*.69
          if(range<32&&p.y<this.w.y+lip){
             p.y=min(p.y+.39,this.w.y+lip);this.vy=max(0,this.vy)
          }
       }
       if(this.vy<=0&&p.y<=max(h,.04)){
          const swimming=h<-.19
          s.mode=swimming?'swim':'foot';p.y=max(h,0)
          if(swimming)this.emit('sound','splash')
          this.impact=clamp(abs(this.vy)*.063,.16,1)
          this.emit('fx',{type:swimming?'splash':'land',...p,power:this.impact})
          this.vy=0;this.launch=0;this.s.arrive=null;this.speed=min(8,this.speed);this.airTime=0
       }
    }else if(h<-.28){
       if(p.y>.42){s.mode='air';this.vy=0;this.coyote=.12;this.airTime=0}
       else{p.y=0;if(!swim){this.emit('sound','splash');this.emit('fx',{type:'splash',...p,power:.35})}s.mode='swim'}
    }else if(!swim&&p.y-h>.66){
       s.mode='air';this.vy=0;this.coyote=.14;this.airTime=0
    }else{
       s.mode='foot';p.y=max(h,0)
       this.stepPhase+=hypot(p.x-oldX,p.z-oldZ)
       if(this.stepPhase>=1.48){
          this.stepPhase%=1.48;this.emit('fx',{type:'step',...p,power:sat(this.speed/9)})
       }
    }
    // Validate the new head height too. Walk back to the last safe
    // side of a corner instead of popping through its far face.
    const bodyH=s.mode==='swim'?1.29:HEAD
    const near=q=>this.world.blocked(q.x,q.z,q.y+.041,bodyH-.05,BODY-.031)
    let problem=near(p)
    if(problem&&s.mode!=='swim'){
       let q={x:p.x,y:p.y,z:p.z}
       this.world.slide(q,p.x-oldX,p.z-oldZ,BODY,bodyH,.038,s.boat)
       if(s.mode==='foot')q.y=max(0,this.world.support(q.x,q.z,p.y+.465))
       if(!near(q)&&hypot(q.x-oldX,q.z-oldZ)<.56&&abs(q.y-oldY)<.81){
          Object.assign(p,q);problem=null
       }
    }
    if(problem||hypot(p.x-oldX,p.z-oldZ)>.58||abs(p.y-oldY)>.94){
       const dx=clamp(p.x-oldX,-.176,.176),dz=clamp(p.z-oldZ,-.176,.176)
       Object.assign(p,{x:oldX,z:oldZ,y:oldY})
       if(air||glide){
          const groundY=this.world.support(oldX,oldZ,oldY+.1,.39)
          const y=max(0,groundY,oldY+min(0,this.vy)*dt)
          if(y<=oldY+.13&&!near({x:oldX,z:oldZ,y}))p.y=y
          if(this.vy<0&&p.y-groundY<.065&&groundY>=-.13){
             s.mode='foot';this.vy=this.launch=0;this.airTime=0
          }else{
             s.mode='air';this.launch=0;this.vy=min(this.vy,0)
          }
       }else{
          s.mode=oldMode;this.vy=0
          for(let [mx,mz] of [[dx,0],[0,dz],[dx*.35,dz*.35]]){
             if(abs(mx)+abs(mz)<.001)continue
             const x=oldX+mx,z=oldZ+mz,h=this.world.support(x,z,oldY+.46)
             if(h>=oldY-.56&&!near({x,z,y:h})){
                Object.assign(p,{x,z,y:max(h,0)});break
             }
          }
       }
       this.speed*=.67
    }
 }
 tick(dt,control=this.control,cycle=true){
   let p=this.p,s=this.s,c=control
   this.world.anchor(s.mode==='boat'?null:s.boat)
   this.world.gates(this.route?.index||0)
   this.t+=dt;s.play+=dt;this.impact=max(0,this.impact-dt*3.3)
   const oldHour=s.hour
   if(cycle)s.hour=(s.hour+dt*.0266667)%24
   this.living.tick(dt,s.hour<oldHour)
   this.orbit=max(0,this.orbit-dt)
   if(c.turn)this.look(c.turn*2.31*dt,0)
   if(this.fishing){this.tickFish(dt,c)}
   else if(s.mode==='boat')this.sail(dt,c)
   else if(s.mode==='ride')this.ride(dt,c)
   else this.walkOrFly(dt,this.living.guide(c))
   if(s.mode==='ride')this.w={...p}
   else if(s.arrive){
      this.w={...s.arrive,y:s.arrive.y+sin(s.play*1.1)*2.54}
   }else this.w=whaleAt(s.play)
   this.walk+=abs(this.speed)*dt
   let i=landAt(p.x,p.z,5)
   if(i&&i.id<9&&p.y<41&&!s.seen.includes(i.id)){
       s.seen.push(i.id);this.emit('discovery',i)
   }
   if(s.mode!=='boat'&&s.mode!=='ride'){
      for(let o of shells)if(!s.shells.includes(o.id)&&dist(p,o)<2.66&&abs(p.y-o.y)<3.6){
        s.shells.push(o.id)
        this.message('拾到风贝  '+s.shells.length+' / 27'+(s.shells.length%3===0?'  ·  冲刺速度提升':''))
        this.emit('sound','find');this.emit('burst',o);this.save()
      }
   }
   if(!this.nextAction||this.t>=this.nextAction){this.nextAction=this.t+.091;this.updateAction()}
   if(this.t>=this.nextSave){this.nextSave=this.t+3;this.save()}
 }
}

