// Rebound Rush • Highline Court
import * as T from './three.js'

const PI = Math.PI, TAU=2*PI
const vec = (x,y,z)=>new T.Vector3(x,y,z)
const clamp = (x,a,b)=>Math.max(a,Math.min(b,x))
const halfX=4.4, halfZ=5.8, r=.13, gravity=9.81, wall=.922, hoopZ=-4.76, hoopY=3.05, rim=.385
const hoop=vec(0,hoopY,hoopZ)
const routes=[
  ['Direct',0,0],['Right bank',1,0],['Right + glass',1,-1],['Cross court',2,0],
  ['Triple bank',2,-1],['Rear bank',0,1],['Back glass',0,-1],
  ['Triple bank',-2,-1],['Cross court',-2,0],['Left + glass',-1,-1],['Left bank',-1,0]
]

function random(seed) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}

function paint(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=draw===wood?4:1
  return texture
}

function gradient(c,x,y,xx,yy,...colors){
  const g=c.createLinearGradient(x,y,xx,yy)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  return g
}

function glow(c,x,y,r,colors) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  c.fillStyle=g
  c.fillRect(x-r,y-r,r*2,r*2)
}

function skyline(c,w,h) {
  const rnd=random(88)
  const box=(x,y,dx,dy,color)=>{ c.fillStyle=color;c.fillRect(x,y,dx,dy) }
  box(0,0,w,h,gradient(c,0,0,0,810,'#0a1240','#2154a0','#9b82cd','#fc92ad','#ffbe83','#ffc47e'))
  const sx=w*.56,sy=666
  glow(c,sx,sy,704,['#fffbc7','#ff936c87','#ff659519','#ff827200'])
  // Bands of sunlit cirrus
  for(let i=0;i<134;i++){
    const x=rnd()*w,y=260+rnd()*440,len=28+rnd()*240
    for(let j=0;j<20;j++) {
      c.beginPath()
      c.fillStyle=j<15?'rgba(255,220,205,.047)':'rgba(255,236,178,.093)'
      c.ellipse(x+len*rnd(),y+10*rnd(),len*(.03+rnd()*.3),1+rnd()*5,-.05,0,TAU)
      c.fill()
    }
  }
  glow(c,sx,sy,155,['#ffffdb','#fff0aa88','#ffbc4900'])
  c.fillStyle='#fff9cd'
  c.beginPath();c.arc(sx,sy,44,0,TAU);c.fill()
  for(let i=0;i<9;i++){
    box(sx-75,sy+11+i*3,158,1.4,'#ffcd8855')
  }
  for(let layer=0;layer<3;layer++){
    c.beginPath(); c.moveTo(0,h)
    for(let x=0;x<w+10;x+=5) c.lineTo(x,747+15*layer+24*Math.cos(.008*x+layer)+12*Math.sin(.018*x)+4*rnd())
    c.lineTo(w,h); c.fillStyle=['#bb84a3','#a2779b','#8d6993'][layer]; c.fill()
  }
  const layers=[['#b87a99','#ec9a90'],['#805c8c','#b06b88'],['#53477f','#935488'],['#292956','#574179'],['#141738','#353064']]
  layers.forEach(([dark,light],n)=>{
    const size=1+n*.39
    for(let x=0;x<w;){
      const bw=(5+rnd()*18)*size, terrace=786+n*27
      const bh=(12+(rnd()**2)*52)*size+(rnd()>.92?60*size:0)
      const y=terrace-bh+(Math.abs(x-sx)<80?80:0)
      box(x,y,bw,h,dark)
      const side=x<sx?x+bw*.72:x
      box(side,y,bw*.28,h,light)
      if(rnd()>.5) box(x+bw*.24,y-5*size,bw*.54,5*size,dark)
      if(rnd()>.8) {
        box(x+bw*.5,y-size*16,1.7,size*16,dark)
        box(x+bw*.5,y-size*16,2,2,'#ff6570')
      }
      if(rnd()>.68) box(x,y+1,bw,1.4,n>1?'#ffd38a':'#ffae91')
      if(n>0) for(let i=x+size;i<x+bw-size;i+=size*2.45){
        for(let j=y+size*2;j<h;j+=size*3.7){
          const f=rnd()
          if(f>.39) continue
          box(i,j,size*1.6,size*1.7,f<.08?'#ffd386':f<.14?'#e2b1cb':'#b9b5fa36')
        }
      }
      x+=bw+size*rnd()*5
    }
  })
}

