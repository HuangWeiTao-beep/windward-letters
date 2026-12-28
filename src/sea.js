import * as T from 'three'
import {V,C,group,Batch,halo} from './geo.js'
import {lands,height,rng,TAU,clamp,smooth,mix} from './world.js'
const {sin,cos,PI,sqrt,pow}=Math
function mapOfDepth(){
 const size=1536,span=1200,k=size/span,data=new Uint8Array(size*size)
 for(let i of lands){
   const ox=i.x+span*.5,oz=i.z+span*.5,max=i.r*1.4
   for(let iz=Math.floor((oz-max)*k);iz<=(oz+max)*k;iz++)for(let ix=Math.floor((ox-max)*k);ix<=(ox+max)*k;ix++){
      const x=(ix+.5)/k-ox,z=(iz+.5)/k-oz
      const h=height(i,x,z)
      data[iz*size+ix]=Math.max(data[iz*size+ix],clamp((h+5)*28,0,255))
   }
 }
 const t=new T.DataTexture(data,size,size,T.RedFormat)
 t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t
}
function seaNoise(){
 let rand=rng(3190),size=256,data=new Uint8Array(size*size*4)
 for(let channel=0;channel<4;channel++){
    let n=[12,26,64,156][channel]
    let vals=Array.from({length:n*n},()=>rand())
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
       let u=x*n/size,v=y*n/size,X=Math.floor(u),Y=Math.floor(v)
       let a=smooth(0,1,u-X),b=smooth(0,1,v-Y)
       const get=(i,j)=>vals[(i%n)+(j%n)*n]
       data[4*(y*size+x)+channel]=255*mix(mix(get(X,Y),get(X+1,Y),a),mix(get(X,Y+1),get(X+1,Y+1),a),b)
    }
 }
 let t=new T.DataTexture(data,size,size)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
 return t
}
const shared=[
'uniform float tm, light, dusk;',
'uniform vec3 sunD, horizon;',
'uniform sampler2D tex;',
'varying vec3 wp;',
'float fb(vec2 p){vec4 n=texture2D(tex,p);return dot(n,vec4(.52,.26,.15,.07));}',
'float sat(float x){return clamp(x,0.,1.);}'
].join('\n')+'\n'
const VSsky='varying vec3 wp; void main(){wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}'
const FSsky=shared+[
 'float hsh(vec2 v){vec3 a=fract(v.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}',
 'float sparkle(vec2 p,float n){vec2 cell=floor(p*n);float v=hsh(cell);vec2 xy=fract(p*n)-.12-.76*vec2(hsh(cell+2.42),hsh(cell-7.03));return smoothstep(.8,.97,v)*(1.-smoothstep(.001,.084,length(xy)))*(.78+.22*sin(2.*tm+v*87.));}',
 'void main(){',
 ' vec3 d=normalize(wp); float h=max(0.,d.y);',
 ' vec3 top=mix(vec3(.032,.054,.185),vec3(.025,.287,.71),light);',
 ' vec3 mid=mix(vec3(.095,.17,.354),vec3(.161,.616,.916),light);',
 ' top=mix(top,vec3(.22,.215,.52),dusk*.7);mid=mix(mid,vec3(.92,.474,.446),dusk*.68);',
 ' vec3 sky=mix(horizon,mid,smoothstep(-.028,.32,h));sky=mix(sky,top,smoothstep(.16,.94,h));',
 ' float so=max(0.,dot(d,sunD));',
 ' sky+=vec3(1.,.83,.55)*(pow(so,12.)*.22+pow(so,230.)*.45)*(.5+.5*light);',
 ' sky=mix(sky,vec3(1.,.991,.81),smoothstep(.99855,.99886,so));',
 ' if(light<.995){',
 '  vec2 ss=d.xz/(1.+h);',
 '  float stars=sparkle(ss,70.)+.66*sparkle(ss+.43,145.);',
 '  sky+=vec3(.94,1.,1.12)*stars*(1.-light)*smoothstep(.045,.26,h);',
 '  float t=tm*.043;float k=d.x*.8+d.z*.56;',
 '  float curve=.312+.064*sin(k*6.4+t)+.048*cos(k*11.+t*.7)+.035*sin(k*3.4-t*2.3);',
 '  float height=h-curve;float band=(1.-smoothstep(.0,.27,abs(height)))*smoothstep(-.032,.009,height);',
 '  float hue=fb(vec2(k*.45+t*.036,height*.044));',
 '  float shade=.61+.55*texture2D(tex,vec2(k*.89+t*.043+height*.072,t*.044)).b;',
 '  sky+=mix(vec3(.02,.59,.4),vec3(.30,.12,.61),smoothstep(.01,.172,height+.04*(hue-.5)))*band*shade*hue*(1.-light)*(.35+.65*smoothstep(.0,.9,-d.z));',
 ' }',
 ' if(d.y>.005){',
 ' vec2 p=d.xz/(h+.045)*vec2(.084,.105)+vec2(.00085*tm,.0);',
 ' float f=fb(p)*.79+fb(p*2.9-.001*tm)*.21;',
 ' float f2=fb(p+vec2(.0,.008));',
 ' float c=smoothstep(.54,.567,f)*smoothstep(.01,.13,h)*(1.-smoothstep(.57,.98,h));',
 ' vec3 cloud=mix(vec3(.755,.895,.999),vec3(1.,.997,.936),smoothstep(.50,.617,f2));',
 ' cloud=mix(cloud,vec3(1.,.77,.59),dusk*.68)*mix(vec3(.175,.224,.416),vec3(1.),light);',
 ' sky=mix(sky,cloud,c*(.37+.39*light));',
 ' sky+=smoothstep(.61,.71,fb(p*vec2(.5,2.1)))*.075*light;',
 ' }gl_FragColor=vec4(sky,1.);}'
].join('\n')
const VSsea=shared+[
 'void main(){vec3 v=position;v.xz+=cameraPosition.xz;',
 ' v.y=.072*sin(v.x*.65+v.z*.27+tm*1.35)+.046*sin(v.x*.37-v.z*.62+tm*1.62)+.033*sin(v.z*1.65+tm*2.1);',
 ' wp=v;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}'
].join('\n')
const FSsea=shared+[
'uniform sampler2D depths;',
'uniform vec3 sail;',
'uniform float boosted, level;',
'void main(){',
' vec3 v=wp-cameraPosition;float dst=length(v); v/=max(dst,.001);float side=pow(1.-abs(v.y),4.);',
' vec2 p=wp.xz;float t=tm;',
' vec4 r1=texture2D(tex,p*vec2(.022,.037)+vec2(.003,-.005)*t);',
' vec4 r2=texture2D(tex,(p+vec2(.06,.25)*t)*vec2(.037,-.073));',
' float ripple=dot((r1+r2)*.5,vec4(.42,.29,.2,.09));',
' float windDetail=1.-smoothstep(26.,145.,dst);',
' vec2 warp=texture2D(tex,p*.0021+vec2(.00091,-.00048)*t).rg-.5;',
' vec2 wav=vec2(p.x*.65+p.y*.27+t*1.35,p.x*.37-p.y*.62+t*1.62)+warp*vec2(4.2,5.36);',
' float sw=(sin(wav.x)+.81*sin(wav.y))*mix(.055,1.,windDetail);',
' float h=texture2D(depths,(p+vec2(ripple-.5,sw*.19)*.95)/1200.+.5).r*9.107-5.;',
' float shallow=smoothstep(-4.95,.0,h);',
' float shoal=fb(p*.002+vec2(.0,t*.00034));',
' vec3 water=mix(vec3(.018,.353,.65),vec3(.01,.743,.776),smoothstep(.25,.74,shoal));',
' water=mix(water,vec3(.196,.878,.818),shallow);water=mix(water,vec3(.70,.966,.821),smoothstep(-1.05,.24,h));',
' water+=vec3(.09,.106,.09)*((ripple-.5)*1.13+sw*.15);',
' water+=vec3(.043,.079,.066)*smoothstep(.57,.587,ripple+.042*sw);',
' water=mix(water,vec3(.18,.664,.823),.5*side);',
' float n=ripple+.042*sw;float line=(smoothstep(.666,.701,n)+smoothstep(.71,.738,r1.r)*smoothstep(.73,.776,r2.g))*(1.-smoothstep(40.,138.,dst));',
' float x=h+ripple*.55+sw*.07+.09*sin(t*2.);',
' float local=1.-smoothstep(42.,136.,dst);',
' vec2 dr=p-sail.xz;',
' vec2 boat=vec2(dr.x*cos(sail.y)+dr.y*sin(sail.y),dr.y*cos(sail.y)-dr.x*sin(sail.y));',
' float hull=length(boat*vec2(.71,.345));',
' float glow=exp(-hull*.51);',
' float cap=sin(7.7*h-t*1.84+1.48*ripple+sw*.5);',
' float run=smoothstep(-1.48,-.48,h);',
' vec3 fray=texture2D(tex,(p+vec2(t*.31,t*.17))*.068).rgb;',
' if(h> -4.82 && level>.5){',
'   vec2 f=p*.024+.011*vec2(sw,ripple*2.);',
'   vec3 a=texture2D(tex,f+.006*t).rgb;',
'   vec3 b=texture2D(tex,-f*1.21+vec2(t*.003,-t*.004)).rgb;',
'   float veins=1.-smoothstep(.013,.089,abs(dot(a-b,vec3(.52,.31,.17))));',
'   water+=vec3(.117,.164,.129)*veins*shallow*local*(.54+.42*fray.x);',
' }',
' float foam=smoothstep(.021,.185,x)+.7*(1.-smoothstep(.015,.08,abs(x+.27+.12*sin(t+p.x*.3+p.y*.42))))*smoothstep(.34,.58,r1.r);',
' foam+=.4*smoothstep(-2.,-.5,h)*smoothstep(.6,.72,ripple);',
' foam+=.64*smoothstep(-1.65,-.39,h)*smoothstep(.71,.962,cap+fray.g*.36)*smoothstep(.34,.74,fray.x);',
' float floatline=abs(hull-1.03-.09*sw);',
' foam+=local*(1.-smoothstep(.06,.26,floatline))*(.52+.47*boosted)*smoothstep(.21,.6,fray.g);',
' water=mix(water,vec3(.906,1.,.97),sat(foam+line*.53));',
' vec3 norm=normalize(vec3((r1.r-.5)*.45+(r2.b-.5)*.34,.91,(r1.g-.5)*.55+(r2.r-.5)*.41));',
' norm=normalize(norm+vec3(.065*(fray.y-.5)+.037*cos(wav.x)*windDetail,0.,.078*(fray.z-.5)+.041*cos(wav.y)*windDetail));',
' vec3 refl=reflect(v,norm);float sun=sat(dot(refl,sunD));',
' float glitter=smoothstep(.89,.98,r2.r*.49+fray.g*.51)*(1.-smoothstep(16.,90.,dst));',
' water+=vec3(.28,.21,.05)*glitter;',
' water=mix(water,vec3(.54,.85,1.),smoothstep(.26,.56,refl.y)*.148*(.43+.57*r2.x));',
' float gleam=pow(sun,22.)*.14+smoothstep(.995,.999,sun)*.97+smoothstep(.969,.988,sun)*.31;',
' vec3 tint=mix(vec3(.22,.29,.52),vec3(1.),light);tint=mix(tint,vec3(.84,.64,.71),dusk*.62);',
' float glint=smoothstep(.53,.81,dot(normalize(v.xz+.0001),normalize(sunD.xz)));',
' float path=glint*smoothstep(.585,.73,ripple+.11*sw+.09*fray.z+.084*warp.x)*smoothstep(.0,.46,side);',
' water=water*tint+mix(vec3(.6,.84,1.),vec3(1.,.88,.6),light)*(gleam*(.49+.51*light)*mix(.51,1.,windDetail)+path*.22);',
' water=mix(water,vec3(1.,.689,.326),.52*dusk*path);',
' water+=vec3(.02,.36,.43)*(1.-light)*glow*(.56+1.64*boosted)*(.46+fray.g);',
' water+=vec3(.0,.26,.32)*(1.-light)*sat(foam)*(.41+fray.x);',
' water+=vec3(.02,.27,.32)*smoothstep(-3.,-.2,h)*(1.-light);',
' water+=vec3(.0,.19,.18)*smoothstep(.57,.696,n)*smoothstep(.29,.72,shoal)*(1.-light);',
' water=mix(water,horizon,smoothstep(115.,580.,dst)*.96);',
' gl_FragColor=vec4(water,1.);}'
].join('\n')
function seaMesh(u) {
 const n=178,p=[],idx=[]
 const coord=x=>Math.sign(x)*(.12*Math.abs(x)+.88*Math.pow(Math.abs(x),2.62))*850
 for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){
   p.push(coord(x/(n/2)-1),0,coord(y/(n/2)-1))
   let k=x+y*(n+1)
   if(x&&y)idx.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx)
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,vertexShader:VSsea,fragmentShader:FSsea,side:T.DoubleSide}))
 m.frustumCulled=false;m.renderOrder=1;return m
}
export function createSea(scene){
 const u={sail:{value:V()},boosted:{value:0},level:{value:1},tm:{value:0},light:{value:1},dusk:{value:0},tex:{value:seaNoise()},depths:{value:mapOfDepth()},sunD:{value:V(-.65,.42,-.64).normalize()},horizon:{value:V(.74,.91,.99)}}
 const sky=new T.Mesh(new T.SphereGeometry(1,40,24),new T.ShaderMaterial({uniforms:u,vertexShader:VSsky,fragmentShader:FSsky,side:T.BackSide,depthWrite:false}))
 sky.frustumCulled=false;sky.renderOrder=-10
 scene.add(sky,seaMesh(u))
 const hemi=new T.HemisphereLight(0xfff9ee,0x9baeca,1.85),sun=new T.DirectionalLight(0xfff0d1,2.28)
 sun.castShadow=true;sun.shadow.mapSize.setScalar(1536)
 Object.assign(sun.shadow.camera,{left:-58,right:58,top:58,bottom:-58,near:.5,far:244})
 sun.shadow.normalBias=.055;sun.shadow.bias=-.00036;sun.shadow.radius=2
 scene.add(hemi,sun,sun.target)
 scene.fog=new T.FogExp2(0xbce7ff,.00445)
 const rand=rng(4172),clouds=group(scene),b=new Batch()
 for(let k=0;k<44;k++){
    const a=rand()*TAU,d=340+rand()*170,x=sin(a)*d,z=cos(a)*d,y=15+rand()**2*66,w=20+rand()*37
    for(let j=0;j<9;j++){
       let u=rand()-.5
       b.blob(x+u*2*w,y+rand()*4,z+rand()*w*.6,w*(.25+rand()*.46),w*(.08+rand()**2*(.54-Math.abs(u)*.8)),w*.45,0xfafaff,2,rand())
    }
 }
 const puffMat=new T.ShaderMaterial({uniforms:u,vertexShader:'varying vec3 n; void main(){n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 n;uniform float light,dusk;uniform vec3 horizon;void main(){float f=smoothstep(-.22,.46,n.y-.26*n.x);vec3 p=mix(vec3(.65,.815,.946),vec3(1.,.994,.95),f);p=mix(p,vec3(.94,.66,.63),dusk*.78);gl_FragColor=vec4(mix(horizon,p*mix(vec3(.14,.219,.433),vec3(1.),light),.75),1.);}'})
 b.finish(clouds,puffMat,false)
 const lantern=new T.PointLight(0xffb955,0,13,1.7);scene.add(lantern)
 const dayS=C(0xfff9ef),nightS=C(0x667bb9),warmS=C(0xffbc8a),puffD=C(0xfffdfb),puffN=C(0x303d6b)
 const horizonDay=V(.765,.91,.973),horizonNight=V(.165,.26,.49),horizonDusk=V(1,.742,.52)
 let old=-1
 function update(camera,time,hour,center,boat,boost=0,quality='auto') {
    u.sail.value.set(boat?.x??-7,boat?.yaw??.26,boat?.z??106)
    u.boosted.value=boost;u.level.value=quality==='low'?0:1
    sky.position.copy(camera.position)
    clouds.position.copy(camera.position);clouds.rotation.y=time*.0012
    u.tm.value=time
    if(hour!==old) {
      old=hour
      const a=(hour-6)*PI/12,h=sin(a),light=smooth(-.28,.22,h),dusk=1-smooth(0,.37,Math.abs(h+.015))
      u.light.value=light;u.dusk.value=dusk
      u.sunD.value.set(-.82*cos(a),.1+Math.abs(h)*.53,-.7).normalize()
      const H=u.horizon.value.copy(horizonNight).lerp(horizonDay,light).lerp(horizonDusk,dusk*.77)
      scene.fog.color.setRGB(H.x,H.y,H.z,T.SRGBColorSpace)
      hemi.color.copy(nightS).lerp(dayS,light).lerp(warmS,dusk*.45)
      hemi.groundColor.set(0x90a4c1).multiplyScalar(.38+.62*light)
      hemi.intensity=1.34+light*.54
      sun.color.set(0xb7d9ff).lerp(C(0xfff2d6),light).lerp(C(0xffa86e),dusk*.84)
      sun.intensity=.88+light*1.41
      lantern.intensity=21*(1-light)
      
    }
    const dx=Math.floor(center.x*.32)*3.125,dz=Math.floor(center.z*.32)*3.125
    lantern.position.set(center.x+.85,center.y+3.23,center.z+1.68)
    sun.position.set(dx-53,103,dz+41);sun.target.position.set(dx,7,dz)
 }
 return {update,sun,u}
}
