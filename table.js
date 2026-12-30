// Pocket Kick and Puck Pocket share a table, contact solver, and camera.
// The two sets of rules, controls, opponents, and table materials are separate.
import * as T from './three.js'
const PI=Math.PI,TAU=PI*2,W=14,H=7.4
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const len=Math.hypot, dist=(a,b)=>len(a.x-b.x,a.z-b.z)
const color=['#c2ff38','#ff5346']
const basic=(c)=>new T.MeshBasicMaterial({color:c})
const gloss=(c,s=34)=>new T.MeshPhongMaterial({color:c,shininess:s,specular:0x555555})
function paint(w,h,fn){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d')
  fn(c,w,h)
  const t=new T.CanvasTexture(canvas)
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=4
  return t
}
function circle(c,x,y,r,fill,width=0){
  c.beginPath();c.arc(x,y,r,0,TAU)
  if(width){c.strokeStyle=fill;c.lineWidth=width;c.stroke()}
  else{c.fillStyle=fill;c.fill()}
}
function surface(ice,rnd){
  return paint(1920,1024,(c,w,h)=>{
    const g=c.createRadialGradient(w*.5,h*.48,10,w*.5,h*.45,w*.56)
    g.addColorStop(0,ice?'#253855':'#218c63')
    g.addColorStop(1,ice?'#071022':'#004434')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    if(!ice){
      for(let i=0;i<12;i+=2){
        c.fillStyle='#00290e1c';c.fillRect(i*w/12,0,w/12,h)
      }
      for(let i=0;i<90000;i++){
        c.fillStyle=i%2?'#00270d29':'#adffef23'
        c.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2)
      }
      c.strokeStyle='#cbffeb60';c.lineWidth=5;c.strokeRect(46,44,w-92,h-88)
      c.fillStyle=c.strokeStyle;c.fillRect(w/2-2,46,4,h-92)
      circle(c,960,512,204,c.strokeStyle,5)
      for(let j=0;j<2;j++){
        c.save();c.translate(j*w,0);c.scale(j?-1:1,1)
        c.strokeRect(46,222,290,580);c.strokeRect(46,364,106,296)
        c.beginPath();c.arc(249,512,155,-.97,.97);c.stroke()
        circle(c,249,512,8,c.strokeStyle)
        c.restore()
      }
    }else{
      for(let x=0;x<w;x+=16)for(let y=0;y<h;y+=16)circle(c,x,y,1.75,'#010815b0')
      for(let i=0;i<4700;i++){
        c.strokeStyle='#baddff0b';c.lineWidth=1
        c.beginPath();c.arc(w*rnd(),h*rnd(),40+800*rnd(),rnd()*TAU,rnd()*TAU);c.stroke()
      }
      for(let j=0;j<2;j++){
        c.save();c.translate(j*w,0);c.scale(j?-1:1,1)
        const col=color[j]
        const light=c.createLinearGradient(0,0,w*.38,0)
        light.addColorStop(0,col+'40');light.addColorStop(1,col+'00')
        c.fillStyle=light;c.fillRect(0,0,w*.38,h)
        c.shadowColor=col;c.shadowBlur=25
        c.strokeStyle=col+'99';c.lineWidth=6
        c.strokeRect(44,40,908,944)
        for(let y of [213,811]){
          circle(c,410,y,124,c.strokeStyle,4);circle(c,410,y,28,c.strokeStyle)
          c.beginPath();c.arc(0,y,233,-PI/2,PI/2);c.stroke()
        }
        c.restore()
      }
      circle(c,960,512,219,'#1a2841');circle(c,960,512,219,'#caebff9c',8)
      circle(c,960,512,193,'#b4daff54',2)
    }
    c.save();c.translate(960,512);c.rotate(-.095);c.fillStyle=ice?'#c9deff52':'#c2ffda48'
    c.font='italic 900 110px "Barlow Condensed", sans-serif';c.textAlign='center'
    c.fillText('OCHO',0,22);c.font='italic 800 39px "Barlow Condensed", sans-serif';c.fillText('S P O R T S',0,68)
    c.restore()
    // Cushions cast a diffuse contact shadow onto the playing surface.
    for(let i=0;i<4;i++){
      c.save()
      if(i&1){c.translate(w,0);c.rotate(PI/2)}
      if(i>1){c.translate(i&1?h:w,i&1?w:h);c.rotate(PI)}
      const l=c.createLinearGradient(0,0,0,48)
      l.addColorStop(0,'#000b');l.addColorStop(.3,'#0004');l.addColorStop(1,'#0000')
      c.fillStyle=l;c.fillRect(0,0,i&1?h:w,48);c.restore()
    }
  })
}
function backdrop(ice,rnd){
  return paint(1536,1024,(c,w,h)=>{
    c.fillStyle='#080f1a';c.fillRect(0,0,w,h)
    c.translate(w/2,h/2)
    for(let i=0;i<8;i++){
      let x=572+i*39,y=322+i*37
      c.strokeStyle=i%2?'#1b2639':'#111b2a';c.lineWidth=22
      c.beginPath();c.roundRect(-x,-y,x*2,y*2,14+i*20);c.stroke()
      c.strokeStyle=ice?'#20354a':'#283542';c.lineWidth=3;c.stroke()
      for(let side of [-1,1])for(let k=-x+12;k<x;k+=13){
        if(i>0&&Math.abs(k%280)>26){
          circle(c,k,side*y,5+rnd()*3,['#394662','#342332','#444c37','#193c4a','#586581','#152233'][Math.floor(rnd()*6)])
          circle(c,k,side*y,3,'#10121b')
        }
      }
    }
    c.shadowColor='#000';c.shadowBlur=37;c.fillStyle='#030813'
    c.fillRect(-558,-307,1116,614)
    for(let side of [-1,1]){
      c.shadowColor='#81f5ff';c.shadowBlur=18
      for(let x=-470;x<=480;x+=235){
        c.fillStyle='#90caff'
        for(let k=-4;k<=4;k++) c.fillRect(x+10*k,side*325,8,3)
      }
    }
  })
}
function orbTexture(n){
  const base=['','#ffbf12','#1766ef','#ff3326','#973ada','#ff7914','#079782','#af1f52','#10111c','#ffe831'][n]
  return paint(256,128,(c,w,h)=>{
    c.fillStyle=base;c.fillRect(0,0,w,h)
    if(n===9){c.fillStyle='#fffde6';c.fillRect(0,0,w,34);c.fillRect(0,h-34,w,34)}
    for(let x of [64,192]){
      circle(c,x,64,24,'#ffffed')
      c.fillStyle='#0b1420';c.textAlign='center';c.font='bold 38px Arial,sans-serif'
      c.fillText(n,x,77)
    }
  })
}
function makeArtist(scene){
  const boxGeo=new T.BoxGeometry(1,1,1),roundGeo=new T.SphereGeometry(1,20,14)
  const coinGeo=new T.CylinderGeometry(1,1,1,36)
  const materials=new Map()
  function add(parent,shape,m,x=0,y=0,z=0){
    if(!m?.isMaterial){
      if(!materials.has(m)) materials.set(m,gloss(m))
      m=materials.get(m)
    }
    const node=new T.Mesh(shape,m);node.position.set(x,y,z);parent.add(node);return node
  }
  function box(p,m,x,y,z,w,h,d){const o=add(p,boxGeo,m,x,y,z);o.scale.set(w,h,d);return o}
  function sphere(p,m,x,y,z,w,h=w,d=w){const o=add(p,roundGeo,m,x,y,z);o.scale.set(w,h,d);return o}
  function cyl(p,m,x,y,z,r,h){const o=add(p,coinGeo,m,x,y,z);o.scale.set(r,h,r);return o}
  function loop(p,m,x,y,z,r,t){
    const o=add(p,new T.TorusGeometry(r,t,8,56),m,x,y,z);o.rotation.x=-PI/2;return o
  }
  function group(p,x=0,y=0,z=0){const o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
  function floor(p,m,x,y,z,w,h){
    const o=add(p,new T.PlaneGeometry(w,h),m,x,y,z);o.rotation.x=-PI/2;return o
  }
  const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(96,96,c=>{
    const g=c.createRadialGradient(48,48,1,48,48,48)
    g.addColorStop(0,'#000c');g.addColorStop(.45,'#0006');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,96,96)
  })})
  function shadow(w,h=w){return floor(scene,shade,0,.016,0,w,h)}
  return {add,box,sphere,cyl,loop,group,floor,shadow}
}
function makeArena(scene,a,ice,pockets,rnd){
  const {group,box,floor,cyl,loop}=a
  scene.background=new T.Color(0x060d17)
  scene.add(new T.HemisphereLight(0xf3fcff,0x8dacbf,1.8))
  const sun=new T.DirectionalLight(0xfff9e5,2.15)
  sun.position.set(-12,22,-7);scene.add(sun)
  const rim=new T.DirectionalLight(0x97cdff,1.3)
  rim.position.set(7,4,6);scene.add(rim)
  floor(scene,new T.MeshBasicMaterial({map:backdrop(ice,rnd)}),0,-.85,0,43,28.66)
  box(scene,0x10151b,0,-.48,0,30.1,.87,16.85)
  floor(scene,new T.MeshBasicMaterial({map:surface(ice,rnd)}),0,0,0,W*2+.02,H*2+.02)
  const inlay=ice?0x677290:0xe4b568
  for(let j=0;j<4;j++){
    const side=j%2?W:H,extent=j%2?H:W,sign=j>1?1:-1
    const rail=group(scene,j%2?side*sign:0,0,j%2?0:side*sign)
    rail.rotation.y=j%2?PI/2*sign:sign===1?0:PI
    box(rail,ice?0x252837:0x472220,0,.14,.72,extent*2+1.65,.59,.57)
    box(rail,inlay,0,.45,.96,extent*2+1.74,.035,.05)
    box(rail,ice?0x323f58:0x12352b,0,.17,.24,extent*2+.88,.49,.5)
    box(rail,ice?0x121e34:0x126148,0,.4,.17,extent*2+.48,.13,.37)
    if(ice){
      for(let k of [-1,1]){
        const red=j%2?sign>0:(sign*k)>0
        box(rail,basic(color[+red]),k*extent*.5,.49,.2,extent-.12,.035,.095)
      }
    }else{
      for(let k=-extent+1.75;k<extent-.5;k+=3.5){
        const d=box(rail,inlay,k,.447,.702,.14,.04,.14);d.rotation.y=PI/4
      }
    }
  }
  for(let p of pockets){
    const r=ice?1.26:1.03
    const trim=ice?basic(color[+(p.x>0)]):gloss(0xf4ba51)
    cyl(scene,0x0e131c,p.x,.255,p.z,r+.13,.51)
    loop(scene,trim,p.x,.51,p.z,r,.087)
    cyl(scene,basic(0x030408),p.x,.52,p.z,r-.063,.05)
    loop(scene,ice?trim:0x644433,p.x,.55,p.z,r*.83,.027)
  }
}
function footballer(a,team){
  const {group,sphere,box,cyl,add}=a,root=new T.Group()
  const jersey=color[team],skin=team?0xce8150:0x8e492b,short=team?0x242743:0x122b23
  const pivot=group(root,0,1.04,0)
  const shirt=add(pivot,new T.CylinderGeometry(.424,.32,.78,14),jersey,0,.36,0)
  shirt.scale.z=.72
  sphere(pivot,jersey,0,.7,0,.435,.17,.305)
  cyl(pivot,short,0,.83,0,.21,.09)
  cyl(pivot,skin,0,.91,0,.16,.18)
  sphere(pivot,skin,0,1.115,.05,.297,.343,.284)
  sphere(pivot,0x201b22,0,1.29,0,.325,.244,.315)
  sphere(pivot,0x24181a,0,1.195,-.14,.304,.245,.185)
  if(!team)for(let i=0;i<8;i++)sphere(pivot,0x1a1416,Math.cos(i*PI/4)*.2,1.405,Math.sin(i*PI/4)*.18,.147)
  const legs=[],arms=[]
  for(let side of [-1,1]){
    sphere(pivot,skin,.285*side,1.10,.05,.057,.095,.07)
    sphere(pivot,0x131424,.115*side,1.14,.31,.029)
    const arm=group(pivot,side*.42,.66,0)
    arm.rotation.z=side*.3;arms.push(arm)
    sphere(arm,jersey,0,-.086,0,.16,.222,.18)
    cyl(arm,skin,0,-.32,0,.115,.29)
    cyl(arm,short,0,-.211,0,.154,.06)
    const hand=group(arm,0,-.427,0)
    hand.rotation.x=-.83
    cyl(hand,skin,0,-.18,0,.099,.36)
    sphere(hand,skin,0,-.37,0,.108,.15,.114)
    const leg=group(pivot,side*.198,0,0);legs.push(leg)
    cyl(leg,short,0,-.13,0,.196,.39)
    cyl(leg,skin,0,-.362,0,.143,.19)
    cyl(leg,jersey,0,-.675,0,.134,.465)
    cyl(leg,short,0,-.514,0,.143,.058)
    sphere(leg,0xe9ffff,0,-.901,.085,.154,.118,.275)
    box(leg,short,0,-.974,.091,.24,.049,.405)
    box(pivot,short,side*.17,.43,.259,.08,.32,.036)
  }
  return {root,pose(walk,speed,kick){
    pivot.position.y=1.04+Math.abs(Math.sin(walk))*.1*speed
    pivot.rotation.x=.15*speed+.06-.18*kick
    for(let j=0;j<2;j++){
      legs[j].rotation.x=Math.sin(walk+j*PI)*.8*speed-(j===1?1.44*kick:0)
      arms[j].rotation.x=-legs[j].rotation.x*.8
      arms[j].rotation.z=(j?1:-1)*(.32+.45*kick+.19*speed)
    }
  }}
}
function paddle(a,team){
  const root=new T.Group(),m=color[team],neon=basic(m)
  a.cyl(root,0x040913,0,.23,0,1.105,.43)
  a.cyl(root,m,0,.39,0,1.03,.28)
  a.loop(root,neon,0,.19,0,1.095,.04)
  a.loop(root,neon,0,.51,0,.91,.06)
  a.cyl(root,0x0a111a,0,.545,0,.8,.08)
  a.cyl(root,m,0,.83,0,.48,.52)
  a.sphere(root,m,0,1.065,0,.485,.135,.485)
  a.loop(root,neon,0,1.1,0,.405,.036)
  return {root,pose(walk,speed,kick){root.rotation.z=-.05*speed*(team?-1:1);root.scale.setScalar(1+.1*kick)}}
}