function wood(c,w,h) {
  const rnd=random(443)
  const U=w/(halfX*2)
  c.scale(U,h/(halfZ*2)); c.translate(halfX,halfZ)
  for(let j=0;j<87;j++) {
    const z=-halfZ+j*.135
    for(let x=-halfX-rnd()*2;x<halfX;){
      const d=.9+rnd()*1.74
      c.fillStyle='hsl('+(21+rnd()*9)+' 50% '+(50+rnd()*14)+'%)'
      c.fillRect(x,z,d+.012,.15)
      c.strokeStyle='#5b2f3f70'; c.lineWidth=.006;c.strokeRect(x,z,d,.135)
      for(let i=0;i<10;i++) {
        c.fillStyle=rnd()<.5?'#78341419':'#ffeed921'
        c.fillRect(x,z+.13*rnd(),rnd()*d,.003+rnd()*.006)
      }
      x+=d
    }
  }
  c.fillStyle='#32244848'; c.fillRect(-halfX,-halfZ,halfX*2,halfZ*2)
  function line(color,width,...points) {
    c.beginPath()
    for(let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
    c.strokeStyle=color; c.lineWidth=width; c.stroke()
  }
  function circle(x,z,rad,color,width,start=0,end=TAU,fill=false){
    c.beginPath();c.arc(x,z,rad,start,end)
    c.strokeStyle=color;c.lineWidth=width;c.fillStyle=color
    if(fill)c.fill()
    else c.stroke()
  }
  const white='#fff4dd',orange='#ff6c39',blue='#132d50e8'
  c.fillStyle=blue
  c.fillRect(-1.85,-halfZ,3.7,4.37)
  circle(0,-1.43,1.85,'#296186c7',.04,0,TAU,true)
  c.strokeStyle=white; c.lineWidth=.044
  c.strokeRect(-1.85,-halfZ,3.7,4.37)
  circle(0,-1.43,1.85,white,.048,0,PI)
  c.setLineDash([.24,.19]);circle(0,-1.43,1.85,white,.034,PI,TAU);c.setLineDash([])
  circle(0,hoopZ,1.08,white,.04,0,PI)
  for(const s of [-1,1]){
    for(let j=0;j<5;j++)line(white,.048,s*1.85,-4.65+j*.63,s*2.04,-4.65+j*.63)
    line(white,.04,s*1.08,hoopZ,s*1.08,-halfZ)
    line(white,.05,s*3.94,-halfZ,s*3.94,0)
  }
  circle(0,0,3.94,white,.05,0,PI)
  circle(0,0,4.055,orange,.11,0,PI)
  c.strokeStyle='#121c37db'; c.lineWidth=.48;c.strokeRect(-halfX,-halfZ,2*halfX,2*halfZ)
  c.strokeStyle=orange;c.lineWidth=.028;c.strokeRect(-halfX+.21,-halfZ+.21,2*halfX-.21*2,2*halfZ-.21*2)
  c.textAlign='center'
  c.fillStyle=white
  c.font='italic 900 0.58px Arial, sans-serif'
  c.fillText('OCHO',0,-1.04)
  for(const s of [-1,1]){
    c.save();c.translate(s*3.04,-1.9);c.rotate(-s*PI/2)
    c.fillStyle='#1a233ccc'
    c.font='900 .36px Arial, sans-serif'
    c.fillText('REBOUND  /  08',0,0)
    c.restore()
  }
  c.fillStyle=gradient(c,0,-6,0,6,'#393d6e5e','#fff4ea00','#ffefda17','#433866a1')
  c.fillRect(-halfX,-halfZ,halfX*2,halfZ*2)
  for(let i=0;i<300;i++) {
    const z=rnd()*halfZ*2-halfZ
    c.fillStyle='#ffbf6f13'
    c.fillRect(3.17-z*.32+rnd()*1.45-1.2,z,.12+rnd()*1.2,.009+rnd()*.08)
  }
}

function leather(c,w,h) {
  const rnd=random(67)
  c.fillStyle='#e86126'
  c.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4) {
    c.fillStyle=rnd()<.5?'#903a2792':'#ffc063aa'
    c.fillRect(x+(y%8?2:0),y,2.8,2.8)
  }
  function stripe(f){
    c.beginPath()
    for(let x=0;x<=w;x++) c.lineTo(x,f(x/w*TAU)*h)
    c.lineWidth=13;c.strokeStyle='#ffad575e';c.stroke()
    c.lineWidth=8;c.strokeStyle='#281b20';c.stroke()
  }
  stripe(()=>.5)
  for(const s of [-1,1]){
    stripe(t=>.5+s*(.185+.089*Math.cos(2*t)))
  }
  c.fillStyle='#26171a'
  for(let i=0;i<=2;i++) c.fillRect(i*w/2-4,0,8,h)
  c.textAlign='center'
  c.font='italic 900 53px Arial,sans-serif'
  c.fillText('OCHO',w*.125,h*.413)
  c.font='900 15px Arial,sans-serif'
  c.fillText('ARCADE  •  08',w*.125,h*.452)
}

