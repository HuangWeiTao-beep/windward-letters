import {viewport} from './viewport.js'
import * as T from 'three'
import {spawn,dist,turn,wrap,sat,clamp,ease,mix,ground,smooth} from './world.js'
import {floorAt,makeSites} from './sites.js'
import {createWhale,whaleAt} from './whale.js'
import {createBoat,createKid,gardenTools} from './actors.js'
import {createSea} from './sea.js'
import {createEffects} from './effects.js'
import {makeVfx} from './vfx.js'
import {V,redUmbrella} from './geo.js'
import {makeGarden} from './garden.js'
import {yard} from './homestead.js'
import {makeNeighbors} from './companions.js'
const {sin,cos,PI,abs,max,min}=Math
const look=V(),eye=V(),tmp=V()
export function setupView(canvas,quality,settings={}) {
   const scene=new T.Scene()
   const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
   const camera=new T.PerspectiveCamera(56,viewport.width/viewport.height,.085,1150)
   const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
   renderer.setClearColor(0x429bdd)
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
   const sea=createSea(scene),sites=makeSites(scene),boat=createBoat(scene),kid=createKid(scene),whale=createWhale(scene),fx=createEffects(scene)
   const vfx=makeVfx(scene,renderer,reduced,sea)
   const parasol=redUmbrella(whale.root)
   parasol.position.set(0,7.71,-1.7)
   parasol.scale.setScalar(2.12)
   parasol.rotation.set(.14,-1.3,.18)
   const hand=new T.Group(),useTool=gardenTools(hand)
   scene.add(hand)
   const garden=makeGarden(scene,sites.obs.forage)
   const neighbors=makeNeighbors(scene,boat.root,kid.root,whale.root)
   let framing=1,cut=true,help=1,speed=0,detail=1,current=1,liftAngle=0,showKid=true
   function resize(q=quality,d=detail){
      quality=q;detail=d
      const w=viewport.width,h=viewport.height
      camera.aspect=w/h;camera.updateProjectionMatrix()
      const qualityCap=q==='high'?1.55:q==='low'?.79:1.2,pixels=q==='high'?3600000:q==='low'?970000:2050000
      current=max(.46,min(devicePixelRatio,qualityCap,Math.sqrt(pixels/w/h))*d)
      renderer.setPixelRatio(current);renderer.setSize(w,h,false)
      renderer.shadowMap.enabled=q!=='low'
      sea.sun.castShadow=q!=='low'
   }
   resize()
   function titleShot(g,t,dt,beat) {
      let w=camera.aspect,k=smooth(.65,1.88,w)
      camera.fov=mix(60,52.5,k)
      const movement=reduced.matches?0:t
      const yaw=-.079-.106*k+.011*sin(movement*.125),D=16.5+1.32*(1-k)+.55*cos(movement*.13)
      const x=-7+mix(-.1,-2.86,k)+sin(movement*.13)*.61
      const pos={...spawn,yaw:.29-.052*cos(t*.19)}
      kid.root.visible=whale.root.visible=true;boat.root.visible=true;boat.update(pos,t,0);kid.pose(pos,t,0,'boat',0,boat.root)
      camera.position.set(x,4.46+.132*sin(movement*.657),106+D)
      const pitch=.052+.124*(1-k)
      look.set(x+sin(yaw)*60,camera.position.y+sin(pitch)*60,106+D-cos(yaw)*60)
      camera.lookAt(look)
      let mid=x+Math.tan(yaw)*101
      let WH={x:mid+mix(2.83,23.8,k)-sin(t*.142)*mix(5,19,k),y:mix(40,43.8,k)+sin(t*.64)*1.47,z:12-13*(1-k),yaw:-1.36+.22*sin(t*.23)}
      if(beat){
         const a=beat.progress,portrait=w<.8
         if(beat.index===0){
            camera.position.set(-12+2*a,4.8,126-2*a)
            camera.lookAt(-7,5.2,102)
         }else if(beat.index===1){
            // Follow the whale above the roofs. Keep the lower part of the shot clear for the letter.
            Object.assign(WH,{x:4-a*11,y:46+sin(t*.78),z:12,yaw:-1.24})
            camera.position.set(7-a*5,41,portrait?74:54)
            camera.lookAt(-3,portrait?44:42,12)
         }else{
            Object.assign(WH,{x:-18-a*13,y:42,z:-26,yaw:-1.51})
            camera.position.set(-6+a*5,18+a*5,78-14*a)
            camera.lookAt(12,portrait?15:12,-1)
         }
      }
      whale.update(WH,t)
      camera.updateProjectionMatrix()
      sea.update(camera,t,beat?[8.1,17.55,9.3][beat.index]:settings.titleHour??10.45,V(0,0,24))
      sites.update(t,camera,{lit:[]})
      fx.update(t,dt,g,camera.position,true)
   }
   // Keep the horizon level even while the deck rolls or the whale banks.
   const seat=V()
   function firstPerson(g,dt){
      const {s,p}=g,mode=s.mode,swim=mode==='swim',boatView=mode==='boat',ride=mode==='ride'
      const yaw=g.cam,pitch=g.pitch
      if(boatView||ride){
         const mount=boatView?boat.root:whale.root
         if(boatView)seat.set(.53,2.48,.81)
         else seat.set(0,7.18,-4.8)
         mount.localToWorld(seat)
         camera.position.copy(seat)
      }else{
         // Within the existing collision capsule, even when looking straight up or down.
         const height=swim?.69:1.565
         const y=p.y+height
         const smoothY=mode==='foot'&&!cut&&!reduced.matches?clamp(mix(camera.position.y,y,ease(22,dt)),y-.083,y+.083):y
         camera.position.set(p.x,smoothY,p.z)
      }
      showKid=false
      camera.rotation.set(-pitch,-yaw,0,'YXZ')
      const base=74+smooth(1.34,.48,camera.aspect)*15
      const boost=reduced.matches?0:boatView?g.boost*3.8:mode==='glide'?2.5:0
      camera.fov=base+boost
      camera.updateProjectionMatrix()
      if(mode==='foot'&&g.living.anim){
         hand.visible=true;hand.position.copy(camera.position);hand.position.y-=1.54
         hand.rotation.y=-yaw;useTool(g.living.anim,mode)
      }
      cut=false
   }
   function getCamera(g,dt,photo){
      const {p,s}=g,mode=s.mode,drive=mode==='boat',ride=mode==='ride',glide=mode==='glide'||g.launch>0
      const narrow=smooth(1.21,.52,camera.aspect)
      const fast=drive?g.boost:glide?.29:0
      speed=mix(speed,fast,ease(4,dt))
      const zoom=photo?photo.zoom:g.zoom
      const aim=drive?2.85:ride?4.16:glide?1.18:mode==='swim'?.65:1.44
      const patio=!photo&&(mode==='foot'||mode==='air'&&!g.launch)?smooth(13.5,8.2,dist(yard,p))*smooth(6,2.4,abs(p.y-yard.y)):0
      const adaptive=settings.touch&&settings.handset?.dynamic&&!photo&&!reduced.matches
      const desired=!adaptive?1:drive?1.05+.095*speed:ride||glide?1:1.06+.09*patio+.045*sat(abs(g.speed)/10)
      framing=cut||!adaptive?desired:mix(framing,desired,ease(3.8,dt))
      const radius=framing*(drive?13.55:ride?47.5:glide?10.56:6.32+4.18*patio)*(1+narrow*.39)*zoom
      const yaw=photo?photo.yaw:g.cam,pitch=photo?photo.pitch:g.pitch+(ride?.092:glide?.047:patio*.177)
      let d=radius*cos(pitch),dy=radius*sin(pitch)
      look.set(p.x,p.y+aim,p.z)
      eye.set(p.x-sin(yaw)*d,p.y+aim+dy,p.z+cos(yaw)*d)
      const world=g.world
      const cx=-sin(yaw),cz=cos(yaw)
      const reach=theta=>world.boom(look,cx*radius*cos(theta),radius*sin(theta),cz*radius*cos(theta))
      let angle=pitch
      let hit=reach(angle)
      const near=drive?5.85:ride?23:glide?3.2:2.25
      if(!photo&&hit*radius<near){
         // Look over railings instead of pressing the lens into the avatar.
         for(let a=pitch+.126;a<(drive||ride?1.28:.86)&&hit*radius<near;a+=.126){
            const alt=reach(a)
            if(alt>hit+.035&&(alt*radius>near*.92||drive||ride)){angle=a;hit=alt}
         }
      }
      let ideal=angle-pitch
      liftAngle=cut||photo?ideal:mix(liftAngle,ideal,ease(ideal>liftAngle?16:5.5,dt))
      if(abs(liftAngle-ideal)>.001){
         const candidate=reach(pitch+liftAngle)
         if(candidate*radius>=min(near*.61,hit*radius)){hit=candidate;angle=pitch+liftAngle}
         else liftAngle=ideal
      }
      help=cut||photo||hit<help?hit:mix(help,hit,ease(5.1,dt))
      const reachD=radius*help
      d=cos(angle)*reachD;dy=sin(angle)*reachD
      eye.set(look.x+cx*d,look.y+dy,look.z+cz*d)
      eye.y=max(.29,eye.y,floorAt(eye.x,eye.z)+.187)
      if(!cut&&!photo&&hit>=.999&&!drive){
        const easing=clamp(mix(camera.position.y,eye.y,ease(16,dt)),eye.y-.25,eye.y+.27)
        if(world.boom(look,cx*d,easing-look.y,cz*d)>.999)eye.y=easing
      }
      // Against a tall wall the eye moves into first person. Do not tilt down at the hat.
      showKid=drive||ride||reachD>1.94
      camera.position.copy(eye);camera.lookAt(look)
      camera.fov=(photo?photo.fov:56+narrow*7+(reduced.matches?0:speed*5.1))
      camera.updateProjectionMatrix()
      if(patio>0&&showKid){
        // Leave room ahead of the player for the back row of crops. Keep tap rays in sync.
        camera.projectionMatrix.elements[9]+=.214*patio*(1-.97*narrow)*smooth(.26,.63,pitch)
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      }
      cut=false
   }
   let shadows=0
   function draw(g,t,dt,title,photo,beat){
      hand.visible=false
      boat.award(!title&&g.s.dive?.cleared===3)
      parasol.visible=title||!g.s.sent
      if(title)titleShot(g,t,dt,beat)
      else{
        const {p,s}=g
        const first=g.first&&!photo
        if(!first)getCamera(g,dt,photo)
        const vx=camera.position.x-p.x,vz=camera.position.z-p.z,dx=s.boat.x-p.x,dz=s.boat.z-p.z
        const proj=(vx*dx+vz*dz)/max(.0001,vx*vx+vz*vz)
        const onDeck=s.mode==='foot'&&dx*dx+dz*dz<18
        boat.root.visible=s.mode==='boat'||onDeck||!!photo||!(p.y<7&&proj>.02&&proj<1.51&&Math.hypot(dx-proj*vx,dz-proj*vz)<2.94)
        boat.update(s.boat,t,s.mode==='boat'?g.speed:0,g.steer)
        if(s.mode==='ride')whale.update(p,t,g.steer)
        else whale.update(g.w,t)
        const whaleEye=dist(g.w,camera.position)
        whale.root.visible=dist(g.w,p)<392&&(s.mode==='ride'||abs(camera.position.y-g.w.y)>7||whaleEye>16)
        if(s.mode==='ride'&&camera.position.distanceTo(look)<9)whale.root.visible=false
        if(first)firstPerson(g,dt)
        kid.root.visible=showKid
        kid.pose(p,t,g.speed,s.mode,g.vy,boat.root,whale.root,g)
        sites.update(t,camera,s,photo?photo.hour:s.hour)
        sea.update(camera,t,photo?photo.hour:s.hour,p,s.boat,s.mode==='boat'?sat(abs(g.speed)/26):0,quality)
        fx.update(t,dt,g,camera.position,false)
      }
      vfx.draw(t,dt,g,camera.position,title,title?10.45:photo?photo.hour:g.s.hour,quality)
      garden(t,g,camera,title,photo,quality)
      neighbors.update(t,g,camera,dt,title)
      renderer.shadowMap.autoUpdate=quality==='high'||!!photo
      renderer.shadowMap.needsUpdate=shadows++%2===0||!!photo||title&&shadows<4
      renderer.render(scene,camera)
   }
   const project=(x,y,z)=>tmp.set(x,y,z).project(camera)
   return {scene,camera,renderer,draw,resize,sites,fx,vfx,project,cut:()=>{cut=true;help=1;liftAngle=0;whale.root.visible=true},get scale(){return current}}
}
