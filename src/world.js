export const TAU=2*Math.PI,rad=Math.PI/180, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),sat=x=>clamp(x,0,1),mix=(a,b,t)=>a+(b-a)*t
export const smooth=(a,b,v)=>{let t=sat((v-a)/(b-a));return t*t*(3-2*t)}
export function rng(seed) { return ()=>{let t=seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296} }
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const bearing=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const turn=(a,b,k)=>a+wrap(b-a)*sat(k)
export const ease=(n,dt)=>1-Math.exp(-n*dt)
export const LIMIT=542
export const islands=[
 // name, region, x,z, radius, height, landmark, color on chart, peaks (x,z,h,r)
 ['晴帆港','port',0,0,67,8.4,18,-7,'#85b459',[[18,-8,6,27],[-26,-12,3,20],[-12,-35,7,14]]],
 ['绯樱岬','sakura',-219,-136,66,10,-12,-9,'#e79caf',[[-12,-10,9,24],[23,5,6,21],[5,-34,12,14]]],
 ['霜松岭','snow',84,-299,82,13,6,7,'#98bbc9',[[-21,-20,33,26],[18,-32,26,24],[8,5,12,29],[37,-5,8,18]]],
 ['落日峡','mesa',275,-5,76,8,-16,4,'#dc8a56',[[-17,3,12,34],[24,-22,12,24],[28,13,6,23]]],
 ['萤灯湾','glow',38,269,69,10,15,3,'#9a89c4',[[16,4,8,26],[-21,-13,7,22],[-14,25,5,17]]],
 ['风车牧场','field',-280,148,62,8,-6,-9,'#b5b95a',[[17,7,6,22],[-16,-12,5,25]]],
 ['月牙古城','ruin',296,256,58,7,-10,3,'#d9b472',[[-11,3,7,21],[20,-21,5,16]]],
 ['鲸骨滩','bone',-339,-351,52,6,4,-2,'#adc79a',[[13,-14,5,16]]],
 ['翡翠瀑','fall',367,-273,60,10,5,-13,'#43b299',[[0,-15,18,28],[-17,-2,7,19],[23,-13,12,17]]],
].map(([name,type,x,z,r,h,tx,tz,tint,peaks],id)=>({id,name,type,x,z,r,h,tx,tz,tint,peaks,seed:id*71+123,main:id<5}))
export const islets=[
 [-97,-246,21,6],[-136,50,17,3.8],[157,-139,20,4],[-75,188,16,4],[158,142,27,7],[-395,8,26,8],[-133,365,24,5],[204,394,15,3],[-265,299,26,8],[-25,-433,26,9],[252,-392,22,7],[437,106,19,4],[-445,-213,17,3.5],[444,361,21,5],[184,-37,12,3.5],[-143,-65,10,2.5],[-18,-149,14,3.5],[380,-118,14,3.2],[-31,391,14,2.9],[-452,260,13,5]
].map(([x,z,r,h],i)=>({id:9+i,name:'小岛',type:'tiny',x,z,r,h,peaks:[],seed:99+33*i,tint:'#a5c879'}))
export const lands=islands.concat(islets)
const {sin,cos,sqrt,abs,min,max}=Math
export function profile(i,x,z) {
 let d=sqrt(x*x+z*z)/i.r
 if(d<.15)return d
 const a=Math.atan2(z,x),s=i.seed
 const wave=.085*sin(a*3+s)+.054*sin(a*5+.7*s)+.035*cos(a*7-s)+.018*sin(a*11+s)
 d*=1+wave*smooth(.15,.9,d)
 if(i.type==='ruin')d+=.48*smooth(.6,.05,Math.hypot(x/i.r-.76,z/i.r-.26))
 if(i.id===0)d+=.11*smooth(.4,0,Math.hypot(x/i.r+.06,z/i.r-.9))
 if(i.type==='fall')d+=.25*smooth(.42,0,Math.hypot(x/i.r,z/i.r-.88))
 return d
}
export function height(i,x,z){
 const d=profile(i,x,z)
 if(d>1.21) return -5
 const s=i.seed,coast=smooth(1,.82,d)
 let y=(1-d)*min(12,i.r*.4)+smooth(.85,.37,d)*(i.h-min(7,i.r*.26))
 if(d<.92) {
    const n=sin(.16*x+s)*sin(.20*z-s)+.43*cos(.32*x+.26*z)+.25*sin(.67*x-.14*z+s)
    y+=n*coast*(i.id>8?.21:.57)
    for(const [px,pz,h,r] of i.peaks){
       const k=Math.hypot(x-px,z-pz)/r
       if(k<1.32) y+=h*smooth(1.32,.07,k)*coast
    }
    if(i.id<9) y=mix(y,i.flat??y,smooth(6.7,3.2,Math.hypot(x-i.tx,z-i.tz)))
    if(i.id===0){
       y=mix(y,4.2+(.54-z/67)*8,.8*smooth(27,8,Math.hypot(x-2,z-28)))
       const patio=max(abs(x-18.5)-9.2,abs(z-37.45)-9.36)
       if(patio<5)y=mix(y,4.55,smooth(5,0,patio))
    }
 }
 return max(-5,y)
}
for(const i of islands){
 i.flat=height(i,i.tx,i.tz)
 i.tower={x:i.x+i.tx,z:i.z+i.tz,y:i.flat}
 // Entrance faces the shortest unobstructed path through the heart of each island.
 i.gate={x:i.tower.x,z:i.tower.z+4.5,y:height(i,i.tx,i.tz+4.5)}
}
export function landAt(x,z,border=0) {
 for(const i of lands) {
  const a=x-i.x,b=z-i.z
  if(abs(a)>i.r*1.27+border||abs(b)>i.r*1.27+border) continue
  if(profile(i,a,b)<=1+border/i.r)return i
 }
}
export function ground(x,z){
 const i=landAt(x,z,8)
 return i?height(i,x-i.x,z-i.z):-5
}
export function nearIsland(p) {
 let winner,closest=Infinity
 for(const i of islands){ const d=dist(i,p)-i.r;if(d<closest){winner=i;closest=d} }
 return winner
}
export function path(i,x,z) {
 if(i.id>=9)return 500
 const end=i.tx
 const t=sat((z-i.tz-4)/(i.r*.85-i.tz-4))
 const dev=Math.abs(x-(end*(1-t)-7*t+Math.sin(t*6.283)*3.5))
 const main=Math.hypot(dev,Math.max(i.tz+3-z,0))
 const other=i.id===0?Math.hypot(Math.abs(z-(x+26)*.68+5),Math.max(0,-27-x,x-13)):999
 return Math.min(main,other,Math.max(0,Math.hypot(x-i.tx,z-i.tz)-3.8))
}
export const race=[
 {x:-85,z:90},{x:-142,z:113},{x:-194,z:155},{x:-235,z:211},{x:-292,z:236},{x:-354,z:202},{x:-371,z:135},{x:-336,z:74},{x:-270,z:48},{x:-205,z:53}
]
export const letters=[
 ['港口的邮差','我们这里，信封不用胶水。把想念的人叫上三遍，海风就替你封好了。试试看。','邮差 阿梨'],
 ['迟到的花期','你说等樱花开就回来。我把一朵花夹进书里。现在整本书，哪一页都是春天。','修伞人 桃枝'],
 ['雪线以北','我们在雪地里找到了很大很大的脚印。后来才看清，那是鲸鱼的影子。','山顶观测站'],
 ['落日的颜色','这片峡谷原来是白的。是每天的落日蹭过岩壁，一点一点，把它染成了橘子色。','画家 麦子'],
 ['夜航灯','别把发光的蘑菇全摘走。昨晚有只小螃蟹提着一朵，送我到家门口。','摆渡人 蓝禾'],
 ['借风','要是有一天风停了，就朝着风车吹一口气。我试过，真的动了一点点。','牧羊人 阿苏'],
 ['没有门的城','我们从沙子里挖出一把钥匙。没人知道它能开什么。于是我们决定造一座门，给它一个家。','石匠 里里'],
 ['海滩音乐会','今晚涨潮时，浪花会从鲸骨中间穿过。请坐在第一根肋骨下，那是我留给你的座位。','笛手 罗'],
 ['河流的起点','顺着瀑布一直往上走，会找到一汪小小的水。真奇怪，海那么大，也得从这里出发。','探路员 白露']
]
export const bottles=[],shells=[]
for(const i of islands){
 const a=[-.9,2.1,-.74,1.07,2.5,1.25,2.4,-.85,-1.61][i.id]
 const point=(b,r)=>{const x=i.x+Math.sin(b)*i.r*r,z=i.z+Math.cos(b)*i.r*r;return {x,z,y:ground(x,z),isle:i.id}}
 bottles.push(i.id===8?{x:i.x,z:i.z+4,y:ground(i.x,i.z+4),id:8,isle:8}:{...point(a,.72),id:i.id})
 for(let k=0;k<3;k++)shells.push({...point([-.1,1.8+i.id*.31,4.21+i.id*.20][k],[.76,.57,.67][k]),id:shells.length})
}
export const spawn={x:-7,z:106,y:0,yaw:.055}