export function create(api,id){
  const ice=id==='puck',target=ice?7:9,R=ice?.56:.62
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-17,17,10,-10,.1,100)
  camera.position.set(0,ice?39:34,ice?14:18);camera.lookAt(0,0,0);camera.updateMatrixWorld()
  const a=makeArtist(scene),ctx=api.ctx,score=[0,0],pockets=[],players=[],balls=[],particles=[]
  let seed=api.seed
  const rnd=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
  for(let i of [-1,1]){
    for(let j of [-1,1])pockets.push({x:i*(ice?W-.3:W-.24),z:j*(ice?4.34:H-.24)})
    if(!ice)pockets.push({x:0,z:i*(H-.1)})
  }
  let hot=Math.floor(rnd()*pockets.length)
  makeArena(scene,a,ice,pockets,rnd)
  const lime=basic(color[0]),red=basic(color[1]),white=basic('#efffff')
  const up=new T.Vector3(0,1,0),axis=new T.Vector3(),pointer=new T.Vector3(),ray=new T.Raycaster(),ground=new T.Plane(up,0)
  let time=0,started=false,endTime=0,closed=false,manual=false,tap=0,dashTap=0,aiDelay=0,aiBall=null,aimTime=0
  let lastHit=-1,lastRail=-1,lastGoal=-1,shake=0
  for(let j=0;j<2;j++){
    const model=ice?paddle(a,j):footballer(a,j)
    const p={x:(j?1:-1)*(ice?8.9:8.15),z:0,vx:0,vz:0,r:ice?1.1:.71,index:j,model,
      shadow:a.shadow(ice?3.5:2.6,ice?3.5:2),kick:0,cool:j?1:0,walk:0,heading:j?-PI/2:PI/2,
      dash:0,recharge:0,wind:0,follow:null}
    if(!ice)p.indicator=a.loop(scene,j?red:lime,0,.028,0,1.02,.043)
    scene.add(model.root);players.push(p)
  }
  const [you,cpu]=players
  const kickLayout=[[-5,-.3],[-3,-4.1],[-2,3.6],[2.5,-3.6],[3.9,4.1],[5,.3],[-9,3.9],[0,0],[9,-3.9]]
  const hockeyLayout=[[-5,1.3],[-2.3,-3.6],[0,0],[2.3,3.6],[5,-1.3]]
  for(let [i,xy] of (ice?hockeyLayout:kickLayout).entries()){
    const x=xy[0]+(rnd()-.5)*1.25,z=xy[1]+(rnd()-.5)*1.35
    const root=new T.Group();scene.add(root)
    const b={n:i+1,root,x,z,vx:0,vz:0,shadow:a.shadow(1.95),active:true,timer:0,owner:-1,chain:false,history:[],last:-1}
    if(ice){
      a.cyl(root,0x040a13,0,.16,0,R,.31)
      b.light=a.loop(root,white,0,.19,0,R,.03)
      a.cyl(root,0x1a2838,0,.317,0,R*.85,.04)
      b.top=a.loop(root,white,0,.348,0,R*.69,.024)
      a.cyl(root,0x9cbfd3,0,.348,0,.095,.018)
    }else{
      const m=new T.MeshPhongMaterial({map:orbTexture(b.n),shininess:48,specular:0x888888})
      b.mesh=a.sphere(root,m,0,R,0,R)
      b.mesh.rotation.x=-1.18
    }
    balls.push(b)
  }
  function nearest(p,max=1e3){
    let d=max,best=null
    for(const b of balls)if(b.active&&dist(p,b)<d){d=dist(p,b);best=b}
    return best
  }
  function targetPocket(p,b){
    let cost=Infinity,best
    for(let h of pockets){
      if(ice&&((h.x>0)===(p===cpu)))continue
      let d=dist(h,b),v=d
      if(ice){
        const ang=(h.z-b.z)/Math.max(.1,d)
        v+=Math.abs(ang-p.vz*.085)*6
      }else{
        for(let other of balls)if(other.active&&other!==b){
          const t=clamp(((other.x-b.x)*(h.x-b.x)+(other.z-b.z)*(h.z-b.z))/(d*d),0,1)
          if(len(other.x-b.x-(h.x-b.x)*t,other.z-b.z-(h.z-b.z)*t)<2*R)v+=6
        }
      }
      if(v<cost){cost=v;best=h}
    }
    return best
  }
  function manualAim(b){
    pointer.x=api.p.x/api.w*2-1;pointer.y=1-api.p.y/api.h*2
    ray.setFromCamera(pointer,camera);ray.ray.intersectPlane(ground,pointer)
    let h=pointer,d=1.6
    for(let goal of pockets)if(dist(pointer,goal)<d){h=goal;d=dist(pointer,goal)}
    return dist(h,b)<.2?targetPocket(you,b):h
  }
  function burst(x,z,col,n=9){
    for(let i=0;i<n;i++){
      let t=rnd()*TAU,r=2+rnd()*5,life=.2+.48*rnd()
      particles.push({x,z,vx:r*Math.cos(t),vz:r*Math.sin(t),life,total:life,col})
    }
  }
  function kick(p,b,hand=false){
    let goal=hand&&!ice?manualAim(b):targetPocket(p,b)
    const d=dist(b,goal)||.01
    let angle=Math.atan2(goal.z-b.z,goal.x-b.x)
    if(p===cpu)angle+=(rnd()-.5)*(ice?.31:.36)
    const strength=ice?(p===you?24:17):(p===you?17:14)
    b.vx=Math.cos(angle)*strength;b.vz=Math.sin(angle)*strength
    // A sweep can pull a trapped ball around to the striking side of the player.
    const dx=Math.cos(angle), dz=Math.sin(angle)
    if(ice&&(b.x-p.x)*dx+(b.z-p.z)*dz<0){
      const reach=p.r+R+.035
      b.x=clamp(p.x+dx*reach,-W+R,W-R)
      b.z=clamp(p.z+dz*reach,-H+R,H-R)
      b.history.length=0
      if(!hand){
        const aim=Math.atan2(goal.z-b.z,goal.x-b.x)
        b.vx=Math.cos(aim)*strength;b.vz=Math.sin(aim)*strength
      }
    }
    b.owner=p.index;b.chain=false;b.last=time
    p.heading=PI/2-angle;p.kick=.265;p.cool=ice?(p===cpu?2.75:2.05):(p===cpu?1.86:1.08)
    p.wind=0;p.follow=null
    burst(b.x,b.z,color[p.index],ice?11:6)
    api.sound(ice?'hit':'kick',p===you?.91:.61,.98+rnd()*.1)
    if(p===you){tap=0;shake=ice?.075:.05}
  }
  function respawn(b){
    let x,z
    for(let trial=0;trial<24;trial++){
      x=(rnd()-.5)*(ice?2.7:15)
      z=(rnd()-.5)*(ice?9.6:9)
      if(!nearest({x,z},1.75)&&players.every(p=>dist({x,z},p)>2.65))break
    }
    b.x=x;b.z=z;b.vx=ice?(rnd()<.5?-1:1)*3.2:0;b.vz=ice?(rnd()-.5)*5:0
    b.active=true;b.owner=-1;b.chain=false;b.history=[];b.last=-1
    b.root.visible=b.shadow.visible=true
    burst(x,z,'#fff',6)
  }
  function sink(b,h){
    const team=ice?+(h.x<0):b.owner
    const bonus=!ice&&pockets[hot]===h
    const pts=((ice?b.chain:b.n===8)?2:1)+(bonus?1:0)
    b.active=b.root.visible=b.shadow.visible=false;b.timer=ice?2.3:3.6
    b.history.length=0
    if(team<0||endTime)return
    if(bonus)hot=(hot+1+Math.floor(rnd()*(pockets.length-1)))%pockets.length
    score[team]+=pts
    burst(h.x,h.z,color[team],34)
    const text=(team?'CPU':'You')+' +'+pts+(bonus?'  •  Bonus pocket!':pts>1?(ice?'  •  Combo!':'  •  8 ball!'):'')
    api.toast(text,.88)
    if(time-lastGoal>.17){
      api.sound(team?'miss':'goal',.9)
      if(!team)api.sound('crowd',.45)
    }
    lastGoal=time
    if(score[team]>=target)endTime=1.02
  }
  function wall(b){
    for(let h of pockets){
      if(dist(b,h)<(ice?1.24:1.07)){sink(b,h);return}
    }
    let noise=0
    for(const [pos,v,max] of [['x','vx',W-R],['z','vz',H-R]]){
      if(Math.abs(b[pos])>max){
        b[pos]=Math.sign(b[pos])*max
        if(b[pos]*b[v]>0){
          noise=Math.max(noise,Math.abs(b[v]))
          b[v]*=ice?-.963:-.794
        }
      }
    }
    if(noise>2.8&&time-lastRail>.055){
      api.sound(ice?'hit':'bounce',Math.min(noise*.023,.45),ice?1.65:1.22)
      lastRail=time
      if(ice)burst(b.x,b.z,'#bceeff',5)
    }
  }
  function contact(b,q){
    let dx=q.x-b.x,dz=q.z-b.z,d=len(dx,dz)
    if(d>=R*2)return
    if(!d){dx=d=.0001}
    dx/=d;dz/=d
    const gap=(2*R-d)*.5
    b.x-=gap*dx;b.z-=gap*dz;q.x+=gap*dx;q.z+=gap*dz
    // Equal masses exchange the normal component at the point of contact.
    let vb=b.vx*dx+b.vz*dz,vq=q.vx*dx+q.vz*dz
    const impulse=(vb-vq)*(ice?.989:.964)
    if(impulse<=0)return
    b.vx-=dx*impulse;b.vz-=dz*impulse
    q.vx+=dx*impulse;q.vz+=dz*impulse
    if(impulse>1.7){
      const src=Math.abs(vb)>Math.abs(vq)?b:q,dst=src===b?q:b
      if(src.owner!==-1){
        dst.owner=src.owner;dst.last=time;dst.chain=ice
      }
      if(time-lastHit>.035){
        api.sound('hit',Math.min(impulse*.041,.68),ice?1.41:1)
        lastHit=time
      }
      if(ice&&impulse>6)burst((b.x+q.x)/2,(b.z+q.z)/2,'#cbf4ff',5)
    }
  }
  function bump(p,b){
    let dx=b.x-p.x,dz=b.z-p.z,d=len(dx,dz)
    const radius=p.r+R
    if(d>=radius)return
    if(!d)dx=d=.0001
    dx/=d;dz/=d
    let vn=(p.vx-b.vx)*dx+(p.vz-b.vz)*dz
    const extra=radius-d
    b.x+=dx*extra;b.z+=dz*extra
    // Keep a striker from pinning a puck between its edge and the rail.
    const trapX=b.x-clamp(b.x,-W+R,W-R),trapZ=b.z-clamp(b.z,-H+R,H-R)
    if(ice&&(trapX||trapZ)){
      p.x=clamp(p.x-trapX,p===you?-W+p.r:.25,p===you?-.25:W-p.r)
      p.z=clamp(p.z-trapZ,-H+p.r,H-p.r)
      if(trapX)p.vx=-Math.sign(trapX)*Math.max(3,Math.abs(p.vx)*.45)
      if(trapZ)p.vz=-Math.sign(trapZ)*Math.max(3,Math.abs(p.vz)*.45)
    }
    if(vn<=0)return
    if(!ice&&p===cpu&&p.follow===b&&p.wind>0&&vn<4)return
    const impulse=ice?1.82*vn:vn*(p.dash>0?1.3:.95)
    b.vx+=impulse*dx;b.vz+=impulse*dz
    if(vn>1.3){
      b.owner=p.index;b.chain=false;b.last=time
      if(ice&&time-lastHit>.05){api.sound('hit',.34,1.25);lastHit=time}
    }
  }
  function chooseOpponentBall(){
    let best,priority=Infinity
    for(let b of balls)if(b.active){
      if(ice&&b.x<-1&&b.vx<=0)continue
      let cost=dist(cpu,b)
      if(ice){
        if(b.vx>0)cost-=Math.min(6,b.vx*.47)
        if(b.x>8)cost-=2
        if(b.vx>5&&b.x>0)cost-=6
      }else{
        if(b.owner===1&&time-b.last<1.25)cost+=14
        cost+=.21*dist(b,targetPocket(cpu,b))
        if(b.n===8)cost-=.52
      }
      if(cost<priority){best=b;priority=cost}
    }
    return best
  }
  function stepCPU(dt){
    const p=cpu
    aiDelay-=dt
    if(aiDelay<=0||!aiBall?.active){
      aiDelay=.125+rnd()*.13
      aiBall=chooseOpponentBall()
    }
    const b=aiBall
    let x=ice?9:2,z=0,speed=ice?9.95:5.4
    if(b){
      const d=dist(b,p)
      x=b.x;z=b.z
      if(ice){
        x=clamp(b.x+b.vx*.23+1.87,2.05,12.4)
        z=clamp(b.z+b.vz*.18,-H+1,H-1)
        if(d<2.6&&p.cool<=0&&(p.x>b.x-.5||b.x>11.8)){
          p.wind+=dt
          if(p.wind>.185)kick(p,b)
        }else if(d>=2.6)p.wind=0
      }else{
        if(d<2.13&&p.cool<=0){
          x=p.x;z=p.z
          if(p.follow!==b){p.wind=0;p.follow=b}
          p.wind+=dt
          if(p.wind>.54)kick(p,b)
        }else{p.wind=0;p.follow=null}
      }
    }
    if(time<1.65||(!ice&&p.cool>.98))speed=0
    steer(p,x-p.x,z-p.z,speed,dt,true)
  }
  function steer(p,x,z,speed,dt,follow){
    const d=len(x,z)||1
    const gain=1-Math.exp(-dt*(ice?17:15))
    const amount=(follow?Math.min(d*9,speed):speed)/d
    p.vx+=(x*amount-p.vx)*gain;p.vz+=(z*amount-p.vz)*gain
    if(len(p.vx,p.vz)>.45&&p.kick<.12)p.heading=Math.atan2(p.vx,p.vz)
  }
  function stepPlayer(dt){
    const k=api.keys,held=(a,b)=>+(k.has(a)||k.has(b))
    let x=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),z=held('KeyS','ArrowDown')-held('KeyW','ArrowUp')
    if(x||z)manual=false
    if(!ice&&dashTap>0&&you.recharge<=0){
      you.dash=.19;you.recharge=1.62;dashTap=0;api.sound('boost',.64)
    }
    if(ice&&manual){
      pointer.x=api.p.x/api.w*2-1;pointer.y=1-api.p.y/api.h*2
      ray.setFromCamera(pointer,camera);ray.ray.intersectPlane(ground,pointer)
      x=clamp(pointer.x,-W+1.1,-.25)-you.x;z=clamp(pointer.z,-H+1.1,H-1.1)-you.z
      steer(you,x,z,25,dt,true)
    }else{
      if(!x&&!z&&you.dash>0){x=Math.sin(you.heading);z=Math.cos(you.heading)}
      steer(you,x,z,ice?14:you.dash>0?20:8.7,dt,false)
    }
    const b=nearest(you,ice?2.58:1.99)
    if(b&&you.cool<=0&&(tap>0||k.has('Space'))){
      kick(you,b,aimTime>0&&tap>0)
    }
    tap-=dt;aimTime-=dt;dashTap-=dt
  }
  function physics(dt){
    time+=dt
    if(endTime>0){
      endTime-=dt
      if(endTime<=0&&!closed){
        closed=true
        api.finish(score[0]>score[1]?'Match won!':'CPU wins',score.join(' – ')+'  •  '+(ice?'Puck Pocket':'Pocket Kick'),score[0],score[0]>score[1])
      }
      return
    }
    stepPlayer(dt);stepCPU(dt)
    for(let p of players){
      p.x+=p.vx*dt;p.z+=p.vz*dt
      p.walk+=len(p.vx,p.vz)*dt*1.54
      for(let v of ['dash','recharge','cool','kick'])p[v]=Math.max(0,p[v]-dt)
    }
    const d=dist(you,cpu)||.00001,limit=you.r+cpu.r
    if(d<limit){
      const nx=(cpu.x-you.x)/d,nz=(cpu.z-you.z)/d
      const push=(limit-d)*(you.dash>0?.85:.5)
      const impulse=Math.max(0,(you.vx-cpu.vx)*nx+(you.vz-cpu.vz)*nz)
      you.x-=nx*(limit-d-push);you.z-=nz*(limit-d-push)
      cpu.x+=nx*push;cpu.z+=nz*push
      cpu.vx+=nx*impulse*.65;cpu.vz+=nz*impulse*.65
      you.vx-=nx*impulse*.48;you.vz-=nz*impulse*.48
    }
    for(let p of players){
      const bound=W-p.r
      p.x=clamp(p.x,ice&&p===cpu?.25:-bound,ice&&p===you?-.25:bound)
      p.z=clamp(p.z,-H+p.r,H-p.r)
    }
    for(const b of balls){
      if(!b.active){
        b.timer-=dt;if(b.timer<=0)respawn(b)
        continue
      }
      if(ice&&Math.abs(b.x)>W-1.35&&Math.abs(b.z)>H-1.35){
        b.vx-=Math.sign(b.x)*46*dt;b.vz-=Math.sign(b.z)*24*dt
      }
      const speed=len(b.vx,b.vz)
      const friction=ice?.115*speed+.21:2.8+.24*speed
      const k=clamp((Math.min(speed,ice?31:24)-dt*friction)/(speed||1),0,1)
      b.vx*=k;b.vz*=k;b.x+=dt*b.vx;b.z+=dt*b.vz
      if(!ice&&speed>.03){
        axis.set(b.vz,0,-b.vx).normalize()
        b.mesh.rotateOnWorldAxis(axis,dt*speed/R)
      }
      wall(b)
      if(!b.active)continue
      for(let p of players)bump(p,b)
      for(let j=b.n;j<balls.length;j++)if(balls[j].active)contact(b,balls[j])
      wall(b)
    }
  }
  let sx=1,sy=1,lift=1,cx=0,cy=0
  function screen(o,h=0){return [cx+o.x*sx,cy+o.z*sy-lift*h]}
  function cameraFit(dt){
    const aspect=api.w/api.h
    const half=Math.max(16.05/aspect,ice?10.15:9.83)
    camera.top=half;camera.bottom=-half;camera.left=-half*aspect;camera.right=half*aspect
    camera.updateProjectionMatrix()
    shake=Math.max(0,shake-dt)
    camera.position.x=shake*Math.sin(time*136)
    camera.updateMatrixWorld()
    sx=api.h/(half*2)
    const angle=Math.atan2(camera.position.z,camera.position.y)
    sy=sx*Math.cos(angle);lift=sx*Math.sin(angle)
    cx=api.w/2-camera.position.x*sx;cy=api.h/2
  }
  function ring(o,r,c,w=2,h=0){
    const [x,y]=screen(o,h)
    ctx.beginPath();ctx.ellipse(x,y,sx*r,sy*r,0,0,TAU)
    ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()
  }
  function label(p,text){
    const [x,y]=screen(p,ice?3.4:2.5),m=clamp(sx*.39,11,17)
    ctx.font='italic 800 '+m+'px "Barlow Condensed", sans-serif'
    ctx.textAlign='center';ctx.textBaseline='middle'
    const w=ctx.measureText(text).width+18
    const top=y-1.36*m-9
    ctx.beginPath();ctx.roundRect(x-w*.5,top,w,1.34*m,5);ctx.fillStyle='#0a121de5';ctx.fill()
    ctx.fillStyle=color[p.index];ctx.fillText(text,x,top+m*.67)
    ctx.beginPath();ctx.moveTo(x-4,y-7);ctx.lineTo(x+4,y-7);ctx.lineTo(x,y-2);ctx.fill()
  }
  function paintGuides(){
    if(!ice){
      const h=pockets[hot], [x,y]=screen(h,.55)
      ctx.save()
      ctx.shadowColor='#ffb117';ctx.shadowBlur=10
      ring(h,1.04,'#ffe660',3.6+.9*Math.sin(time*5),.5)
      ctx.fillStyle='#ffde5e';ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.font='italic 900 '+clamp(sx*.73,12,24)+'px "Barlow Condensed", sans-serif'
      ctx.fillText('+1',x,y)
      ctx.restore()
    }
    const b=nearest(you,ice?2.58:1.99)
    if(b&&you.cool<=0){
      const goal=!ice&&manual?manualAim(b):targetPocket(you,b)
      let [x1,y1]=screen(b,ice?.3:R),[x2,y2]=screen(goal,.4)
      const d=len(x1-x2,y1-y2)||1
      const trim=sx*R/d
      ctx.save()
      ctx.beginPath();ctx.moveTo(x1+(x2-x1)*trim,y1+(y2-y1)*trim)
      ctx.lineTo(x2,y2)
      ctx.shadowColor='#122300';ctx.shadowBlur=3
      ctx.setLineDash([sx*.15,sx*.19]);ctx.lineWidth=2.4;ctx.strokeStyle='#ffffffed';ctx.stroke()
      ctx.restore()
      ring(b,R+.12,color[0],2.2,ice?.32:R)
      ring(goal,(pockets.includes(goal)?(ice?1.36:1.15):.32)+.045*Math.sin(time*8),color[0],2.5,.46)
    }
    if(you.recharge>0||you.cool>0){
      const [x,y]=screen(you,-.25)
      ctx.lineWidth=3;ctx.strokeStyle=color[0]
      ctx.beginPath();ctx.arc(x,y,1.29*sx,-PI/2,TAU*(1-(ice?you.cool/2.05:Math.max(you.recharge/1.62,you.cool/1.08)))-PI/2);ctx.stroke()
    }
    if(cpu.wind>0&&!ice){
      const [x,y]=screen(cpu)
      ctx.lineWidth=3;ctx.strokeStyle=color[1]
      ctx.beginPath();ctx.arc(x,y,sx*1.12,-PI/2,TAU*cpu.wind/.54-PI/2);ctx.stroke()
    }
    for(const p of players)label(p,p===you?'YOU':'CPU')
  }
  function show(dt){
    for(const p of players){
      const model=p.model
      model.root.position.set(p.x,0,p.z)
      if(!ice){
        p.indicator.position.set(p.x,.033,p.z)
        model.root.rotation.y=p.heading
      }
      model.pose(p.walk,Math.min(1,len(p.vx,p.vz)/7),Math.sin(PI*(p.kick/.265)))
      p.shadow.position.set(p.x+.17,.016,p.z+.125)
    }
    for(const b of balls)if(b.active){
      b.root.position.set(b.x,0,b.z)
      b.shadow.position.set(b.x+.12,.016,b.z+.13)
      if(ice){
        b.light.material=b.top.material=b.chain?basicCombo:b.owner===0?lime:b.owner===1?red:white
        if(b.chain)ring(b,.75,'#ffce56',1.5,.21)
      }
      if(dt>0){
        b.history.push([b.x,b.z])
        if(b.history.length>10)b.history.shift()
      }
      if(len(b.vx,b.vz)>4.5){
        ctx.lineCap='round'
        const col=b.chain?'#ffe161':color[b.owner]||'#efffff'
        for(let j=1;j<b.history.length;j++){
          const [x,z]=b.history[j-1],[u,v]=b.history[j]
          ctx.strokeStyle=col;ctx.globalAlpha=j*.047;ctx.lineWidth=sx*R*.098*j
          ctx.beginPath();ctx.moveTo(cx+x*sx,cy+z*sy);ctx.lineTo(cx+u*sx,cy+v*sy);ctx.stroke()
        }
        ctx.globalAlpha=1
      }
    }
    for(let i=particles.length-1;i>=0;i--){
      const f=particles[i];f.life-=dt
      if(f.life<=0){particles.splice(i,1);continue}
      f.x+=f.vx*dt;f.z+=f.vz*dt
      const [x,y]=screen(f,.4+Math.sin(f.life/f.total*PI)*1.4)
      ctx.globalAlpha=f.life/f.total;ctx.fillStyle=f.col;ctx.fillRect(x,y,4,3)
    }
    ctx.globalAlpha=1;paintGuides()
    api.hud('YOU  '+score[0],'FIRST TO '+target,'CPU  '+score[1])
    const touch=api.p.touch
    api.hint(ice?(touch?'Drag to move • Tap near a puck for power':'Mouse or WASD to move  •  Click or Space for a power shot'):
      touch?'Move with the stick  •  Kick near a ball':'WASD to move  •  Space to kick  •  Shift to dash  •  Mouse to aim')
  }
  const basicCombo=basic('#ffcc48')
  function update(dt){
    if(closed)return
    cameraFit(dt)
    if(started&&dt>0){
      const n=Math.ceil(dt*125)
      for(let i=0;i<n&&!closed;i++)physics(dt/n)
    }
    show(dt)
  }
  return {scene,camera,update,
    keyDown(code){
      if(['KeyW','KeyS','KeyA','KeyD','Space','ShiftLeft','ShiftRight'].includes(code)||code.startsWith('Arrow'))started=true
      if(code==='Space'){manual=false;tap=.26;aimTime=0}
      if(code.startsWith('Shift'))dashTap=.24
    },
    pointerMove(p){if(!p.touch||p.down)manual=true;if(ice)started=true},
    pointerDown(){started=true;manual=true;tap=ice?.32:.23;aimTime=.38},
    pointerUp(){if(api.p.touch)manual=false},
    pause(){manual=false;tap=0;aimTime=0;dashTap=0},
    dispose(){basicCombo.dispose();lime.dispose();red.dispose();white.dispose()}
  }
}