// Batch the rails by wall so a reverse bank can see through the near posts.
function architecture(scene){
  const groups=Array.from({length:4},()=>({pos:[],rgb:[]}))
  const cube=new T.BoxGeometry().toNonIndexed(),p=cube.getAttribute('position')
  function box(x,y,z,dx,dy,dz,color){
    const {pos,rgb}=groups[y<=.6?0:z>5.4?1:x<-4.32?2:x>4.32?3:0]
    const col=new T.Color(color)
    for(let i=0;i<p.count;i++){
      pos.push(x+dx*p.getX(i),y+dy*p.getY(i),z+dz*p.getZ(i))
      const shade=p.getY(i)>0?1:.7
      rgb.push(col.r*shade,col.g*shade,col.b*shade)
    }
  }
  const metal='#17203c', trim='#4f5386', light='#fff7ce'
  // The rooftop edge and floors below it show in wide-angle reverse banks.
  box(0,-8.3,0,8.79,16.58,11.58,metal)
  for(let i=0;i<5;i++) {
    const top=-.86-3.2*i
    box(0,top,0,8.84,.12,11.64,trim)
    for(let j=0;j<7;j++){
      const x=(j-3)*1.12
      box(x,top-1.5,5.807,.9,1.87,.02,(j+3*i)%5===1?'#c58475':'#292750')
    }
  }
  for(const s of [-1,1]){
    for(const h of [.14,.4]){
      box(s*4.44,h,0,.16,.32,11.72,metal)
      box(0,h,s*5.84,8.8,.32,.16,metal)
    }
    for(const h of [.045,.56]){
      box(s*4.38,h,0,.08,.056,11.56,'#38e9fe')
      box(0,h,s*5.78,8.84,.056,.08,'#ff755b')
    }
    for(let i=-3;i<=3;i++){
      const z=5.8*i/3
      box(s*4.48,3.44,z,.11,6.88,.096,metal)
      box(s*4.407,3.44,z,.03,6.88,.024,trim)
      box(s*4.387,1.35,z,.02,1.38,.03,'#67f4ff')
      for(const y of [1.77,3.12,4.8,6.65])box(s*4.385,y,z,.08,.086,.156,light)
    }
    for(let i=-1;i<=1;i++){
      const x=2.2*i
      if(!i)continue
      box(x,3.44,s*5.86,.084,6.88,.11,metal)
      box(x,3.44,s*5.79,.02,6.88,.02,trim)
      box(x,.925,s*5.76,.03,.72,.04,'#ff765c')
      for(const y of [1.77,3.12,4.8,6.65])box(x,y,s*5.76,.12,.074,.05,light)
    }
    for(const h of [6.85,6.68]){
      box(s*4.43,h,0,.08,.062,11.6,h===6.85?metal:'#afefff')
      box(0,h,s*5.81,8.84,.062,.08,h===6.85?metal:'#ff977c')
    }
    for(let i=-5;i<5;i++){
      const z=i*1.06+.53
      box(s*4.34,.26,z,.052,.2,.055,trim)
    }
    // Exterior floodlight banks.
    for(const z of [-6.45,1.33,7.1]){
      const x=s*5.65
      box(x,3.12,z,.118,6.24,.11,metal)
      box(x,6.22,z,1.32,.59,.17,metal)
      for(let i=0;i<6;i++) for(let j=0;j<2;j++) {
        box(x-.53+i*.21,6.11+j*.218,z+.09,.17,.16,.04,light)
      }
    }
  }
  // Rigid backboard support, rim mounting plate, target square.
  box(0,1.94,-5.99,.28,3.88,.48,metal)
  for(const [xSize,ySize,y,t,col] of [[2.26,1.5,3.57,.087,metal],[2.13,1.37,3.57,.033,light],[.92,.665,3.405,.047,light]]){
    for(const s of [-1,1]){
      box(0,y+s*ySize*.5,-5.755,xSize+t,t,.05,col)
      box(s*xSize*.5,y,-5.755,t,ySize,.05,col)
    }
  }
  box(0,3.02,-5.68,.37,.21,.08,'#ff4e22')
  box(0,3.04,-5.38,.21,.067,.56,'#fb4f29')
  box(0,2.99,-5.46,.1,.12,.42,'#a92a1a')
  const walls=groups.map(({pos,rgb})=>{
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    const obj=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true}))
    scene.add(obj)
    return obj
  })
  cube.dispose()
  return ({x,z})=>{
    walls[1].visible=z<5.52
    walls[2].visible=x>-4.14
    walls[3].visible=x<4.14
  }
}

