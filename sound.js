// Local Web Audio effects. All voices feed the same mute control.
let context,output,noise,enabled=true
try{enabled=localStorage.getItem('ocho-audio')!=='off'}catch{}
export const isOn=()=>enabled
export function audio(){return context?{context,output}:null}
export function unlock(){
  if(!window.AudioContext)return
  if(!context){
    context=new AudioContext()
    output=context.createGain()
    output.gain.value=enabled?.6:0
    output.connect(context.destination)
    noise=context.createBuffer(1,context.sampleRate,context.sampleRate)
    const samples=noise.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  }
  if(context.state==='suspended')context.resume().catch(()=>{})
}
export function toggleSound(){
  unlock();enabled=!enabled
  if(context)output.gain.setTargetAtTime(enabled?.6:0,context.currentTime,.015)
  try{localStorage.setItem('ocho-audio',enabled?'on':'off')}catch{}
  if(enabled)sound('click',1,1.2)
}
export function sound(kind,volume=1,pitch=1){
  if(!enabled||!context||volume<=0)return
  const c=context,now=c.currentTime
  function voice(type,start,end,dur,level,delay=0,attack=.003){
    const t=now+delay,g=c.createGain()
    let src,frequency
    if(type==='noise'){
      src=c.createBufferSource()
      src.buffer=noise;src.loop=true
      const f=c.createBiquadFilter();f.type='bandpass';f.Q.value=1
      src.connect(f);f.connect(g);frequency=f.frequency
    }else{src=c.createOscillator();src.type=type;src.connect(g);frequency=src.frequency}
    frequency.setValueAtTime(start*pitch,t)
    frequency.exponentialRampToValueAtTime(end*pitch,t+dur)
    g.gain.setValueAtTime(.0001,t)
    g.gain.linearRampToValueAtTime(level*volume,t+attack)
    g.gain.exponentialRampToValueAtTime(.0001,t+dur)
    g.connect(output);src.start(t);src.stop(t+dur+.01)
  }
  switch(kind){
    case 'click':voice('sine',770,470,.1,.18);voice('noise',5200,2000,.048,.14);break
    case 'bounce':voice('sine',215,48,.19,.32);voice('noise',1600,320,.12,.21);break
    case 'kick':voice('sine',144,39,.32,.63);voice('noise',2200,117,.18,.45);break
    case 'hit':voice('triangle',780,215,.075,.32);voice('sine',156,56,.17,.18);voice('noise',4600,800,.085,.34);break
    case 'whistle':voice('sine',1740,1980,.36,.12);voice('sine',1775,2100,.21,.08);break
    case 'boost':voice('sawtooth',60,230,.62,.075,0,.07);voice('noise',190,2900,.62,.18,0,.1);break
    case 'swoosh':voice('noise',390,3600,.24,.22,0,.06);break
    case 'crowd':voice('noise',740,1300,1.96,.25,0,.35);voice('noise',200,470,1.5,.35,0,.32);break
    case 'goal':[392,494,587,784].forEach((n,i)=>voice('triangle',n,n,.47,.19,i*.078));break
    case 'miss':voice('triangle',250,134,.28,.23);voice('triangle',177,94,.49,.15,.13);break
  }
}