export const catHome={x:1.45,z:47.65,y:ground(1.45,47.65)}
export const residents=[
 [-10,42,'邮差阿梨','你来得正好！那封信淋了雨，地址只剩「天上」两个字。看见鲸背上的金色鞍子了吗？把五座灯塔点亮，它就会来接你。','我的搭档「船长」总爱蹲在路旁的木箱上。带条鱼去，它就肯跟你出海。'],
 [-3.6,26,'修伞人桃枝','那条鲸浮出云层的时候，影子能把整座岛遮起来。要是你见到它，请替我说声谢谢，我生意最好的一天就是那天。','那棵大樱花树的另一边有块小沙滩，常能捡到玻璃瓶。'],
 [-9,33,'观测员小北','白天我数天上的鲸，晚上我数星星。云多的日子，我就把炉火拨旺一些，等客人来。','想看极光就等到夜里，或在暂停菜单里切换时刻。相机也能单独调光。'],
 [3.25,24,'画家麦子','我把落日画在岩壁上，第二天起来，又多了一道。原来海风也会拿画笔。','从拱门往东走，找一找岸边冒蓝光的瓶子。'],
 [11,28,'摆渡人蓝禾','小心脚下！这儿的灯都有根。夜里船只跟着蘑菇的光走，连雾天都很少迷路。','在附近抛一竿吧。星灯鱼的鳍和这些蘑菇一样亮。'],
 [4,15,'牧羊人阿苏','我家羊最爱看逐风赛，每次听到船响，一头接一头，齐刷刷地挤到南坡。','在海图上选逐风赛就能去起点。转弯前松一松油门，穿环就能补满冲刺。'],
 [-4,27,'石匠里里','那些柱子已经站了一百年了。我只补了最上面那一块。很小的一块。','太阳环日落的时候最好看。要是拍照，记得把月牙湾也装进去。'],
 [2,10,'笛手罗','你听，风从弯弯的骨头中间穿过去了。这把笛子太大，没法带回家。','我把最喜欢的一段曲子写下来，装进瓶里，埋在西北边的海滩。'],
 [-7,27,'探路员白露','我顺着溪水找河流的起点，穿过瀑布，发现里面刚好能藏一个人的秘密。','迎着瀑布往里走，别怕打湿邮包，那里有两颗会发光的石头。']
].map(([x,z,name,line,hint],id)=>{const i=islands[id];x+=i.x;z+=i.z;return {id,x,z,y:ground(x,z),name,line,hint}})

