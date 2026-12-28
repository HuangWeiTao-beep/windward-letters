import {mailDays} from './postcards.js'
import {residents,islands,dist,clamp,TAU,ground} from './world.js'
export const yard={x:18.5,z:37.8,y:4.55}
export const beds=Array.from({length:9},(_,i)=>({id:i,x:yard.x+((i+1)%3-1)*2.66,z:40.44-Math.floor(i/3)*2.66,y:yard.y}))
export const stations={
 field:{name:'小菜园',x:18.5,z:40.44,land:[18.5,42.94,0]},
 shop:{name:'海风小摊',x:12.46,z:35.08,land:[12.58,37.54,-.06]},
 stove:{name:'户外灶台',x:12.52,z:40.45,land:[12.58,42.76,0]},
 hen:{name:'栗子的鸡舍',x:24.66,z:35.19,land:[24.66,37.65,0]},
 rest:{name:'海风小屋',x:28.78,z:31.13,land:[27.84,32.77,.52]},
 hammock:{name:'帆布吊床',x:24.58,z:40.55,land:[24.52,42.96,0]},
 post:{name:'小院信箱',x:14.54,z:44.34,land:[16.45,44.55,-1.46]},
 bell:{name:'风铃茶桌',x:17.25,z:30.65,land:[18.28,32.65,-.41]}
}
export const guest={x:19.42,z:30.76,y:yard.y}
export const partySpots=[[15.99,32.44],[20.81,32.5],[10.73,39.03],[23.32,31.6],[26.76,39.04],[25.75,32.1],[24.54,29.62],[21.37,29.88],[12.28,29.42]].map(([x,z])=>({x,z,y:yard.y}))
export const crops=[
 ['雪团萝卜',3,11,16,1,'白嫩清甜，最先成熟。','#e15c52'],
 ['金穗麦',5,17,24,1,'磨粉做饭，栗子也爱吃。','#e49a29'],
 ['海蜜番茄',12,15,32,3,'摘完浇水，还能再结两茬。','#db4830'],
 ['晚霞花',9,29,39,1,'花瓣能泡茶，也适合当礼物。','#d95089'],
 ['星铃瓜',19,61,55,1,'结着星斑的甜瓜。集齐两枚友谊邮戳解锁。','#188f81']
].map(([name,cost,value,time,flushes,detail,color],i)=>({name,cost,value,time,flushes,detail,color,i,key:'crop'+i}))
export const fishNames=['银帆鱼','桃花鲷','蓝尾鳕','落日鲀','星灯鱼','金线鲈','青玉鱼','云纹锦鲤']
export const goods={
 ...Object.fromEntries(crops.map(c=>[c.key,[c.name,c.value]])),
 egg:['暖壳蛋',11],berry:['野莓',8],herb:['海薄荷',7],honey:['金露蜜',12],gem:['潮汐晶',19],
 ...Object.fromEntries(fishNames.map((name,i)=>['fish'+i,[name,[22,28,32,31,34,30,32,61][i]]])),
 bun:['麦香蛋饼',41],soup:['萝卜鱼汤',51],tea:['晚霞花茶',54],jam:['野莓酱',42],pizza:['海岛烤饼',72],bento:['星光便当',137]
}
export const recipes=[
 ['bun',{crop1:1,egg:1},'跑起来更轻快。','run',90],
 ['soup',{crop0:1,fish:1},'航行冲刺时不消耗风力。','sail',120],
 ['tea',{crop3:1,herb:1},'滑翔时下降得更慢。','wing',120],
 ['jam',{berry:2,honey:1},'采集时额外获得一份。','gather',150],
 ['pizza',{crop2:1,crop1:1,egg:1},'作物生长速度翻倍。','grow',120],
 ['bento',{crop4:1,fish:1,egg:1},'奔跑、航行、滑翔、采集和生长加成都生效。','all',180]
].map(([key,need,desc,effect,seconds])=>({key,need,desc,effect,seconds}))
export const upgrades=[
 ['sprinkler','海风滴灌',95,{crop1:2},'播种和再生时自动浇水。'],
 ['nest','暖绒草窝',118,{crop1:2,berry:2},'栗子每天多下一枚蛋。'],
 ['oven','珊瑚烤炉',156,{gem:1,crop2:2},'每次烹饪得到两份料理。']
].map(([id,name,price,need,desc])=>({id,name,price,need,desc}))
export const likes=[
 ['crop0','soup','fish0'],['crop3','tea','fish1'],['soup','gem','fish2'],
 ['crop2','pizza','fish3'],['tea','crop4','fish4'],['crop1','bun','fish5'],
 ['gem','bento','fish6'],['jam','berry','fish7'],['herb','honey','soup']
]
export const weather=day=>['晴天','小雨','微风','赶集日','晴天','小雨','赶集日'][(day-1)%7]
export const rainy=l=>weather(l.day)==='小雨'
export const fair=l=>weather(l.day)==='赶集日'
export const isNear=p=>Math.abs(p.x-yard.x)<10.9&&Math.abs(p.z-yard.z)<10.4&&Math.abs(p.y-yard.y)<4.12
export const stampCount=l=>l.friends.filter(f=>f.seal).length
export const ready=b=>b.seed>=0&&b.grow>=crops[b.seed].time
export const rate=(l,key)=>l.buff.left>0&&(l.buff.effect===key||l.buff.effect==='all')
export const fishCount=l=>fishNames.reduce((sum,_,i)=>sum+l.bag['fish'+i],0)
export const quantity=(l,key)=>key==='fish'?fishCount(l):l.bag[key]
export const nice=key=>key==='fish'?'任意鱼':goods[key][0]
export const enough=(l,needs)=>Object.entries(needs).every(([k,v])=>quantity(l,k)>=v)
export const favorite=(l,i,k)=>likes[i].includes(k)
export const sellPrice=(l,key)=>Math.round(goods[key][1]*(fair(l)?1.5:1)*(key===special(l)||special(l)==='fish'&&key.startsWith('fish')?1.5:1))
export const special=l=>['crop0','crop1','crop2','egg','berry','crop3','fish'][(l.day-1)%7]
const blank=()=>({seed:-1,tilled:false,wet:false,grow:0,round:0})
const cleanFriend=()=>({memory:-1,xp:0,talk:0,gift:0,job:0,choice:-1,seal:false,chats:0,last:-1})
export function newLife(s={}){
 const bag=Object.fromEntries(Object.keys(goods).map(k=>[k,0]))
 const spare=Math.max(0,(s.fished||0)-(s.cat?1:0))
 if(s.fish?.length&&spare){
    let left=Math.min(spare,9999)
    for(let k of s.fish)if(left){bag['fish'+k]++;left--}
    bag['fish'+s.fish[0]]+=left
 }
 return {version:1,day:1,coins:48,seeds:[6,4,2,2,0],bag,pick:0,plots:beds.map(blank),
   friends:residents.map(cleanFriend),chicken:0,fed:0,eggs:0,visit:-1,indoors:false,party:[],home:false,festival:false,harvest:0,cooked:0,sold:0,jobs:0,foraged:0,
   post:[],stars:recipes.map(()=>0),upgrades:[],taken:[],buff:{effect:'',left:0},quest:-1}
}
// Validate each stored field. Keep the existing log schema and migrate unmodified voyages.
export function readLife(src,s){
 if(src===undefined)return newLife(s)
 if(!src||src.version!==1)throw Error('Unknown garden')
 const n=(v,m=9999999,d=0)=>{if(!Number.isSafeInteger(v)||v<d||v>m)throw Error('Invalid amount');return v}
 const float=(v,m)=>{if(!Number.isFinite(v)||v<0||v>m)throw Error('Invalid time');return v}
 const flag=v=>{if(typeof v!=='boolean')throw Error('Invalid flag');return v}
 const list=(v,k)=>{if(!Array.isArray(v)||v.length!==k)throw Error('Invalid list');return v}
 const l=newLife()
 for(const key of ['coins','harvest','jobs','sold','cooked','eggs','foraged'])l[key]=n(src[key],1e10)
 l.day=n(src.day,1e8,1)
 l.chicken=n(src.chicken,l.day);l.fed=n(src.fed,l.day)
 l.pick=n(src.pick,4);l.quest=n(src.quest,8,-1);l.visit=n(src.visit,8,-1)
 l.indoors=src.indoors===undefined?false:flag(src.indoors)
 l.festival=flag(src.festival);l.home=flag(src.home)
 for(let k in goods)l.bag[k]=n(src.bag[k],1e9)
 l.seeds=list(src.seeds,5).map(v=>n(v,1e9))
 if(src.stars!==undefined)l.stars=list(src.stars,recipes.length).map(v=>n(v,3))
 l.plots=list(src.plots,9).map(p=>{
   const seed=n(p.seed,4,-1),tilled=flag(p.tilled),wet=flag(p.wet)
   if(seed>=0&&!tilled||seed<0&&(p.grow||p.round||wet))throw Error('Invalid plot')
   return {seed,tilled,wet,grow:float(p.grow,seed<0?0:crops[seed].time),round:n(p.round,seed<0?0:crops[seed].flushes-1)}
 })
 l.friends=list(src.friends,9).map(f=>({
    memory:n(f.memory,1,-1),xp:n(f.xp,100),talk:n(f.talk,l.day),gift:n(f.gift,l.day),job:n(f.job,l.day),choice:n(f.choice,1,-1),chats:n(f.chats,l.day),seal:flag(f.seal),last:n(f.last,Object.keys(goods).length-1,-1)
 }))
 for(const f of l.friends)if(f.seal!==(f.memory>=0)||f.seal&&f.xp<40||f.talk&&f.choice<0||f.gift&&f.last<0)throw Error('Invalid friendship')
 if(src.post!==undefined){
   if(!Array.isArray(src.post)||src.post.length>27)throw Error('Invalid mail list')
   const ids=new Set()
   l.post=src.post.map(o=>{
      const i=n(o.i,8),tier=n(o.tier,2),opened=flag(o.opened),day=n(o.day,l.day+1,2)
      if(ids.has(i*3+tier)||l.friends[i].xp<mailDays[tier]||opened&&day>l.day)throw Error('Invalid letter')
      ids.add(i*3+tier);return {i,tier,day,opened}
   })
 }
 if(l.festival&&stampCount(l)<3)throw Error('Invalid celebration')
 if(src.party!==undefined){
    if(!Array.isArray(src.party)||src.party.length>9)throw Error('Invalid party')
    l.party=src.party.map(i=>n(i,8))
    if(new Set(l.party).size!==l.party.length||l.party.some(i=>i===l.visit||!l.festival||!l.friends[i].seal))throw Error('Invalid guest')
 }
 if(!Array.isArray(src.taken)||src.taken.length>27||!Array.isArray(src.upgrades)||src.upgrades.length>3)throw Error('Invalid collection')
 l.taken=src.taken.map(i=>n(i,26))
 l.upgrades=src.upgrades.map(id=>{if(!upgrades.some(u=>u.id===id))throw Error('Unknown upgrade');return id})
 if(new Set(l.taken).size!==l.taken.length||new Set(l.upgrades).size!==l.upgrades.length)throw Error('Invalid duplicate')
 if(src.buff.effect!==''&&!recipes.some(r=>r.effect===src.buff.effect))throw Error('Unknown dish')
 l.buff={effect:src.buff.effect,left:float(src.buff.left,180)}
 return l
}
export const available=l=>l.seeds.some((count,i)=>count>0&&(i<4||stampCount(l)>=2))
export function nextDay(l){
 l.day++;l.taken=[];l.quest=-1;l.visit=-1;l.party=[]
 let ripe=0
 for(const b of l.plots)if(b.seed>=0&&!ready(b)){
    if(b.wet){b.grow=crops[b.seed].time;ripe++}
    else if(rainy(l)||l.upgrades.includes('sprinkler'))b.wet=true
 }
 if(!available(l)&&l.coins<3&&!l.plots.some(b=>b.seed>=0))l.seeds[0]=2
 return ripe
}
export function tickLife(l,dt){
 const step=dt+(rate(l,'grow')?Math.min(dt,l.buff.left):0)
 l.buff.left=Math.max(0,l.buff.left-dt)
 let ripe=-1
 for(let i=0;i<l.plots.length;i++){
   const b=l.plots[i]
   if(b.seed>=0&&b.wet&&!ready(b)){
     b.grow=Math.min(crops[b.seed].time,b.grow+step)
     if(ready(b))ripe=i
   }
 }
 return ripe
}
export function request(l,i){
 const a=[['crop0','egg','crop2'],['crop3','berry','tea'],['fish','egg','soup'],['crop2','crop3','berry'],['herb','tea','fish'],['crop1','bun','egg'],['gem','crop0','pizza'],['berry','jam','crop1'],['honey','egg','herb']][i]
 const key=a[(l.day-1)%3],num=['berry','herb','crop1'].includes(key)?2:1
 return {key,num,coins:Math.max(28,Math.ceil((goods[key]?.[1]||27)*1.75*num)),seed:(i+l.day)%4}
}
export function stampReady(l,i){return !l.friends[i].seal&&l.friends[i].xp>=40}
export function consume(l,key,num=1){
 if(quantity(l,key)<num)return false
 if(key==='fish'){
   for(let j=0;j<8&&num;j++){
      let count=Math.min(num,l.bag['fish'+j])
      l.bag['fish'+j]-=count;num-=count
   }
 }else l.bag[key]-=num
 return true
}
const pool=[['berry','herb','honey'],['berry','honey','herb'],['gem','herb','berry'],['honey','gem','berry'],['herb','gem','honey'],['honey','berry','herb'],['gem','gem','herb'],['berry','gem','herb'],['herb','honey','gem']]
export const materialName=(i,j)=>pool[i][j]
export function foliageSpots(w){
 const list=[]
 for(const i of islands)for(let j=0;j<3;j++){
    const key=pool[i.id][j],id=i.id*3+j
    const base=i.id===0?[[-3.3,47.6],[6.4,42.6],[20,47.3]][j]:null
    for(let step=0;step<145;step++){
       const a=TAU*(j/3+.015*i.id+step*.107),r=i.r*(.53+.06*(step%6))
       const x=base&&!step?base[0]:i.x+Math.sin(a)*r,z=base&&!step?base[1]:i.z+Math.cos(a)*r
       const y=w.support(x,z,200)
       if(y<.52||Math.abs(y-ground(x,z))>.3||w.blocked(x,z,y+.03,2.5,1.72))continue
       if(isNear({x,y,z})&&!base||dist({x,z},residents[i.id])<6||list.some(o=>dist({x,z},o)<8))continue
       list.push({id,x,y,z,isle:i.id,key});break
    }
 }
 return list
}