function buildCourt(scene){
  const mesh=(geo,mat,x=0,y=0,z=0)=>{
    const obj=new T.Mesh(geo,mat)
    obj.position.set(x,y,z)
    scene.add(obj)
    return obj
  }
  const basic=opts=>new T.MeshBasicMaterial(opts)
  const panel=(w,h,opts,x,y,z,angle=0)=>{
    const obj=mesh(new T.PlaneGeometry(w,h),basic(opts),x,y,z)
    obj.rotation.y=angle
    return obj
  }
  scene.background=new T.Color('#141738')
  const ambient = new T.HemisphereLight(0xfff1df,0x8c6b93,1.62)
  scene.add(ambient)
  const key = new T.DirectionalLight(0xffede0,2.35)
  key.position.set(-7,5,4);scene.add(key)
  const fill = new T.DirectionalLight(0xffac6a,3.55)
  fill.position.set(-8,6,-10);scene.add(fill)
  const city=new T.CylinderGeometry(80,80,125,128,8,true)
  const cityPos=city.getAttribute('position')
  for(let i=0;i<cityPos.count;i++)if(cityPos.getY(i)<-62)cityPos.setY(i,-105)
  mesh(city,basic({map:paint(4096,1024,skyline),side:T.BackSide}),0,30,0)
  const court=mesh(new T.PlaneGeometry(halfX*2,halfZ*2),basic({map:paint(1024,1536,wood)}))
  court.rotation.x=-PI/2
  const showWalls=architecture(scene)

  const glass=paint(768,512,(c,w,h)=>{
    c.fillStyle=gradient(c,0,0,0,h,'#2881bf4f','#d0e6ff11','#6590fe27','#3c62927e')
    c.fillRect(0,0,w,h)
    c.transform(1,0,-.52,1,0,0)
    for(let x=0;x<1300;x+=338){
      c.fillStyle='#d7fdff0d'
      c.fillRect(x,0,33,h);c.fillRect(x+43,0,6,h)
      c.fillStyle='#d0f8ff08';c.fillRect(x+65,0,83,h)
    }
  })
  const ad=paint(1024,64,(c,w,h)=>{
    c.fillStyle='#0f1b34'
    c.fillRect(0,0,w,h)
    c.fillStyle='#c2ff38';c.textAlign='center'
    c.font='italic 900 42px Arial, sans-serif';c.fillText('OCHO',w/2,47)
    c.font='italic 900 25px Arial, sans-serif'
    c.fillStyle='#ebf5ff'
    for(const x of [198,826])c.fillText('R E B O U N D   /   0 8',x,42)
    for(const x of [36,388,636,988]){
      c.save();c.translate(x,32);c.transform(1,0,-.3,1,0,0)
      c.fillStyle='#ff7351'
      for(let j=-1;j<=1;j++)c.fillRect(j*11-3,-14,5,28)
      c.restore()
    }
  })
  const glowMap=paint(128,128,c=>glow(c,64,64,64,['#fffdf9','#fff4c737','#ffdee30c','#ffebea00']))
  for(const s of [-1,1]){
    panel(11.61,6.34,{map:glass,transparent:true,depthWrite:false},s*4.4,3.69,0,-s*PI/2)
    panel(8.81,6.34,{map:glass,transparent:true,depthWrite:false},0,3.69,s*5.8,s<0?0:PI)
    for(let j=-1;j<=1;j+=2){
      panel(5.23,.327,{map:ad},s*4.328,.302,j*2.69,-s*PI/2)
    }
    panel(7.42,.367,{map:ad},0,.304,s*5.742,s<0?0:PI)
    for(const z of [-6.45,1.33,7.1]) {
      panel(3.25,2.36,{map:glowMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false},s*5.65,6.21,z+.17)
    }
  }
  panel(2.17,1.42,{color:0x112948,transparent:true,opacity:.68,depthWrite:false},0,3.57,-5.79)
  const ring=mesh(new T.TorusGeometry(rim,.029,12,48),new T.MeshPhongMaterial({color:0xff4018,emissive:0xd62f04}),0,hoopY,hoopZ)
  ring.rotation.x=PI/2
  const netGeo=new T.BufferGeometry(),netVert=[],netIndex=[]
  const rows=9, knots=14
  for(let i=0;i<rows;i++) {
    for(let j=0;j<knots;j++) {
      const a=(j+.5*(i%2))*TAU/knots, radius=rim-.167*(1-Math.exp(-i*.43))
      netVert.push(radius*Math.cos(a),-.079*i,radius*Math.sin(a))
      if(!i)continue
      const k=i*knots+j
      netIndex.push(k,k-knots,k,(i-1)*knots+(j+knots+(i%2?-1:1))%knots)
    }
  }
  netGeo.setAttribute('position',new T.Float32BufferAttribute(netVert,3))
  netGeo.setIndex(netIndex)
  const net=new T.LineSegments(netGeo,new T.LineBasicMaterial({color:0xfff9df}))
  net.position.copy(hoop)
  scene.add(net)
  const map=paint(1024,512,leather)
  const ball=mesh(new T.SphereGeometry(r,48,32),new T.MeshPhongMaterial({map,bumpMap:map,bumpScale:.00012,shininess:19,specular:0x493526}))
  const shadow=mesh(new T.PlaneGeometry(1,1),basic({
    map:paint(96,96,c=>glow(c,48,48,48,['#1e0f22','#13081880','#12062000'])),
    transparent:true,depthWrite:false
  }))
  shadow.rotation.x=-PI/2
  function animate(t,strength){
    const p=netGeo.getAttribute('position')
    for(let i=0;i<netVert.length;i+=3){
      const s=-netVert[i+1]/.64,d=s*strength
      const swell=1+d*.32*Math.sin(s*2+20*t)
      p.setXYZ(i/3,netVert[i]*swell+d*.18*Math.sin(15*t),netVert[i+1]-.13*d,
        netVert[i+2]*swell+d*.13*Math.cos(11*t))
    }
    p.needsUpdate=true
    shadow.position.set(ball.position.x,.012,ball.position.z)
    shadow.scale.setScalar(.52+.33*ball.position.y)
    shadow.material.opacity=.65/(1+.65*ball.position.y)
  }
  return {ball,animate,showWalls}
}

