export class Soundscape{
 constructor(on){this.on=on;this.ready=false;this.active=false;this.mix=.66}
 volume(v){
   this.mix=Math.max(0,Math.min(1,v))
   if(this.ready){this.song.volume=this.mix;this.all.gain.value=this.mix*1.33}
 }
 start(){
   this.active=true
   if(!this.on)return
   try{
     if(!this.ready){
       const AudioWindow=window.AudioContext||window.webkitAudioContext
       const ctx=this.ctx=new AudioWindow()
       this.all=ctx.createGain();this.all.gain.value=this.mix*1.33;this.all.connect(ctx.destination)
       this.song=new Audio(__SONG__);this.song.loop=true;this.song.volume=this.mix
       const length=ctx.sampleRate*4
       const noise=this.noise=ctx.createBuffer(1,length,ctx.sampleRate)
       const pcm=noise.getChannelData(0)
       for(let i=0;i<length;i++)pcm[i]=Math.random()*2-1
       const wind=ctx.createBufferSource();wind.buffer=noise;wind.loop=true
       this.airs=ctx.createBiquadFilter();this.airs.type='lowpass';this.airs.frequency.value=490
       this.wind=ctx.createGain();this.wind.gain.value=.013
       wind.connect(this.airs).connect(this.wind).connect(this.all);wind.start()
       this.ready=true
     }
     if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
     this.song.play().catch(()=>{})
   }catch{}
 }
 stop(){this.active=false;if(this.ready){this.song.pause();this.ctx.suspend().catch(()=>{})}}
 tick(t,speed,mode,muted){
    if(!this.ready||!this.active||!this.on)return
    const v=Math.min(1,Math.abs(speed)/31),wave=mode==='boat'||mode==='swim',fly=mode==='ride'||mode==='glide'
    this.wind.gain.setTargetAtTime((.007+(wave?.024:fly?.017:0)+v*.045)*(1+Math.sin(t*1.69)*.19)*(muted?.35:1),this.ctx.currentTime,.32)
    this.airs.frequency.setTargetAtTime(420+(fly?320:0)+v*487,this.ctx.currentTime,.36)
    this.song.volume+=(this.mix*(muted?.39:1)-this.song.volume)*.047
 }
 play(kind){
   if(!this.on||!this.ready||!this.active)return
   const ctx=this.ctx,t=ctx.currentTime,g=ctx.createGain()
   const bell=kind==='find'||kind==='beacon'||kind==='ui'
   let duration=kind==='beacon'?1.7:kind==='find'?.7:kind==='launch'?1.42:kind==='splash'?.62:kind==='sail'?.39:.142
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(bell?(kind==='ui'?.036:.085):.11,t+.019);g.gain.exponentialRampToValueAtTime(.0001,t+duration);g.connect(this.all)
   if(bell){
     const f=kind==='find'?1320:kind==='ui'?594:772
     for(let j=0;j<(kind==='ui'?1:3);j++){
       const os=ctx.createOscillator(),amp=ctx.createGain()
       amp.gain.value=[1,.37,.18][j]
       os.frequency.value=f*[1,2.025,3.44][j];os.type='sine'
       os.connect(amp).connect(g);os.start(t);os.stop(t+duration)
     }
   }else{
     const n=ctx.createBufferSource(),bp=ctx.createBiquadFilter();n.buffer=this.noise;bp.type='bandpass'
     bp.frequency.setValueAtTime(kind==='splash'?1204:341,t);bp.frequency.exponentialRampToValueAtTime(kind==='splash'?280:2100,t+duration*.76)
     n.connect(bp).connect(g);n.start(t,Math.random());n.stop(t+duration)
   }
 }
}
