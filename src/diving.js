import {clamp,wrap,dist,bearing} from './world.js'

// A dive uses local coordinates. Only discoveries and gear persist in the boat save.
export const reefs=[
 {name:'金扇珊瑚湾',x:-7,z:106,depth:12,prize:'领航灯',reward:36,
  line:'港口南边，一尾金鱼叼走了邮差的地图。顺着扇珊瑚间的金光，找回三张图页。',
  clue:'穿过珊瑚拱，找一只长满海草的箱子。',note:'灯底刻着一行小字：晚归的船，请往东南看。',
  path:[[0,-5,4],[-8,-8,-5],[7,-9,-11],[0,-11,-20]]},
 {name:'长眠号船坞',x:157,z:235,depth:19,prize:'潮汐脚蹼',reward:58,
  line:'长眠号最后的航迹断在萤灯湾东侧。打开领航灯，在断桅间寻找航海图。',
  clue:'船艏朝北。金色船钟落在断桅的另一头。',note:'钟里塞着一张船票，终点站是早已沉入海中的村庄。',
  path:[[-2,-8,3],[9,-13,-6],[-7,-16,-13],[2,-18,-24]]},
 {name:'沉钟村',x:-190,z:-285,depth:27,prize:'星海帆',reward:90,
  line:'霜松岭以西，屋顶上游过一群星灯鱼。拼好旧村地图，去找最后一封信。',
  clue:'去老钟楼前。听见钟响时，低头看看。',note:'给下一位邮差：村子搬到了岸上。谢谢你，还肯把信送到这里。',
  path:[[2,-10,1],[-11,-19,-7],[9,-23,-15],[0,-26,-28]]}
]
export const countPages=mask=>[1,2,4].filter(bit=>mask&bit).length
export function readDive(raw){
 const level=n=>Number.isInteger(n)&&n>=0&&n<=2?n:0
 const pages=[0,0,0]
 let cleared=0
 for(let i=0;i<3&&i<=cleared;i++){
    const n=raw?.pages?.[i]
    if(Number.isInteger(n)&&n>=0&&n<=7)pages[i]=n
    if(n===7&&Number.isInteger(raw?.cleared)&&raw.cleared>i&&raw.cleared<=3)cleared++
 }
 return {pages,cleared,tank:level(raw?.tank),fins:level(raw?.fins)}
}
export const airTime=log=>72+log.tank*24
export const gear=[['tank','氧气瓶',32,'每级延长 24 秒'],['fins','脚蹼',40,'每级提升 15% 游速']]
export function upgrade(s,key){
 const item=gear.find(v=>v[0]===key)
 if(!item||s.dive[key]>=2)return false
 const price=item[2]*(1+s.dive[key])
 if(s.life.coins<price)return false
 s.life.coins-=price;s.dive[key]++
 return true
}
export function floorY(i,x,z){
 const d=reefs[i].depth
 return -d+Math.max(0,z+13)*(d-7)/30+.48*Math.sin(.32*x)*Math.cos(z*.3)+.45*Math.sin(z*.32)
}
export class Dive {
 constructor(s,index){
   this.s=s;this.log=s.dive;this.i=index
   this.site=reefs[index]
   this.full=this.air=airTime(this.log)
   this.p={x:0,y:-2.4,z:14};this.yaw=0;this.pitch=.36
   this.blocks=[];this.time=0;this.lamp=this.log.cleared>0
   this.points=this.site.path.map(([x,y,z],id)=>({x,y:Math.max(y,floorY(index,x,z)+(id===3?.85:1.28)),z,id}))
   this.vents=[[-5,0],[4,-9],[-4,-18]].map(([x,z])=>({x,z,y:floorY(index,x,z)+2.3,ready:0}))
   this.align()
 }
 get mask(){return this.log.pages[this.i]}
 get done(){return this.log.cleared>this.i}
 target(){
   if(this.done)return null
   if(this.mask===7)return this.points[3]
   return this.points.slice(0,3).filter(o=>!(this.mask&1<<o.id)).sort((a,b)=>this.range(a)-this.range(b))[0]
 }
 range(o){return Math.hypot(o.x-this.p.x,o.y-this.p.y,o.z-this.p.z)}
 align(){
   const o=this.target()
   if(o){this.yaw=bearing(this.p,o);this.pitch=Math.atan2(this.p.y-o.y,dist(this.p,o))}
 }
 use(){
   const o=this.target()
   if(!o)return 'return'
   if(this.range(o)>3.25){this.align();this.ping=this.time+2;return 'sonar'}
   if(o.id===3){
     this.log.cleared++;this.s.life.coins+=this.site.reward;this.lamp=true
     return 'treasure'
   }
   this.log.pages[this.i]|=1<<o.id
   return 'page'
 }
 tick(dt,c){
   this.time+=dt
   const {p,log}=this
   this.yaw=wrap(this.yaw+c.turn*dt*1.8)
   const k=(4.6+.69*log.fins+(log.cleared>=2?1:0))*dt/Math.max(1,Math.hypot(c.x,c.z,c.vertical))
   const forward=c.z*Math.cos(this.pitch),sn=Math.sin(this.yaw),cs=Math.cos(this.yaw)
   p.x=clamp(p.x+(forward*sn+c.x*cs)*k,-26,26)
   p.z=clamp(p.z+(c.x*sn-forward*cs)*k,-36,21)
   p.y=clamp(p.y+(c.vertical-c.z*Math.sin(this.pitch))*k,floorY(this.i,p.x,p.z)+1.05,-.8)
   for(const b of this.blocks){
      const d=dist(p,b),r=b.r+.4
      if(d>=r||p.y>b.top+.4||p.y<b.low-.4)continue
      const a=bearing(b,p)
      p.x=b.x+Math.sin(a)*r;p.z=b.z-Math.cos(a)*r
   }
   this.air=Math.max(0,this.air-dt)
   for(const v of this.vents)if(v.ready<=this.time&&this.range(v)<2.8&&this.air<this.full-6){
      this.air=Math.min(this.full,this.air+20);v.ready=this.time+24;return 'air'
   }
   if(!this.air)return 'empty'
   if(this.air<16&&!this.warn){this.warn=true;return 'low'}
   if(this.air>=16)this.warn=false
 }
}