// Solve one axis of a reflected shot by measuring the unfolded route.
// Each segment after a bounce takes longer because the glass absorbs energy.
function routeSpeed(from,to,extent,n,time){
  if(!n) return (to-from)/time
  let s=Math.sign(n), total=extent-s*from
  for(let i=1;i<Math.abs(n);i++){
    total+=2*extent/Math.pow(wall,i)
    s=-s
  }
  return Math.sign(n)*(total+(extent-s*to)/Math.pow(wall,Math.abs(n)))/time
}

function launch(from,tx,tz,mx,mz){
  const distance=Math.hypot(2*halfX*mx-from.x,(mz?2*halfZ*mz-hoopZ:hoopZ)-from.z)
  const time=clamp(1.35+.023*(distance-8),1.25,1.69)
  return vec(routeSpeed(from.x,tx,halfX-r,mx,time),gravity*time/2+(hoopY-from.y)/time,
    routeSpeed(from.z,tz,halfZ-r,mz,time))
}

function simulate(from,velocity){
  // Both preview and live shots use this fixed-step solver.
  return {p:from.clone(),v:velocity,t:0,banks:0,rimHits:0,landed:false,made:false,scoredAt:0,
    contact:false,wallHit:null}
}

const step=1/240
const normal=vec()
function advance(b) {
  const {p,v}=b
  const y0=p.y
  b.t+=step
  p.addScaledVector(v,step)
  p.y-=gravity*step*step/2
  v.y-=gravity*step
  b.wallHit=null
  if(Math.abs(p.x)>halfX-r) {
    const limit=Math.sign(p.x)*(halfX-r)
    p.x=limit-(p.x-limit)*wall
    v.x*=-wall;b.banks++;b.wallHit='side'
  }
  if(Math.abs(p.z)>halfZ-r) {
    const limit=Math.sign(p.z)*(halfZ-r)
    p.z=limit-(p.z-limit)*wall
    v.z*=-wall;b.banks++;b.wallHit='end'
  }
  const d=Math.hypot(p.x,p.z-hoopZ),dy=p.y-hoopY
  if(!b.made && !b.landed && y0>=hoopY && dy<0 && d<rim-.052) {
    b.made=true;b.scoredAt=b.t
    // Catch the ball in the net, then let it drop.
    v.x=v.x*.16-p.x*5;v.z=v.z*.16-(p.z-hoopZ)*5;v.y*=.7
  }
  const inRim=!b.made && Math.hypot(d-rim,dy)<r+.029 && d>0
  if(inRim){
    normal.set(p.x*(1-rim/d),dy,(p.z-hoopZ)*(1-rim/d))
    const dep=r+.029-normal.length()
    normal.normalize()
    p.addScaledVector(normal,dep+.0001)
    if(v.dot(normal)<0) {
      v.addScaledVector(normal,-1.65*v.dot(normal))
      v.multiplyScalar(.95)
      if(!b.contact)b.rimHits++
    }
  }
  b.contact=inRim
  if(b.made && dy>-.64){
    v.x*=.87;v.z*=.87
  }
  if(p.y<r){
    p.y=r;v.y=Math.abs(v.y)*.61
    v.x*=.8;v.z*=.8;b.landed=true
  }
}

const white='#f8fcff',lime='#c2ff38',orange='#ff8461',blue='#5dedff'
function dot(c,x,y,r,color,stroke=0) {
  c.beginPath(); c.arc(x,y,r,0,TAU)
  if(stroke){c.strokeStyle=color;c.lineWidth=stroke;c.stroke()}
  else {c.fillStyle=color;c.fill()}
}
function label(c,text,x,y,size,color=white){
  c.fillStyle=color
  c.textAlign='center'
  c.textBaseline='middle'
  c.font='italic 800 '+size+'px "Barlow Condensed", sans-serif'
  c.fillText(text,x,y)
}
function pill(c,x,y,w,h,r,color){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}

