import * as T from './three.js'

// World coordinates are metres. The player's end is at positive z.
const PI = Math.PI, TAU = 2 * PI, clamp = (n, a, b) => Math.max(a, Math.min(b, n))
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const lime = 0xc2ff38, red = 0xff4733, coal = 0x152032, snow = 0xfff9e6
const width = 19, end = 31, gate = 6.3, crossbar = 5, radius = .64
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

function canvasMap(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  paint(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
function child(parent, obj = new T.Group(), x = 0, y = 0, z = 0) {
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
const mesh = (p, g, m, ...xyz) => child(p, new T.Mesh(g, m), ...xyz)

// Consolidate coloured parts into a single vertex buffer per moving assembly.
function batch(parent, unlit = false) {
  const pos = [], nor = [], col = [], indices=[]
  const q = new T.Quaternion(), tmp = V(), c = new T.Color()
  const m=new T.Matrix4(), n=new T.Matrix3(), angles=new T.Euler()
  const boxGeom = new T.BoxGeometry(), sphere = new T.SphereGeometry(1, 12, 9)
  const cylinder = new T.CylinderGeometry(1, 1, 1, 8), vertical = V(0,1,0)
  function add(geom, color, center, size, rotation) {
    m.compose(center, rotation || q.identity(), size)
    n.getNormalMatrix(m)
    c.set(color)
    const base=pos.length/3, attr=geom.attributes
    for(let i=0;i<(geom.index?.count ?? attr.position.count);i++){
      indices.push(base + (geom.index ? geom.index.getX(i) : i))
    }
    for(let j=0;j<attr.position.count;j++) {
      tmp.fromBufferAttribute(attr.position,j).applyMatrix4(m)
      pos.push(tmp.x, tmp.y, tmp.z)
      tmp.fromBufferAttribute(attr.normal,j).applyNormalMatrix(n)
      nor.push(tmp.x,tmp.y,tmp.z)
      col.push(c.r,c.g,c.b)
    }
  }
  function box(x,y,z,w,h,d,color,ax=0,ay=0,az=0) {
    add(boxGeom,color,V(x,y,z),V(w,h,d),q.setFromEuler(angles.set(ax,ay,az)))
  }
  function oval(x,y,z,w,h,d,color,ax=0) {
    add(sphere,color,V(x,y,z),V(w,h,d),q.setFromAxisAngle(V(1),ax))
  }
  function rod(x,y,z,X,Y,Z,r,color) {
    const axis = V(X-x,Y-y,Z-z), len = axis.length()
    add(cylinder,color,V((X+x)/2,(Y+y)/2,(Z+z)/2),V(r,len,r),q.setFromUnitVectors(vertical,axis.normalize()))
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setIndex(indices)
    for (const [name, arr] of [['position',pos],['normal',nor],['color',col]]) g.setAttribute(name,new T.Float32BufferAttribute(arr,3))
    const material = unlit ? new T.MeshBasicMaterial({vertexColors:true}) :
      new T.MeshPhongMaterial({vertexColors:true, shininess:20, specular:0x16171b})
    return mesh(parent,g,material)
  }
  return {box,oval,rod,add,finish}
}

function bike(root, team, id, shadowMap) {
  const bike = child(root), frame = child(bike)
  const main = team ? red : lime, secondary = team ? 0x7f1732 : 0x006368
  const steel = 0xbec7cf, dark = 0x11101a, gold = 0xffa429
  const b = batch(frame), {box,rod,oval} = b
  const wheels = []
  for (let d of [-1,1]) {
    const wheel = child(frame, new T.Group(),0,.41,d*.87)
    const w = batch(wheel)
    const q = new T.Quaternion().setFromAxisAngle(V(0,1),PI/2)
    w.add(new T.TorusGeometry(.321,.078,7,24),dark,V(),V(1,1,1),q)
    w.add(new T.TorusGeometry(.25,.022,5,24),main,V(),V(1,1,1),q)
    w.rod(-.105,0,0,.105,0,0,.087,steel)
    for(let j=0;j<20;j++) {
      let a = j*TAU/20, y=Math.cos(a), z=Math.sin(a)
      w.box(0,y*.389,z*.389,.13,.044,.056,0x282639,a)
      if(!(j%2)) w.rod((j%4?.062:-.062),0,0,0,y*.25,z*.25,.009,steel)
    }
    w.finish(); wheels.push(wheel)
    // Suspension, engine, mudguards and rider's legs
    rod(d*.10,.41,-.87,d*.10,1.32,-.52,.044,gold)
    rod(d*.10,.41,-.87,d*.10,.69,-.76,.049,steel)
    rod(d*.11,.41,.87,d*.14,.54,-.02,.05,steel)
    rod(d*.14,.54,-.02,d*.12,1.18,-.53,.046,coal)
    box(d*.16,.88,-.34,.12,.39,.47,main,-.38)
    box(d*.205,.82,-.30,.055,.078,.42,secondary,-.38)
    box(d*.136,1.008,.48,.115,.25,.53,snow,.17)
    rod(d*.15,1.22,.16,d*.258,.89,-.22,.132,coal)
    oval(d*.246,.9,-.19,.13,.15,.15,main)
    rod(d*.258,.87,-.2,d*.26,.53,.018,.102,snow)
    rod(d*.26,.76,-.137,d*.26,.59,-.028,.111,secondary)
    box(d*.26,.535,-.045,.188,.135,.3,coal)
    // Jersey sleeves
    rod(d*.176,1.648,-.06,d*.34,1.45,-.14,.098,main)
    oval(d*.178,1.636,-.055,.114,.109,.134,main)
    rod(d*.34,1.45,-.14,d*.353,1.30,-.46,.077,coal)
    oval(d*.353,1.30,-.46,.087,.078,.079,secondary)
  }
  box(0,.72,-.045,.33,.42,.43,dark)
  for(let j=0;j<4;j++) box(0,.618+j*.069,-.09,.372,.028,.31,steel)
  box(0,1,.015,.34,.19,.93,secondary,.05)
  box(0,1.091,.095,.365,.099,.88,dark,.06)
  box(0,1.13,.737,.325,.077,.766,main,.17)
  box(0,.974,-.918,.298,.081,.75,main,.036)
  box(0,1.146,-.672,.347,.334,.073,snow,-.34)
  rod(.157,.887,.033,.212,1.01,.922,.071,steel)
  rod(.212,1.01,.918,.215,1.023,.986,.065,dark)
  rod(-.415,1.29,-.458,.415,1.29,-.458,.034,coal)
  rod(0,1.204,.136,0,1.587,-.046,.201,id%2?secondary:main)
  box(0,1.458,.062,.385,.435,.25,id%2?secondary:main,-.41)
  box(0,1.5,.211,.29,.327,.056,coal,-.41)
  oval(0,1.881,-.153,.24,.24,.27,id%2?snow:main)
  box(0,1.8,-.259,.408,.138,.383,coal)
  box(0,1.835,-.428,.358,.088,.06,0x00b3cf)
  box(0,1.751,-.39,.35,.089,.18,main,.126)
  for (let d of [-1,1]) box(d*.222,1.86,-.188,.04,.073,.262,coal)
  box(0,2.017,-.354,.43,.031,.34,secondary,-.12)
  box(0,2.038,-.383,.37,.026,.302,main,-.12)
  box(0,1.904,.091,.272,.079,.045,coal)
  b.finish()
  const plate = canvasMap(128,128,(c,w,h)=>{
    c.fillStyle='#152032'; c.fillRect(0,0,w,h)
    c.fillStyle='#fff'; c.font='italic 900 89px sans-serif'
    c.textAlign='center';c.fillText(['08','19','12','24'][id],64,97)
  })
  const no = mesh(frame,new T.PlaneGeometry(.263,.296),new T.MeshBasicMaterial({map:plate}),0,1.51,.244)
  no.rotation.x=-.41
  const stick = child(frame,new T.Group(),.35,1.31,-.455)
  const m = batch(stick)
  m.rod(0,0,0,1.39,0,0,.031,0xf9cc85)
  m.rod(0,0,0,.277,0,0,.046,coal)
  m.rod(1.362,0,-.233,1.362,0,.233,.093,secondary)
  m.rod(1.362,0,-.14,1.362,0,.14,.105,snow)
  m.finish()
  const shadow = mesh(root,new T.PlaneGeometry(2.5,3.6),shadowMap)
  shadow.rotation.x=-PI/2
  return {bike,frame,wheels,stick,shadow}
}

function arena(scene, rnd) {
  scene.fog = new T.FogExp2(0xffc59d,.0098)
  const dome = mesh(scene,new T.SphereGeometry(232,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 v;
      void main(){v=position-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec3 v;
      void main(){
        vec3 n=normalize(v);
        float h=max(0.,n.y);
        vec3 rgb=mix(vec3(1.,.58,.34),vec3(.105,.42,.72),smoothstep(.01,.38,h));
        rgb=mix(rgb,vec3(.03,.11,.32),smoothstep(.3,.92,h));
        float d=distance(n,normalize(vec3(-.52,.235,-1.)));
        rgb+=vec3(1.,.58,.25)*(.15/(.07+d)+.43*exp(-11.*d));
        rgb+=vec3(1.)*(1.-smoothstep(.051,.053,d));
        gl_FragColor=vec4(rgb,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  dome.renderOrder=-5
  child(scene,new T.HemisphereLight(0xfff6fb,0xffb69a,1.68))
  child(scene,new T.DirectionalLight(0xffebc9,2.36),-22,34,-15)
  child(scene,new T.DirectionalLight(0xb4dfff,.59),18,10,25)
  const dirt = canvasMap(1024,1536,(c,w,h)=>{
    const pixels=c.createImageData(w,h)
    for(let i=0;i<pixels.data.length;i+=4) {
      const n=(rnd()+rnd()-1)*48
      pixels.data[i]=178+n; pixels.data[i+1]=104+n; pixels.data[i+2]=62+n; pixels.data[i+3]=255
    }
    c.putImageData(pixels,0,0)
    for(let j=0;j<1200;j++) {
      const size=rnd()*68
      c.fillStyle=j%2?'#ffcd8c11':'#44100c0d'
      c.beginPath(); c.ellipse(rnd()*w,rnd()*h,size,size/2.4,rnd()*PI,0,TAU); c.fill()
    }
    // Overlapping skid marks and dusty patches on the racing line
    for(let j=0;j<325;j++) {
      c.save();c.translate(rnd()*w,rnd()*h)
      c.rotate(rnd()*.8-.4)
      c.setLineDash(j%3 ? [4,2] : [])
      c.strokeStyle=j%4?'#42140a24':'#ffc4883b';c.lineWidth=rnd()*5+2
      c.beginPath(); c.arc(j%2?234:-234,0,234,j%2?2.3:-.88,j%2?3+rnd()*1.06:rnd()*1.06); c.stroke()
      c.restore()
    }
    c.scale(w/40,h/64); c.translate(20,32)
    c.strokeStyle='#ffeaceb0';c.lineWidth=.14
    c.strokeRect(-18.5,-30.5,37,61)
    c.beginPath();c.moveTo(-18.5,0);c.lineTo(18.5,0);c.stroke()
    c.beginPath();c.arc(0,0,6.4,0,TAU);c.stroke()
    for(let s of [-1,1]) {
      c.beginPath();c.arc(0,30.5*s,10.8,s>0?PI:0,s>0?TAU:PI);c.stroke()
      c.save();c.translate(0,30.5*s);c.scale(1,-s)
      c.fillStyle=s>0?'#aeef4033':'#ff422e36';c.fillRect(-6,0,12,3)
      const grad=c.createLinearGradient(0,0,0,2.8)
      grad.addColorStop(0,'#380e0f88');grad.addColorStop(1,'#380e0f00')
      c.fillStyle=grad; c.fillRect(-18.5,0,12.2,3);c.fillRect(6.3,0,12.2,3)
      c.restore()
      const border=c.createLinearGradient(s*19,0,s*16,0)
      border.addColorStop(0,'#26070c91');border.addColorStop(1,'#26070c00')
      c.fillStyle=border;c.fillRect(16*s,-31,3*s,62)
      for(let j=-26;j<=26;j+=4){
        c.fillStyle='#ffdc9f64';c.beginPath();c.moveTo(s*17,j);c.lineTo(s*17,j-2);c.lineTo(s*17.62,j-1);c.fill()
      }
    }
  })
  mesh(scene,new T.PlaneGeometry(40,64),new T.MeshLambertMaterial({map:dirt})).rotation.x=-PI/2
  const build=batch(scene), glow=batch(scene,true)
  const {box,rod}=build
  box(0,-.15,0,330,.2,330,0xb46744)
  // Sandstone mesas, dark strata, distant spires and saguaros
  for(let k=0;k<48;k++){
    const a=rnd()*TAU, rad=72+rnd()*65, x=Math.sin(a)*rad, z=Math.cos(a)*rad
    const h=7+rnd()*24, w=5+rnd()*18
    // Offset individual rock layers to break up the silhouette.
    const drift=Math.sin(x*z)*.09, side=Math.sin(z)*.28
    let sliceY=0
    for(let j=0;j<5;j++) {
      const H=h*[.43,.25,.09,.18,.05][j]
      const rock=new T.CylinderGeometry(w*(1-j*.125),w*(1.10-j*.125),H,10)
      const p=rock.attributes.position
      for(let m=0;m<p.count;m++){
        const angle=Math.atan2(p.getZ(m),p.getX(m))
        const scale=1+Math.sin(x+3*angle)*.083+Math.sin(z+7*angle)*.078
        p.setXYZ(m,p.getX(m)*scale+p.getY(m)*drift,p.getY(m),p.getZ(m)*scale)
      }
      rock.computeVertexNormals()
      build.add(rock,[0xb35734,0x914336,0xc56a43,0xac5134,0xd57b4a][j],V(x+(sliceY+H*.5)*drift,sliceY+H/2,z),V(1,1,.74+side))
      sliceY+=H
    }
  }
  for(let i=0;i<60;i++) {
    const x=(i%2?1:-1)*(28+rnd()*32), z=rnd()*140-70, h=2+rnd()*5
    rod(x,0,z,x,h,z,.26,0x235343)
    for(let s of [-1,1]){
      const y=h*(.23+.31*rnd())
      rod(x,y,z,x+.8*s,y,z,.15,0x235343)
      rod(x+.8*s,y-.12,z,x+.8*s,y+h*.32,z,.15,0x235343)
    }
  }
  const home = batch(scene)
  // Inflatable goal frames, catch nets and the perimeter
  for(const side of [-1,1]){
    const goal=side===1?home:build
    const z=side*end, accent=side>0?lime:red
    for(let s of [-1,1]){
      goal.box(s*(width+gate)*.5,.8,z,(width-gate),1.6,.48,coal)
      goal.box(s*(width+gate)*.5,1.59,z,(width-gate),.105,.53,accent)
      goal.rod(s*gate,0,z,s*gate,5,z,.24,accent)
      goal.rod(s*gate,5,z,s*gate,3.9,side*34,.105,snow)
      for(let y=.5;y<4;y+=.5) goal.rod(s*gate,y,z,s*gate,y,side*34,.021,snow)
    }
    goal.rod(-gate,5,z,gate,5,z,.24,accent)
    for(let j=-6;j<=6;j+=.5) goal.rod(j,0,side*34,j,3.92,side*34,.021,snow)
    for(let j=.5;j<4;j+=.5) goal.rod(-gate,j,side*34,gate,j,side*34,.021,snow)
    box(side*width,.8,0,.5,1.6,end*2,coal)
    for(let i=-30;i<31;i+=2){
      glow.box(side*width,1.635,i,.52,.127,1.95,i>0?lime:red)
      box(side*(width-.25),.15,i,.097,.3,1.89,i%4?0x212632:0xf7e2cd)
    }
    // Two-way jumps on the wings
    for (let s of [-1,1]) {
      let a=s*.32
      box(side*13,.30,s*2.1,5,1.0,4.65,0xbc6c3b,a)
      for(let off of [-2.41,2.41]) box(side*13+off,.795,s*2.1,.18,.11,4.46,0xffbf3f,a)
      for(let j=0;j<3;j++) for(let f of [-1,1]){
        let Z=j+1.2
        glow.box(side*13+f*.56,1.57-Z*.33,s*Z,1.32,.044,.164,0xffe5aa,s*.32,-s*f*.42)
      }
    }
    for(let j of [-24,0,24]){
      const x=side*23
      rod(x,0,j,x,12,j,.187,coal)
      for(let i=-1;i<=1;i++){
        box(x,11.8,j+i*1.2,.32,2.44,1.2,coal)
        for(let y=11;y<13;y+=.79) glow.box(x-side*.18,y,j+i*1.2,.04,.55,.85,0xfff6b9)
      }
    }
    for(let j of [-15,15]) {
      for(let i=0;i<6;i++){
        box(side*(21+i),.56+i*.67,j,1.26,.72,20,0x393949)
        for(let k=0;k<24;k++){
          if(rnd()<.12)continue
          const color=[red,lime,coal,snow,0x1672ac,0xe99a29][Math.floor(rnd()*6)]
          let z=j+k*.806-9.42, y=1.22+i*.67+rnd()*.19
          box(side*(21+i),y,z,.41,.66,.49,color)
          box(side*(21+i),y+.46,z,.29,.31,.31,k%3?0x975242:0xe3ad7b)
        }
      }
      box(side*24,6.52,j,7,.22,21,coal,0,0,side*.14)
      box(side*20.53,6.08,j,.197,.44,21,0xff9e22)
      for(let k of [-9,9]) rod(side*23,0,j+k,side*23,6.5,j+k,.125,coal)
    }
  }
  build.finish();glow.finish()

  const ads = new T.MeshBasicMaterial({map:canvasMap(768,128,(c,w,h)=>{
    c.fillStyle='#131d2a';c.fillRect(0,0,w,h)
    c.font='italic 900 85px sans-serif'; c.textAlign='center'
    c.fillStyle='#f9f5df'; c.fillText('OCHO',228,93)
    c.fillStyle='#fdb83b'; c.fillText('///  MX',541,93)
  })})
  for(let s of [-1,1]){
    for(let j=-25;j<26;j+=10) mesh(scene,new T.PlaneGeometry(8,1.25),ads,s*18.736,.93,j).rotation.y=-s*PI/2
    for(let j of [-12.6,12.6]) mesh(scene,new T.PlaneGeometry(8,1.25),ads,j,.88,s*30.747).rotation.y=s<0?0:PI
  }
  const fence=home.finish()
  fence.material.transparent=true
  fence.material.depthWrite=false
  return fence
}

function floor(x,z) {
  // Both sloped faces of each jump are playable in either direction.
  return Math.max(0, Math.min(1.49-Math.abs(z)*.332, (2.66-Math.abs(Math.abs(x)-13))*3.4))
}

// A short loop of slightly uneven exhaust pulses. Engine speed changes
// the firing rate, while a separate low-pass filter follows the throttle.
function motor(bus) {
  const {context:ac,output}=bus
  const buffer=ac.createBuffer(1,ac.sampleRate,ac.sampleRate)
  const samples=buffer.getChannelData(0)
  for(let j=0;j<16;j++){
    const start=Math.floor(j*samples.length/16)
    const end=Math.floor((j+1)*samples.length/16)
    const amp=.68+.2*Math.sin(23*j)
    for(let i=start;i<end;i++){
      const t=(i-start)/ac.sampleRate
      const thump=.7*Math.sin(TAU*(85*t-630*t*t))+.42*Math.sin(TAU*147*t)
      const noise=(Math.random()-.5)*1.3
      samples[i]=amp*(thump+noise)*Math.exp(-96*t)*Math.min(1,t*1700)
    }
  }
  const source=ac.createBufferSource(), low=ac.createBiquadFilter(), level=ac.createGain()
  source.buffer=buffer;source.loop=true
  low.frequency.value=500;low.Q.value=.65;level.gain.value=0
  source.connect(low).connect(level).connect(output)
  source.start()
  return {
    output,
    rev(speed,boost,air){
      const t=ac.currentTime, load=clamp(speed/22,0,1)
      const gear=speed>18?2:speed>10?1:0
      const rpm=1.04+load*3.4-gear*.45+(boost?.43:0)+(air?.29:0)+.036*Math.sin(t*23)
      source.playbackRate.setTargetAtTime(rpm,t,.084)
      low.frequency.setTargetAtTime(500+load*710+(boost?350:0),t,.072)
      level.gain.setTargetAtTime(.065+load*.065,t,.064)
    },
    stop(){
      level.gain.cancelScheduledValues(ac.currentTime)
      level.gain.setTargetAtTime(0,ac.currentTime,.014)
      source.onended=()=>{source.disconnect();low.disconnect();level.disconnect()}
      source.stop(ac.currentTime+.075)
    }
  }
}

export function create(api) {
  let engine=null, running=false, started=false
  const quiet=()=>{engine?.stop();engine=null}
  let seed=api.seed
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(54,api.w/api.h,.1,350)
  const home=arena(scene,rnd)
  const shadowMat = new T.MeshBasicMaterial({
    map:canvasMap(64,64,c=>{
      const g=c.createRadialGradient(32,32,0,32,32,32)
      g.addColorStop(0,'#270c01ce');g.addColorStop(.55,'#2509038a');g.addColorStop(1,'#230a0100')
      c.fillStyle=g;c.fillRect(0,0,64,64)
    }),transparent:true,depthWrite:false
  })
  const body=mesh(scene,new T.SphereGeometry(radius,24,16),new T.MeshPhongMaterial({
    map:canvasMap(512,256,(c,w,h)=>{
      c.fillStyle='#fffdf1';c.fillRect(0,0,w,h)
      c.fillStyle='#181e30';c.fillRect(0,0,w,28);c.fillRect(0,h-28,w,28)
      c.fillStyle='#ffb300';c.fillRect(0,106,w,44)
      c.fillStyle='#181e30'
      for(let i=-1;i<9;i++){
        c.save();c.translate(i*64,128);c.rotate(.48);c.fillRect(-7,-57,14,114);c.restore()
      }
    }),emissive:0x291b00
  }))
  const ballShadow=mesh(scene,new T.PlaneGeometry(1.98,1.98),shadowMat)
  ballShadow.rotation.x=-PI/2
  const ball={}
  const riders = [0,0,1,1].map((team,i)=>({...bike(scene,team,i,shadowMat),team,id:i,dir:team?1:-1}))
  const you=riders[0], wing=riders[1]
  const ring=mesh(scene,new T.RingGeometry(1.5,1.565,46),new T.MeshBasicMaterial({color:lime}))
  ring.rotation.x=-PI/2
  const dust=new T.BufferGeometry(), data=new Float32Array(144*3), motes=[]
  const pos=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage)
  dust.setAttribute('position',pos);data.fill(-100)
  const cloud=child(scene,new T.Points(dust,new T.PointsMaterial({
    size:.74,color:0xffd8a8,transparent:true,opacity:.43,depthWrite:false
  })))
  // Reuse a single rolling particle buffer.
  cloud.material.map=canvasMap(32,32,c=>{
    const g=c.createRadialGradient(16,16,0,16,16,16)
    g.addColorStop(0,'#fff');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,32,32)
  })
  cloud.frustumCulled=false
  let cursor=0
  function puff(x,y,z,vx,vz) {
    cursor=(cursor+1)%144
    const j=cursor
    motes[j]={vx,vz,life:.22+rnd()*.36}
    pos.setXYZ(j,x,y,z)
  }

  let timer=0, goalTime=0, over=false, boost=1, boostLock=false, impact=0, swingKey=0, passKey=0
  let finalShot='', lastTouch=-1, first=true, assist=0
  const score=[0,0], trace=[]
  const down=(...keys)=>keys.some(k=>api.keys.has(k))
  function kickoff(){
    // After the opening faceoff, alternate kickoffs toward the two side jumps.
    const restart=score[0]+score[1], side=restart%2?1:-1
    riders.forEach((a,i)=>{
      Object.assign(a,{x:[0,-9,0,5][i],z:[11,12,-16,-25][i],y:0,vx:0,vz:0,vy:0,turn:0,
        yaw:a.team?PI:0,tilt:0,wheel:0,speed:0,swing:0,cool:0,boosting:false,stun:0,trail:0,air:false,
        react:0,gx:0,gz:0})
    })
    Object.assign(ball,{x:0,y:radius,z:0,vx:0,vy:0,vz:0,immune:0})
    if(restart) {
      ball.x=side*(4.5+2.4*rnd()); ball.vx=side*(1+rnd()*2.2); ball.vy=5
      wing.x=-side*9; riders[2].x=side*(4+rnd()*6); riders[2].z=-11-rnd()*4
      riders[3].x=-side*(2+rnd()*3)
    }
    trace.length=0;timer=0; boost=1;boostLock=false;swingKey=passKey=assist=0;lastTouch=-1;first=true
  }
  kickoff()

  function drive(a,dx,dz,speed,t) {
    const d=Math.hypot(dx,dz)
    const steer=d>.05&&a.stun<=0
    const accel=a.air?1.55:steer?5.6:4.7
    const blend=1-Math.exp(-accel*t)
    const scale=steer?speed/d:0
    if(a.stun<=0) {
      a.vx+=(dx*scale-a.vx)*blend
      a.vz+=(dz*scale-a.vz)*blend
    }
    a.speed=Math.hypot(a.vx,a.vz)
    a.x+=a.vx*t; a.z+=a.vz*t
    if(a.speed>1){
      const ang=Math.atan2(-a.vx,-a.vz)-a.yaw
      const turn=Math.atan2(Math.sin(ang),Math.cos(ang))
      a.turn+=(clamp(turn*.58,-.53,.53)-a.turn)*Math.min(1,8*t)
      a.yaw+=turn*(1-Math.exp(-13*t))
    }else a.turn*=Math.exp(-5*t)
    a.wheel-=a.speed*t/.41
    if(Math.abs(a.x)>width-1) {a.x=Math.sign(a.x)*(width-1);a.vx*=-.4}
    if(Math.abs(a.z)>end-1) {a.z=Math.sign(a.z)*(end-1);a.vz*=-.4}
    a.vy-=21*t;a.y+=a.vy*t
    const surface=floor(a.x,a.z)
    if(a.y<=surface){
      if(a.air&&a.vy<-5&&a===you)api.sound('bounce',.42,.8)
      a.y=surface;a.air=false;a.vy=0
      if(surface>1.28&&a.speed>7) {
        a.vy=5.6+a.speed*.17;a.air=true
        if(a===you) api.sound('swoosh',.7,.97)
      }
    }
    a.air=a.air||a.y>surface+.1
    const pitch=a.air?clamp(a.vy*.056,-.46,.55):surface>0?.32*Math.sign(a.vz*-a.z):0
    a.tilt+=(pitch-a.tilt)*(1-Math.exp(-10*t))
    a.cool-=t;a.stun-=t;a.swing=Math.max(0,a.swing-t)
    if(a.speed>4&&!a.air){
      a.trail+=t*a.speed
      if(a.trail>.47) {
        a.trail=0
        puff(a.x+Math.sin(a.yaw)*.89+(rnd()-.5)*.3,a.y+.22,a.z+Math.cos(a.yaw)*.89,-a.vx*.13,-a.vz*.13)
      }
    }
  }

  function bot(a,t){
    const isWing=a===wing, guard=a.id===3
    const toBall=dist(a,ball), chase=guard ? ball.z<-12||ball.vz<-13 : !isWing||
      (ball.z>11||dist(you,ball)>toBall+4||assist>0)
    if(timer<(score[0]+score[1]===0?.74:.28)){drive(a,0,0,0,t);return}
    a.react-=t
    if(a.react<=0) {
      a.react=.095+rnd()*.13
      if(chase){
        const lead=Math.min(toBall*.036,.26)
        a.gx=clamp(ball.x+ball.vx*lead,-18,18)
        a.gz=clamp(ball.z+ball.vz*lead-a.dir*.69,-30,30)
        if(guard&&a.gz>-18) a.gz=-22
      } else if(guard) {
        a.gx=clamp(ball.x*.29,-4,4); a.gz=-26
      } else {
        a.gx=ball.x<0?8:-8; a.gz=clamp(ball.z-10,-22,15)
      }
    }
    const speed=guard?10.7:isWing?12.8:13.4
    drive(a,a.gx-a.x,a.gz-a.z,Math.min(speed,Math.hypot(a.gx-a.x,a.gz-a.z)*5),t)
  }

  function strike(a,pass){
    let targetX,targetZ
    if(pass){
      const teammate=a===you?wing:you
      targetX=clamp(teammate.x+teammate.vx*.35,-17,17)
      targetZ=clamp(teammate.z+teammate.vz*.35,-27,27)
    }else{
      // Assisted near-post / far-post placement follows the approach angle.
      targetX=a===you?clamp(a.vx*.4+(ball.x-a.x)*1.3-ball.x*.12,-4.75,4.75):(rnd()-.5)*(a.id===3?20:15)
      targetZ=a.dir*end
    }
    const dx=targetX-ball.x,dz=targetZ-ball.z,len=Math.max(.2,Math.hypot(dx,dz))
    const airborne=ball.y-floor(ball.x,ball.z)>1.83||a.air
    const power=pass?Math.min(31,8+len*.93):a===you?32+Math.min(a.speed,23)*.39:16+rnd()*5+a.speed*.19
    const flight=len/power
    ball.vx=dx/len*power;ball.vz=dz/len*power
    ball.vy=pass?Math.min(10.5,flight*11):clamp(flight*9.5+(a===you?1.28:0)-(ball.y-radius)/Math.max(.12,flight),-9,a===you?10.6:7.4)
    ball.immune=.115;lastTouch=a.id;a.cool=.55;a.swing=.36
    if(a===you){
      assist=pass?1.7:0
      passKey=swingKey=0
      if(airborne&&!pass) api.toast('AIR STRIKE',.72)
      else if(pass) api.toast('LOFTED PASS',.68)
      impact=.13
    }
    api.sound('hit',a===you?.93:.61,airborne?1.36:1.07)
    finalShot=airborne?'Air strike':pass?'Pass':'Goal'
  }
  function interact(a) {
    const d=dist(a,ball)||.01, dy=ball.y-a.y
    if(ball.immune>0||dy<-.16)return
    if(a===you){
      const pass=passKey>0||down('KeyE')
      if((swingKey>0||down('Space')||pass)&&a.cool<=0&&d<3.65&&dy<4.6){
        if(dy>2.09&&!a.air){a.air=true;a.vy=7.2}
        strike(a,pass);return
      }
    } else if(a.cool<=0&&a.stun<=0&&d<2.09&&dy<2.32) {
      const pass=a===wing&&you.z<a.z-1.5&&dist(you,a)>4
      strike(a,pass);return
    }
    if(d<1.55&&dy<2.16) {
      const nx=(ball.x-a.x)/d,nz=(ball.z-a.z)/d
      const impulse=(a.vx-ball.vx)*nx+(a.vz-ball.vz)*nz
      ball.x+=nx*(1.55-d);ball.z+=nz*(1.55-d)
      if(impulse>0){
        ball.vx+=nx*impulse*1.19;ball.vz+=nz*impulse*1.19
        ball.vy=Math.max(ball.vy,Math.min(4,impulse*.18))
        lastTouch=a.id;finalShot='Goal'
        if(impulse>3)api.sound('bounce',.36,1.2)
      }
    }
  }
  function collide(a,b) {
    const d=dist(a,b)||.01
    if(d>=1.74||Math.abs(a.y-b.y)>1.43)return
    const nx=(b.x-a.x)/d,nz=(b.z-a.z)/d
    const push=(1.74-d)*.51
    a.x-=nx*push;a.z-=nz*push
    b.x+=nx*push;b.z+=nz*push
    const close=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz
    if(close>0) {
      const mass=a.boosting?.45:.72
      a.vx-=nx*close*mass;a.vz-=nz*close*mass
      b.vx+=nx*close*(1.48-mass);b.vz+=nz*close*(1.48-mass)
      if(close>11){
        b.stun=.13
        if(a===you){impact=.14;api.sound('kick',.56,.72)}
      }
    }
  }

  function moveBall(t){
    const b=ball
    b.immune-=t
    b.vy-=19.6*t
    b.y+=b.vy*t;b.x+=b.vx*t;b.z+=b.vz*t
    const ground=floor(b.x,b.z)+radius
    const drag=Math.exp(-(b.y>ground+.025?.106:.64)*t)
    b.vx*=drag;b.vz*=drag
    if(b.y<ground) {
      b.y=ground
      if(b.vy<-3.6) api.sound('bounce',.24,1.2)
      b.vy=b.vy<-.94?-b.vy*.55:0
      if(ground>1.92&&Math.abs(b.vz)>6)b.vy=Math.max(6,Math.abs(b.vz)*.32)
    }
    if(Math.abs(b.x)>width-radius-.25) {
      b.x=Math.sign(b.x)*(width-radius-.25)
      b.vx*=-.85
      if(Math.abs(b.vx)>3)api.sound('bounce',.42,.84)
    }
    if(Math.abs(b.z)>end-radius-.25){
      if(Math.abs(b.x)<gate-radius*.65&&b.y<crossbar-radius*.44){
        if(Math.abs(b.z)>end+.1){
          const team=b.z<0?0:1
          score[team]++
          api.toast(team?'RED SCORES':lastTouch===0&&finalShot==='Air strike'?'AERIAL GOAL!':'GOAL!',1.38)
          api.sound(team?'miss':'goal',.96,1)
          api.sound('crowd',.6,.94)
          goalTime=1.55
        }
      }else{
        b.z=Math.sign(b.z)*(end-radius-.25);b.vz*=-.8
        if(Math.abs(b.vz)>3)api.sound('bounce',.42,.86)
      }
    }
    if(Math.hypot(b.vx,b.vz)>13) {
      trace.push(V(b.x,b.y,b.z))
      if(trace.length>15)trace.shift()
    } else if(trace.length>0) trace.shift()
    body.rotateOnWorldAxis(V(1),b.vz*t/radius)
    body.rotateOnWorldAxis(V(0,0,1),-b.vx*t/radius)
  }

  function step(t){
    if(over)return
    if(goalTime>0) {
      goalTime-=t
      if(goalTime<=0) {
        if(Math.max(...score)===3){
          const won=score[0]>score[1]
          over=true;running=false;quiet()
          api.finish(won?'Rally won':'Red takes it',score[0]+' – '+score[1]+'  •  Moto Mallet',score[0],won)
        }else{kickoff();api.sound('whistle',.48,1)}
      }
      return
    }
    timer+=t;swingKey-=t;passKey-=t;assist-=t;impact=Math.max(0,impact-t)
    const x=+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
    const z=+down('KeyS','ArrowDown')-down('KeyW','ArrowUp')
    let active=(x||z)&&down('ShiftLeft','ShiftRight')&&!boostLock
    if(active&&!you.boosting) api.sound('boost',.44,.93)
    boost=clamp(boost+(active?-.414:.223)*t,0,1)
    if(boost===0) boostLock=true
    if(boost>.29) boostLock=false
    you.boosting=active
    drive(you,x,z,active?25.4:16.9,t)
    for(let i=1;i<4;i++)bot(riders[i],t)
    for(let i=0;i<3;i++)for(let j=i+1;j<4;j++)collide(riders[i],riders[j])
    for(const r of riders)interact(r)
    moveBall(t)
  }

  function update(dt) {
    const count=Math.max(1, Math.ceil(dt*120))
    if(!started&&down('KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowRight','ArrowDown','Space','KeyE'))started=true
    if(started&&dt>0)for(let i=0;i<count;i++)step(dt/count)
    if(running&&dt>0){
      const bus=api.audio?.()
      if(engine&&engine.output!==bus?.output)quiet()
      if(bus&&!engine)engine=motor(bus)
      engine?.rev(goalTime?0:you.speed,you.boosting&&!goalTime,you.air&&!goalTime)
    }
    motes.forEach((m,i)=>{
      if(m.life<=0)return
      m.life-=dt
      pos.setXYZ(i,pos.getX(i)+m.vx*dt,m.life<=0?-100:pos.getY(i)+.67*dt,pos.getZ(i)+m.vz*dt)
    });pos.needsUpdate=true
    for(const a of riders){
      a.bike.position.set(a.x,a.y,a.z)
      a.bike.rotation.y=a.yaw
      a.frame.rotation.set(a.tilt,0,a.turn)
      for(let w of a.wheels)w.rotation.x=a.wheel
      const swing=clamp(a.swing/.36,0,1)
      a.stick.rotation.set(0,.28+2.05*Math.sin(swing*PI*1.25),.36-1.19*Math.sin(swing*PI), 'YZX')
      a.shadow.position.set(a.x+.27,floor(a.x,a.z)+.037,a.z+.2)
      a.shadow.rotation.z=a.yaw
      a.shadow.scale.setScalar(1+Math.min(.3,a.y*.09))
    }
    ring.position.set(you.x,floor(you.x,you.z)+.043,you.z)
    body.position.set(ball.x,ball.y,ball.z)
    ballShadow.position.set(ball.x,floor(ball.x,ball.z)+.029,ball.z)
    // Positive z remains down-screen, even while racing back to defend.
    const span=Math.abs(you.x-ball.x)
    const ratio=Math.max(.4,camera.aspect)
    const spread=Math.max(span/ratio*(ratio<.8?1.24:1.09),Math.max(0,ball.z-you.z)*.24)
    const pull=clamp((span-1)/(14*camera.aspect),.10,.50)
    const camX=you.x+(ball.x-you.x)*pull
    const height=4.2+spread*.68+Math.max(0,ball.z-you.z)*.22+you.y*.60
    const camZ=Math.max(you.z+7.5,ball.z+7.5)+spread*.50
    camera.position.lerp(V(camX,height,camZ),first?1:1-Math.exp(-dt*(ratio<.8?13.5:8.8)))
    camera.position.z=Math.max(camera.position.z,Math.max(you.z,ball.z)+6.55+spread*.32)
    home.material.opacity=clamp((29-camera.position.z)*.23,.16,1)
    first=false
    const pitch=Math.atan2(camera.position.y, camera.position.z-Math.max(you.z,ball.z))
    const angle=clamp(pitch-.261,.21,.77)
    camera.rotation.set(-angle,0,impact*.048)
    camera.updateMatrixWorld()
    api.hud('LIME  '+score[0],'FIRST TO 3','RED  '+score[1])
    api.hint(!started?(api.p.touch?'Use the stick to ride • Attack the red goal':'WASD to ride  •  Space to strike  •  E to pass  •  Shift to boost'):goalTime>0?'':dist(you,ball)<5&&ball.y-you.y<4.8?'STRIKE NOW':timer<2.7?'Attack the red goal':'')
    drawGuide()
  }

  function drawGuide(){
    const c=api.ctx, w=api.w, h=api.h
    const touch=api.p.touch||w<760||h<460
    if(you.boosting&&you.speed>18&&!goalTime){
      c.save()
      c.translate(w/2,h/2)
      c.strokeStyle='#fffcdd54';c.lineWidth=2
      for(let i=0;i<26;i++){
        const f=timer*(1.6+Math.sin(i*14)*.4)+i*.832
        const k=.71+.36*(f-Math.floor(f))
        const x=Math.cos(i*2.442)*w*.58,y=Math.sin(i*2.442)*h*.58
        c.beginPath();c.moveTo(x*k,y*k);c.lineTo(x*(k+.065),y*(k+.065));c.stroke()
      }
      c.restore()
    }
    if(w>640&&h>400){
      c.save()
      const k=touch?1.28:1.87
      c.translate(w-20-23*k,touch?78+31*k:h-20-34*k);c.scale(k,k)
      c.fillStyle='#101826ce';c.beginPath();c.roundRect(-23,-35,46,70,5);c.fill()
      c.strokeStyle='#ffffff56';c.lineWidth=.62
      c.strokeRect(-19,-31,38,62)
      c.beginPath();c.moveTo(-19,0);c.lineTo(19,0);c.stroke()
      c.beginPath();c.arc(0,0,6,0,TAU);c.stroke()
      for(let z of [-31,31]){
        c.fillStyle=z>0?'#c2ff38':'#ff624e'
        c.fillRect(-6,z-1,12,2)
      }
      for(let a of riders){
        c.fillStyle=a.team?'#ff624e':'#c2ff38'
        c.beginPath();c.arc(a.x,a.z,1.88,0,TAU);c.fill()
        if(a===you) {
          c.lineWidth=.91;c.strokeStyle='#fff'
          c.beginPath();c.arc(a.x,a.z,3.3,0,TAU);c.stroke()
        }
      }
      c.beginPath();c.arc(ball.x,ball.z,1.74,0,TAU);c.fillStyle='white';c.fill()
      c.restore()
    }
    if(trace.length>1&&!goalTime){
      c.save()
      c.strokeStyle=lastTouch>1?'#ff8261':'#d8ff6e';c.lineCap='round'
      const p=V(),q=V()
      for(let i=1;i<trace.length;i++) {
        p.copy(trace[i-1]).project(camera);q.copy(trace[i]).project(camera)
        if(p.z>1||q.z>1)continue
        c.globalAlpha=.43*i/trace.length
        c.lineWidth=2+i*.46
        c.beginPath();c.moveTo((1+p.x)*w*.5,(1-p.y)*h*.5)
        c.lineTo((1+q.x)*w*.5,(1-q.y)*h*.5);c.stroke()
      }
      c.restore()
    }
    const origin=touch?(h<460?68:91):h-43
    c.save()
    c.translate(touch?14:21,origin)
    if(touch)c.scale(.8,.8)
    c.fillStyle='#101826de';c.beginPath();c.roundRect(-6,-21,151,50,9);c.fill()
    c.font='italic 800 19px "Barlow Condensed", sans-serif'
    c.fillStyle='#fff'; c.fillText(Math.round(you.speed*3.6)+' KM/H',3,0)
    c.fillStyle=boostLock?'#ff624e':'#c2ff38';c.textAlign='right';c.fillText('BOOST',136,0)
    for(let j=0;j<11;j++){
      c.fillStyle=j/11<boost?(boostLock?'#ff624e':'#c2ff38'):'#626673'
      c.fillRect(j*12.4+3,10,10,8)
    }
    c.restore()
    c.save()
    const projection=(x,y,z)=>V(x,y,z).project(camera)
    const drawPip=(n,color,scale=1)=>{
      const x=(n.x+1)*w*.5,y=(1-n.y)*h*.5
      c.save();c.translate(x,y);c.scale(scale,scale)
      c.fillStyle=color;c.strokeStyle='#131b29';c.lineWidth=2
      c.beginPath();c.moveTo(-8,-9);c.lineTo(8,-9);c.lineTo(0,0);c.closePath();c.stroke();c.fill();c.restore()
    }
    for(const a of riders.slice(1)){
      const n=projection(a.x,a.y+2.38,a.z)
      if(n.z<1&&n.y<.8)drawPip(n,a.team?'#ff624e':'#c2ff38',.85)
    }
    const v=projection(ball.x,ball.y,ball.z), x=(v.x+1)*w*.5,y=(1-v.y)*h*.5
    const r=clamp(.84*h/Math.max(1,body.position.distanceTo(camera.position))+4,12,h*.24)
    c.strokeStyle='#fff7c1';c.lineWidth=2.6;c.shadowColor='#211205';c.shadowBlur=4
    if(v.z<1&&Math.abs(v.x)<.945&&Math.abs(v.y)<.82){
      for(let i=0;i<4;i++){
        c.beginPath();c.arc(x,y,r,(i+.15)*PI/2,(i+.79)*PI/2);c.stroke()
      }
    } else {
      const theta=v.z>=1?PI/2:Math.atan2(y-h/2,x-w/2)
      const px=Math.cos(theta),py=Math.sin(theta)
      const size=Math.min((w/2-30)/Math.abs(px),(h/2-76)/Math.abs(py))
      c.translate(w/2+size*px,h/2+size*py);c.rotate(theta)
      c.beginPath();c.moveTo(11,0);c.lineTo(-8,10);c.lineTo(-8,-10);c.closePath();c.fillStyle='#ffdd63';c.fill();c.stroke()
    }
    c.restore()
  }
  return {
    scene,camera,update,
    keyDown(code){
      if(code==='Space'||code==='KeyE'){
        started=true
        if(code==='Space')swingKey=.54
        else passKey=.57
        if(you.cool<=0&&dist(you,ball)>3.65){you.swing=.36;api.sound('swoosh',.22,.98)}
      }
    },
    pause(){running=false;quiet()},
    resume(){running=!over},
    dispose(){running=false;quiet()}
  }
}