export function create(api){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,api.w/api.h,.035,189)
  const {ball,animate,showWalls}=buildCourt(scene)
  const rng=random(api.seed)
  const c=api.ctx,spot=vec(),forward=vec(),right=vec()
  const view=vec(),focus=vec(),wTemp=vec()
  const vel=vec(),dots=[],contacts=[],trail=[],bursts=[]
  let route=1,shot=0,score=0,streak=0,totalBanks=0,baskets=0
  let ox=0,oz=0,drag=null,clock=0,accum=0,flight=null,outcome='',endAt=0
  let ready=false,done=false,dirty=true,net=0,hold=0,aimCam=1.4,aspect=0
  const world=(x,z)=>vec(right.x*x-forward.x*z,0,hoopZ+right.z*x-forward.z*z)
  const project=p=>{
    wTemp.copy(p).project(camera)
    return [(wTemp.x*.5+.5)*api.w, (.5-wTemp.y*.5)*api.h]
  }
  function newBall(){
    flight=null;outcome='';drag=null;net=0;hold=0;accum=0;dirty=true
    trail.length=0;bursts.length=0
    const dir=shot%2?-1:1
    spot.set(!shot?0:dir*(.72+rng()*2.26),1.67,!shot?3.65:1.02+3.15*rng())
    forward.set(-spot.x,0,hoopZ-spot.z).normalize()
    right.set(-forward.z,0,forward.x)
    ball.position.copy(spot)
    ball.rotation.set(0,-PI/4+Math.atan2(-forward.x,-forward.z),-.21)
    const a=shot?rng()*TAU:.7,miss=shot?.66+rng()*.53:.81
    ox=-Math.cos(a)*miss
    oz=Math.max(-.75,Math.sin(a)*miss)
    shot++
    recompute()
    setView()
    api.hint('Drag to center the dot  •  Release to shoot')
  }
  function recompute(){
    const [,mx,mz]=routes[route]
    const banks=Math.abs(mx)+Math.abs(mz)
    const target=Math.hypot(ox,oz)<.18/(1+.4*banks)?hoop:world(ox,oz)
    if(target!==hoop)target.z=Math.max(-halfZ+r+.06,target.z)
    vel.copy(launch(spot,target.x,target.z,mx,mz))
    const b=simulate(spot,vel.clone())
    dots.length=contacts.length=0
    let i=0
    while(b.t<2.45 && !b.landed && !b.made){
      advance(b)
      if(b.wallHit) contacts.push(b.p.clone())
      if(++i%10===0 || (i<25 && i%5===0)) dots.push(b.p.clone())
      if(b.p.y<hoopY-.45 && b.v.y<0)break
    }
    ready=b.made
    dirty=false
    // Fit the full ideal route in the shot, including reverse banks.
    const base=simulate(spot,launch(spot,0,hoopZ,mx,mz))
    const ty=Math.tan(camera.fov*PI/360),tx=ty*camera.aspect
    aimCam=1.49
    while(!base.made && !base.landed && base.t<2.25){
      advance(base)
      const p=wTemp.copy(base.p).sub(spot)
      const z=p.dot(forward),x=Math.abs(p.dot(right))
      const a=.69*ty+.115
      aimCam=Math.max(aimCam,x/(tx*.79)-z,(p.y-z*a)/(a+.124))
    }
    aimCam=Math.min(aimCam,22)
  }
  function setView(){
    view.copy(spot).addScaledVector(forward,-aimCam)
    view.y=spot.y+aimCam*.124
    focus.copy(view).addScaledVector(forward,aimCam+spot.distanceTo(hoop))
    focus.y+=.115*(aimCam+spot.distanceTo(hoop))
    const portrait=clamp((1.28-camera.aspect)/.75,0,1)
    view.y+=portrait*aimCam*.245
    focus.y+=portrait*(2.5-focus.y)
    if(flight) {
      const t=clamp((flight.t-.6)/.95,0,1)
      const zoom=t*t*(3-2*t)
      const end=vec(spot.x*.27,2.72,hoopZ-3.83*forward.z)
      view.lerp(end,zoom)
      const destination=vec(0,hoopY-.12,hoopZ)
      destination.lerp(ball.position,flight.made?.45:.66)
      focus.lerp(destination,zoom)
    }
    camera.position.copy(view)
    showWalls(view)
    camera.lookAt(focus)
    camera.updateMatrixWorld()
    if(flight && !flight.landed){
      const p=wTemp.copy(ball.position).project(camera)
      const over=Math.max(Math.abs(p.x)-.76,Math.abs(p.y)-.69)
      if(over>0){
        const dist=focus.distanceTo(view)
        const desired=wTemp.copy(ball.position).sub(view).setLength(dist).add(view)
        focus.lerp(desired,over/(.69+over))
        camera.lookAt(focus)
        camera.updateMatrixWorld()
      }
    }
  }
  function changeRoute(d){
    if(flight || done)return
    route=(route+routes.length+d)%routes.length
    drag=null
    dirty=true
    api.sound('click',.54,1.07)
  }
  function fire(){
    if(flight||done)return
    if(dirty)recompute()
    flight=simulate(spot,vel.clone())
    trail.push(spot.clone())
    api.hint('')
    api.sound('swoosh',.9,.85)
  }
  function onScore(b) {
    const n=b.banks
    totalBanks+=n;baskets++
    const points=2+3*n+(b.rimHits?0:1)+Math.min(streak,3)
    streak++
    score+=points
    outcome=(n>=3?'Triple bank':n===2?'Double bank':n===1?'Bank shot':b.rimHits?'In the bucket':'Swish')+'  +'+points
    net=1;endAt=clock+1.08
    api.toast(outcome,.94)
    api.hint([n+' wall'+(n===1?'':'s'),!b.rimHits?'Clean +1':'',streak>1?'Streak +'+Math.min(streak-1,3):''].filter(Boolean).join('   •   '))
    api.sound('goal',.93,1+.045*n)
    api.sound('crowd',.65,1.08)
    bursts.push({t:clock,p:hoop.clone(),goal:true})
  }
  function moveBall(dt){
    const b=flight
    const slow=b.v.y<0 && Math.abs(b.p.y-hoopY)<.7 && Math.abs(b.p.z-hoopZ)<1.7
    accum+=dt*(slow?.58:1)
    while(accum>=step){
      const before=b.rimHits,landed=b.landed
      advance(b)
      if(b.wallHit && !b.landed && !b.made) {
        bursts.push({t:clock,p:b.p.clone(),count:b.banks})
        api.sound('bounce',.83,.9+.085*b.banks)
      }
      if(b.rimHits>before)api.sound('hit',.64,1.7)
      if(b.made && !outcome)onScore(b)
      if(b.landed&&!landed)api.sound('bounce',.52,.8)
      if(!outcome && (b.landed || b.t>3.6)) {
        streak=0
        outcome=b.rimHits?'Off the rim':'Miss'
        api.toast(outcome,.66)
        api.sound('miss',.54)
        endAt=clock+.76
      }
      accum-=step
    }
    ball.position.copy(b.p)
    ball.rotation.x+=dt*8.75
    ball.rotation.z-=dt*b.v.x*1.12
    trail.push(b.p.clone())
    if(trail.length>13)trail.shift()
    if(outcome && clock>=endAt){
      if(shot===10) {
        done=true
        api.finish(score>=40?'Challenge cleared':'Round over',baskets+' of 10 made  •  '+totalBanks+' scoring banks  •  '+score+' / 40 pts',score,score>=40)
      } else newBall()
    }
  }
  function drawPath(){
    const color=ready?lime:white
    c.shadowColor='#09133190';c.shadowBlur=4
    for(let i=1;i<dots.length;i++){
      const p=dots[i], [x,y]=project(p)
      if(p.y>=hoopY-.1 || p.z>hoopZ+1){
        const size=clamp(.027*api.h/camera.position.distanceTo(p),1.65,4.2)
        dot(c,x,y,size,color)
      }
    }
    c.shadowBlur=0
    for(let i=0;i<contacts.length;i++){
      const [x,y]=project(contacts[i])
      dot(c,x,y,17,'#061628bf')
      dot(c,x,y,17,ready?lime:blue,1.6)
      label(c,'+'+3*(i+1),x,y+1,14,ready?lime:blue)
    }
    if(ready){
      const [x,y]=project(hoop)
      dot(c,x,y,api.h*.055+Math.sin(clock*6)*3,lime,2)
    }
  }
  function drawEffects(){
    c.save()
    const [cx,cy]=project(ball.position)
    const radius=r*api.h/(2*Math.tan(camera.fov*PI/360)*camera.position.distanceTo(ball.position))
    c.beginPath();c.rect(0,0,api.w,api.h)
    c.moveTo(cx+radius,cy);c.arc(cx,cy,radius,0,TAU)
    c.clip('evenodd')
    for(let i=1;i<trail.length;i++){
      const [x,y]=project(trail[i-1]),[u,v]=project(trail[i])
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
      c.globalAlpha=i/trail.length*.62;c.lineCap='round'
      c.strokeStyle=flight.made?lime:flight.banks?blue:'#ffbf66'
      c.lineWidth=i*1.18;c.stroke()
    }
    c.restore()
    for(const burst of bursts){
      const t=(clock-burst.t)/.48
      if(t>=1)continue
      const [x,y]=project(burst.p)
      c.globalAlpha=1-t
      const color=burst.goal?lime:blue
      dot(c,x,y,9+t*(burst.goal?94:49),color,4*(1-t))
      for(let i=0;i<16;i++){
        const a=TAU*i/16,d=8+Math.sqrt(t)*(1+i%3*.51)*(burst.goal?75:41)
        dot(c,x+d*Math.cos(a),y+d*Math.sin(a)+t*t*13,3*(1-t),color)
      }
      if(!burst.goal)label(c,'+'+3*burst.count,x,y-27-t*52,24,white)
      c.globalAlpha=1
    }
  }
  function layout(){
    const small=api.w<800||api.h<465
    const bottom=api.h-(api.w<705?56:21)
    const w=small?166:220,h=small?46:60
    return {x:api.w-w-(small?13:22),y:bottom-h,w,h,small,bottom}
  }
  function drawControls(){
    const {x,y,w,h,small,bottom}=layout()
    const size=small?36:47,cx=(small?13:22)+size,cy=bottom-size
    // Top-down sight makes depth readable even on steep bank shots.
    dot(c,cx,cy,size,'#081120eb')
    dot(c,cx,cy,size-1,'#ffffff62',1)
    dot(c,cx,cy,size*.26,ready?lime:'#fff8',1.6)
    const s=size*.66
    c.strokeStyle='#ffffff58';c.lineWidth=1;c.beginPath()
    c.moveTo(cx-s,cy);c.lineTo(cx+s,cy)
    c.moveTo(cx,cy-s);c.lineTo(cx,cy+s);c.stroke()
    const k=size*.8/Math.max(1.16,Math.hypot(ox,oz))
    dot(c,cx+k*ox,cy+k*oz,6,ready?lime:orange)
    if(!small){
      c.shadowColor='#061225';c.shadowBlur=5
      label(c,ready?'LOCKED':'AIM',cx,cy-size-13,15,ready?lime:white)
      c.shadowBlur=0
    }
    pill(c,x,y,w,h,11,'#081120ed')
    const xc=x+w/2,yc=y+h/2
    const [name,mx,mz]=routes[route],n=Math.abs(mx)+Math.abs(mz)
    label(c,name.toUpperCase(),xc,yc-(small?7:10),small?14:18,white)
    label(c,n?'BANK  +'+3*n:'NO BANK',xc,yc+(small?9:11),small?11:13,blue)
    for(const side of [-1,1]){
      const xx=xc+side*(w/2-(small?17:23))
      const yy=yc-(small?0:9)
      c.beginPath();c.moveTo(xx-side*3,yy-6);c.lineTo(xx+side*3,yy);c.lineTo(xx-side*3,yy+6)
      c.lineWidth=2.5;c.lineJoin='round';c.lineCap='round';c.strokeStyle=lime;c.stroke()
      if(!small)label(c,side===-1?'Q':'E',xx,yc+12,13,'#cdcfd8')
    }
  }
  function update(dt){
    if(done)return
    clock+=dt
    if(aspect!==camera.aspect){aspect=camera.aspect;dirty=true}
    if(flight)moveBall(dt)
    else {
      const k=api.keys
      const dx=Number(k.has('ArrowRight')||k.has('KeyD'))-Number(k.has('ArrowLeft')||k.has('KeyA'))
      const dz=Number(k.has('ArrowDown')||k.has('KeyS'))-Number(k.has('ArrowUp')||k.has('KeyW'))
      if(dx||dz){
        hold+=dt
        const delta=dt*Math.min(1.76,.91+hold*1.23)
        ox=clamp(ox+dx*delta,-2.86,2.86);oz=clamp(oz+dz*delta,-.75,2.86)
        dirty=true
      } else hold=0
      if(dirty)recompute()
    }
    net*=Math.exp(-dt*3.24)
    animate(clock,net)
    setView()
    c.save()
    if(!flight){
      drawPath()
      drawControls()
    }else drawEffects()
    c.restore()
    if(api.w<430)api.hud(score+'/40','BALL '+shot+'/10','×'+streak)
    else api.hud(score+' / 40 PTS','BALL  '+shot+'/10','STREAK  '+streak)
  }
  function pointerMove(p){
    if(!drag || flight || done)return
    const gain=1/Math.max(76,Math.min(api.h*.18,134))
    ox=clamp(drag.ox+(p.x-drag.x)*gain,-2.86,2.86)
    oz=clamp(drag.oz+(p.y-drag.y)*gain,-.75,2.86)
    dirty=true
  }
  function pointerDown(p){
    if(flight || done)return
    const {x,y,w,h}=layout()
    if(p.x>=x-4 && p.x<=x+w+4 && p.y>=y-4 && p.y<=y+h+4) {
      changeRoute(p.x<x+w/2?-1:1)
      return
    }
    drag={x:p.x,y:p.y,ox,oz}
  }
  function pointerUp(p){
    if(!drag || flight || done)return
    pointerMove(p)
    drag=null
    fire()
  }
  function keyDown(code){
    if(code==='Space'){drag=null;fire()}
    if(code==='KeyQ')changeRoute(-1)
    if(code==='KeyE')changeRoute(1)
  }
  newBall()
  return {scene,camera,update,pointerDown,pointerMove,pointerUp,keyDown,pause(){drag=null},dispose(){}}
}
