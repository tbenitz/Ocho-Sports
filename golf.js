import * as T from './three.js'

// Course space uses x for lateral position and s for metres down the hole.
// A single field describes the painted grass, minimap, puck drag and AI.
const TAU = 2 * Math.PI, MAX = 48, PAD = 38, WIDTH = 148
const LIME = '#c2ff38', CORAL = '#ff624e', INK = '#0d1724'
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const dist = (a, b) => Math.hypot(a.x - b.x, a.s - b.s)
const heading = (a, b) => Math.atan2(b.x - a.x, b.s - a.s)
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
const mix = (a, b, t) => a + t * (b - a)
const at = (p, a, n) => ({ x:p.x + Math.sin(a) * n, s:p.s + Math.cos(a) * n })
function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let v = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    v ^= v + Math.imul(v ^ (v >>> 7), 61 | v)
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296
  }
}
function paper(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}
function texture(ctx) {
  const t = new T.CanvasTexture(ctx.canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
function oval(c, x, y, w, h, fill) {
  c.fillStyle = fill
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, TAU)
  c.fill()
}
function course(seed, index) {
  const rng = random(seed)
  const length = Math.round(108 + rng()*35 + index * 26)
  const sign = rng() < .5 ? -1 : 1, freq = 1 + rng() * 1.6
  const bend = sign * (8 + 7*rng()), drift = (rng() - .5) * 24
  const k = rng() * TAU
  function center(s) {
    const u = clamp(s / length, 0, 1)
    return drift*u + bend*Math.sin(u*Math.PI*freq) + 2.8*(Math.cos(u*10 + k) - Math.cos(k))
  }
  const width = s => 11 + 2.5*Math.sin(.12*s+k) + 1.6*Math.cos(s*.19)
  const cup = {x:center(length), s:length}
  const green = {w:9.8 + rng()*3, h:9.5 + rng()*2}
  const hazards = []
  const n = Math.round(length/24)
  let side = sign
  for (let i=0; i<n; i++) {
    side = rng() < .72 ? -side : side
    const s = 19 + (length-36)*(i+rng()*.55) / n
    const pond = i===0 || (i>1 && rng() < .45)
    const w = (pond ? 7 : 4) + rng()*4
    const h = (pond ? 6 : 3) + rng()*4
    const skew = (center(s+h) - center(s-h)) / (2*h)
    // Reserve a continuous playable lane, even on sharp doglegs.
    const x = center(s) + side * (w + 4.8 + rng()*2.5)
    hazards.push({x,s,skew,w,h,pond})
  }
  function surface(x, s) {
    const offset=Math.abs(x-center(s))
    if (s < -8 || s > length+15 || offset > 22) return 'out'
    for (const z of hazards) {
      const ds = s-z.s
      if (Math.abs(ds) < z.h && ((x-z.x-ds*z.skew)/z.w)**2+(ds/z.h)**2 < 1)
        return z.pond ? 'water' : 'sand'
    }
    if (((x-cup.x)/green.w)**2 + ((s-length)/green.h)**2 < 1) return 'green'
    return offset < width(s) ? 'fairway' : 'rough'
  }
  return {rng, length, cup, center, width, green, hazards, surface}
}

// Integrate work against friction in small distance increments. Preview,
// CPU and the live shot use this same trace, including high-speed cup hits.
function trace(field, from, a, power, keepPath=true) {
  let dx = Math.sin(a), ds = Math.cos(a), rim = 0
  const path = keepPath ? [{x:from.x, s:from.s, t:0}] : null
  let energy = power, x = from.x, s = from.s, t = 0
  let ground = field.surface(x,s)
  while (energy > .0001) {
    const drag = ground==='sand' ? 3.6 : ground==='rough' ? 1.85 : ground==='green' ? .88 : 1
    const step = Math.min(.21, energy/drag)
    const next = Math.max(0, energy - step*drag)
    if (keepPath) t += 2*step / (Math.sqrt(32*energy)+Math.sqrt(32*next))
    energy = next
    x += dx*step
    s += ds*step
    ground = field.surface(x,s)
    if (path) path.push({x,s,t})
    if (ground==='out' || ground==='water') break
    if (ground!=='green' || rim) continue
    const gap=Math.hypot(x-field.cup.x,s-field.cup.s)
    if (energy>8 && gap<.64) {
      // Strike the lip too hard and the post kicks the puck back onto the green.
      rim=t || 1
      const nx=(x-field.cup.x)/Math.max(.0001,gap), ns=(s-field.cup.s)/Math.max(.0001,gap)
      const dot=dx*nx+ds*ns
      dx-=2*dot*nx
      ds-=2*dot*ns
      energy*=.22
    } else if(energy<=8 && gap<.62+.98*clamp(1-energy/12,0,1)) {
      if(path) path.push({...field.cup, t:t+.13})
      ground = 'cup'
      break
    }
  }
  return {path, ground, rim, end:path ? path[path.length-1] : {x,s}}
}
function chooseLine(field, p) {
  const gap = dist(p,field.cup)
  let aim, best = -Infinity
  const goal = heading(p,field.cup)
  for (let j=0; j<=30; j++) {
    const a = goal + (j%2===0 ? 1 : -1)*Math.ceil(j/2)*.078
    const power = Math.min(MAX, Math.max(6,gap*1.46+1))
    const r = trace(field,p,a,power,false)
    if (r.ground==='cup' || r.rim) return a
    const score = -dist(r.end,field.cup) - .12 * Math.abs(r.end.x-field.center(r.end.s))
      - ({out:95,water:100,sand:6,rough:2}[r.ground] || 0)
    if (score > best) { aim = a; best = score }
  }
  // A narrow dogleg may need a shorter first shot. Aim alongside the
  // nearest clear lane and let the player choose how hard to hit.
  if (best < -gap-12) return heading(p,{x:field.center(p.s+12),s:p.s+12})
  return aim
}
function planRival(field, p, rng, hole) {
  const gap = dist(p, field.cup)
  const goal = heading(p,field.cup)
  let best = Infinity, form
  const strength = .82 + rng()*.16 + hole*.02
  const max = strength*MAX
  for (let i=0; i<=38; i++) {
    const a = goal + (i%2===0 ? 1 : -1)*Math.ceil(i/2)*.093
    const choices = [Math.min(max, gap*.98+.45), max]
    if (i%2 || best>gap-.53*max) choices.push(max*.65,max*.35)
    for (const power of choices) {
      const r = trace(field,p,a,power,false)
      if (r.ground==='cup') return {a, power}
      const cost = dist(r.end,field.cup) + .29 * Math.abs(r.end.x-field.center(r.end.s))
        + ({out:150,water:150,sand:7,rough:5}[r.ground] || 0)
      if (cost < best) { best = cost; form = {a, power} }
    }
  }
  const off = form.a + (rng()-.5)*.096
  const power = form.power * (.93+rng()*.07)
  if(!['out','water'].includes(trace(field,p,off,power,false).ground)) return {a:off,power}
  return form
}

function mesh(parent, geo, mat, x=0,y=0,z=0) {
  const b = new T.Mesh(geo,mat)
  b.position.set(x,y,z)
  parent.add(b)
  return b
}
function group(parent,x=0,y=0,z=0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x,y,z)
  return g
}
function disposeGroup(parent) {
  const resources = new Set()
  parent.traverse(o => {
    if (o.geometry) resources.add(o.geometry)
    if (o.material) { resources.add(o.material); if(o.material.map) resources.add(o.material.map); if(o.material.lightMap) resources.add(o.material.lightMap) }
    if (o.isInstancedMesh) resources.add(o)
  })
  for (const res of resources) res.dispose()
  parent.removeFromParent()
}

// Wrap a seeded alpine skyline around the course. Distant ridgelines cost
// one draw call and move with the camera at infinity.
function skyline(parent, rng, hole) {
  const w = 4096, h=768, c=paper(w,h)
  const grad = c.createLinearGradient(0,0,0,550)
  const skies = [
    ['#237fc4','#76cef0','#fff4d9'],
    ['#3865ac','#8abeeb','#ffe9cd'],
    ['#584c9b','#e099a1','#ffe098']
  ][hole]
  skies.forEach((v,i)=>grad.addColorStop(i/2,v))
  c.fillStyle = grad
  c.fillRect(0,0,w,h)
  for (let n=0;n<57;n++) {
    const x = rng()*w, y = 165+rng()*294
    const size = 26+rng()*76
    for (let i=0;i<10;i++) {
      const q = (i-5)/5
      oval(c, x+q*size*1.55, y+q*q*12, size*(.4+rng()*.6), size*(.06+.23*rng()), '#fff8e524')
    }
  }
  for (let layer=0;layer<4;layer++) {
    const color = ['#adcbdb','#86a9bd','#628ba1','#4b7e81'][layer]
    const shade = ['#95b6cb','#7495ac','#537892','#386c73'][layer]
    const phase = rng()*TAU, ease = 1-layer*.16
    const line = x => {
      const a = x/w * TAU
      return 415+layer*36+ease*(31*Math.cos(7*a+phase)+42*Math.sin(18*a+phase)+19*Math.cos(45*a)+9*Math.sin(88*a+phase)+5*Math.sin(159*a))
    }
    for (let x=0;x<w;x+=2) {
      const y = line(x)+rng()*3
      const shadow = line(x+12)<line(x)
      const snow = Math.max(0, (395-y)*.47 + 9*Math.sin(x*.15)+8*rng())
      c.fillStyle = shadow ? shade : color
      c.fillRect(x,y,2,h-y)
      if (snow>0 && layer<2) {
        c.fillStyle = shadow ? '#d5e3ee' : '#fffaf2'
        c.fillRect(x,y,2,snow)
      }
      if(layer===3) {
        c.fillStyle = shade
        c.fillRect(x,y-rng()*11,2,12)
      }
    }
  }
  const veil=c.createLinearGradient(0,326,0,533)
  const mist=['#c7e6ef','#d7e5f4','#ffd8be'][hole]
  veil.addColorStop(0,mist+'00')
  veil.addColorStop(.61,mist+'3d')
  veil.addColorStop(1,mist)
  c.fillStyle=veil
  c.fillRect(0,0,w,h)
  const sky = mesh(parent,new T.CylinderGeometry(195,195,119,72,1,true),
    new T.MeshBasicMaterial({map:texture(c), fog:false, side:T.BackSide}))
  return sky
}

// Baking static sunlight and local contact shadows straight into the grass
// keeps hundreds of trees and banks inexpensive on integrated graphics.
function landscape(parent, f, hole) {
  const {rng,length,center,width,cup,green,hazards}=f
  const depth = length+2*PAD
  const c = paper(1024,2048)
  const {canvas} = c
  c.setTransform(canvas.width/WIDTH,0,0,-canvas.height/depth,canvas.width/2,canvas.height*(length+PAD)/depth)
  function stripe(points, color) {
    c.beginPath()
    for(let i=0;i<points.length;i++) c.lineTo(...points[i])
    c.closePath()
    c.fillStyle=color
    c.fill()
  }
  const rough = ['#5e953f','#73973e','#859345'][hole]
  const base = ['#8fc44b','#9fc64c','#a6bd54'][hole]
  c.fillStyle=rough
  c.fillRect(-WIDTH/2,-PAD,WIDTH,depth)
  for (let i=0;i<3800;i++) oval(c, rng()*WIDTH-WIDTH/2,rng()*depth-PAD, rng()*6,rng()*4, rng()<.5?'#143d2c0b':'#c3df720d')
  for (let band=2;band>=0;band--) {
    const points=[]
    for (let side of [-1,1]) {
      for (let i=0;i<=length+14;i++) {
        const s = side===-1 ? i-6 : length+8-i
        const size = Math.min(1, .6 + (s+6)/25, .65 + (length+8-s)/18)
        points.push([center(s)+side*(width(s)*size+band*1.05),s])
      }
    }
    stripe(points, [base,'#77ab43','#699942'][band])
  }
  c.save()
  c.clip()
  c.rotate((rng()-.5)*1.1)
  c.fillStyle='#23562624'
  for (let s=-90;s<length+120;s+=7) c.fillRect(-260,s,520,3.5)
  c.rotate(Math.PI/2)
  c.fillStyle='#fff8930c'
  for (let s=-260;s<260;s+=9) c.fillRect(-260,s,520,4.5)
  c.restore()
  for (let i=2;i>=0;i--) oval(c,cup.x,cup.s,green.w+i*.46,green.h+i*.46,['#94d555','#75b643','#519337'][i])
  c.save()
  c.clip()
  c.fillStyle='#2f864312'
  for(let s=length-15;s<length+15;s+=2.5) c.fillRect(-60,s,120,1.25)
  c.restore()
  c.fillStyle='#365b373d'
  c.fillRect(-4,-2.4,8,4.8)
  c.fillStyle='#8fd65b'
  c.fillRect(-3.96,-2.3,7.92,4.65)
  for (let i=0;i<2;i++) {
    c.fillStyle=i ? '#ff8059' : '#d1ff75'
    c.fillRect(i ? .65 : -2.65, -.5, 2, .06)
  }
  for(const z of hazards) {
    c.save()
    c.translate(z.x,z.s)
    c.transform(1,0,z.skew,1,0,0)
    const colors = z.pond ? ['#37733e','#adaf61','#fbda92','#b7e0ab','#62cbbf','#2dabc1'] :
      ['#65963a','#597a37','#b9a16a','#e7bd7c','#ffe2a3','#f9d795']
    colors.forEach((v,i)=>oval(c,0,(i-2)*.052,z.w+.55-i*.24,z.h+.55-i*.24,v))
    c.clip()
    const gradient = c.createLinearGradient(0,-z.h,0,z.h)
    gradient.addColorStop(0, z.pond ? '#0089a2dd' : '#ffe5aa55')
    gradient.addColorStop(1, z.pond ? '#38609422' : '#925f2b33')
    c.fillStyle=gradient
    c.fillRect(-z.w,-z.h,z.w*2,z.h*2)
    if(z.pond) for(let i=0;i<100;i++) oval(c,(rng()-.5)*2*z.w,(rng()-.5)*2*z.h,rng()*.86,rng()*.069,'#e0ffff73')
    c.restore()
  }
  const batches = new Map()
  const shapes = {
    trunk:new T.CylinderGeometry(.7,1,1,5),
    pine:new T.ConeGeometry(1,1,8),
    bush:new T.DodecahedronGeometry(1,0),
    cube:new T.BoxGeometry(1,1,1),
    grass:new T.ConeGeometry(1,1,3)
  }
  const dummy = new T.Object3D()
  function add(key,x,y,s,w,h,d,col,rx=0,ry=0,rz=0) {
    if(!batches.has(key)) batches.set(key,[])
    dummy.position.set(x,y,-s)
    dummy.rotation.set(rx,ry,rz)
    dummy.scale.set(w,h,d)
    dummy.updateMatrix()
    batches.get(key).push([dummy.matrix.clone(),col])
  }
  function height(x,s) {
    const edge = Math.max(0,Math.abs(x-center(s))-24, -s-10, s-length-17)
    return edge < .001 ? 0 : Math.min(1,edge/14)*(4.4+2.4*Math.sin(x*.2+s*.1)+1.5*Math.cos(s*.3-x*.08)) + edge*.08
  }
  const treeColors = [
    ['#104b40','#155c42','#20704b','#398a52'],
    ['#185448','#276849','#428357','#61a05e'],
    ['#223c45','#305853','#3e7257','#5a8b5b']
  ][hole]
  function shadow(x,s,r) {
    for(let i=0;i<3;i++) oval(c,x,s,r*(1-i*.25),r*(.7-i*.16),'#113b303b')
  }
  function plant(x,s,h) {
    const y=height(x,s)-.4, r=h*(.14+rng()*.07)
    shadow(x,s,r*1.6)
    c.save()
    c.translate(x,s)
    c.rotate(.4)
    oval(c,h*.37,0,h*.48,r,'#1b463a61')
    c.restore()
    add('trunk',x,y+h*.23,s,r*.13,h*.6,r*.13,'#745237')
    if (rng()<.12+hole*.09) {
      const tint = rng()<.5 ? ['#94ae3a','#c4b339','#d8682e'][hole] : ['#609537','#e5903a','#d8a92b'][hole]
      for(let i=0;i<4;i++) add('bush',x+(rng()-.5)*r,y+h*(.58+i*.07),s+(rng()-.5)*r,r*(1.3-i*.11),h*.19,r*(1.4-i*.14),tint,0,rng()*TAU)
    } else {
      for(let i=0;i<4;i++) {
        const q = r*(1-i*.16)
        add('pine',x,y+h*(.4+i*.15),s,q,h*(.48-i*.025),q,treeColors[i],0,rng()*TAU,(rng()-.5)*.09)
      }
    }
  }
  for(let i=0;i<400;i++) {
    const s=rng()*depth-PAD, side=rng()<.5?-1:1
    const x=clamp(center(s)+side*(24+rng()*40),-WIDTH/2+1,WIDTH/2-1)
    plant(x,s,4.6+rng()*13)
  }
  for(let i=0;i<72;i++) {
    const s=rng()<.5 ? -12-rng()*21 : length+18+rng()*18
    plant(center(s)+(rng()-.5)*69,s,6+rng()*10)
  }
  for(let i=0;i<280;i++) {
    const s=rng()*(length+35)-14, x=center(s)+(rng()<.5?-1:1)*(22.9+rng()*10)
    const y = height(x,s), size=.35+rng()*1.8
    shadow(x,s,size*1.45)
    add('bush',x,y,s,size,size*(.5+rng()*.46),size*1.12, ['#75877d','#526d6b','#41733e','#609139','#679739'][Math.floor(rng()*5)],.32,rng()*TAU)
  }
  for(let i=0;i<500;i++) {
    const s=rng()*(length+12)-6, x=center(s)+(rng()<.5?-1:1)*(width(s)+2.2+rng()*10)
    if (f.surface(x,s)!=='rough') continue
    const color = ['#819f35','#f9d95d','#a2bd4b','#86bf43','#558c40'][Math.floor(rng()*5)]
    for (let j=0;j<3;j++) add('grass',x+j*.17,.08,s+rng()*.19,.08,.19+rng()*.42,.1,color,0,0,(j-1)*.44)
  }
  for (const x of [-3.5,3.5]) {
    add('cube',x,.14,.0,.22,.28,.58,'#273737')
    add('cube',x,.275,.0,.23,.055,.59,'#fff9dc')
    shadow(x,.0,.44)
  }
  for(const [key,items] of batches) {
    const batch = new T.InstancedMesh(shapes[key],new T.MeshLambertMaterial({flatShading:true}),items.length)
    items.forEach(([m,col],i)=> {batch.setMatrixAt(i,m); batch.setColorAt(i,new T.Color(col))})
    parent.add(batch)
  }
  const turf=paper(128,128)
  const noise=turf.createImageData(128,128)
  for (let i=0;i<noise.data.length;i+=4) {
    const shade = 174+rng()*80
    noise.data[i]=noise.data[i+1]=noise.data[i+2]=shade
    noise.data[i+3]=255
  }
  turf.putImageData(noise,0,0)
  const detail=new T.CanvasTexture(turf.canvas)
  detail.wrapS=detail.wrapT=T.RepeatWrapping
  detail.repeat.set(WIDTH/4.8,depth/4.8)
  detail.anisotropy=4
  const geo = new T.PlaneGeometry(WIDTH,depth,96,160).rotateX(-Math.PI/2)
  const pos = geo.attributes.position
  for(let i=0;i<pos.count;i++) pos.setY(i,height(pos.getX(i),length/2-pos.getZ(i)))
  geo.computeVertexNormals()
  mesh(parent,geo,new T.MeshBasicMaterial({map:texture(c),lightMap:detail,lightMapIntensity:3.74}),0,0,-length/2)
  return skyline(parent,rng,hole)
}

function contact(parent,x,z,w,d) {
  const c = paper(64,64)
  const g = c.createRadialGradient(32,32,1,32,32,32)
  g.addColorStop(0,'#071b24c4')
  g.addColorStop(.55,'#0a231b7a')
  g.addColorStop(1,'#0a261e00')
  c.fillStyle = g
  c.fillRect(0,0,64,64)
  const b = mesh(parent,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:texture(c),transparent:true,depthWrite:false}),x,.013,z)
  b.rotation.x=-Math.PI/2
  return b
}
function flagstick(parent,field,hole) {
  const g=group(parent,field.cup.x,.004,-field.cup.s)
  mesh(g,new T.CylinderGeometry(.62,.62,.025,48),new T.MeshBasicMaterial({color:0x102f2c}))
  mesh(g,new T.RingGeometry(.62,.71,48),new T.MeshBasicMaterial({color:0xf5fff1}),0,.016).rotation.x=-Math.PI/2
  const halo=mesh(g,new T.RingGeometry(1.46,1.5,48),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75}),0,.025)
  halo.rotation.x=-Math.PI/2
  for(let j=0;j<6;j++) mesh(g,new T.CylinderGeometry(.044,.044,.66,8),new T.MeshLambertMaterial({color:j%2?0xf44339:0xfff1dc}),0,.33+j*.66)
  const c=paper(256,144)
  c.fillStyle='#f94c33'
  c.fillRect(0,0,256,144)
  c.fillStyle='white'
  c.font='italic 900 122px sans-serif'
  c.fillText('0'+(hole+1),42,116)
  const banner=mesh(g,new T.PlaneGeometry(1.63,.92,12,1),new T.MeshBasicMaterial({map:texture(c),side:T.DoubleSide}),.815,3.45)
  return time => {
    const pos=banner.geometry.attributes.position
    for(let i=0;i<pos.count;i++) {
      const u = (i%13)/12
      pos.setZ(i,u*.18*Math.sin(u*8-time*6))
      pos.setY(i,(i<13 ? .46 : -.46)+u*.07*Math.cos(u*10-time*6))
    }
    pos.needsUpdate=true
    halo.scale.setScalar(.94+.08*Math.sin(4*time))
  }
}

// Collapse the rigid, coloured details of each moving part into one mesh.
function bake(parent) {
  const coords=[],normals=[],rgb=[]
  for(const part of parent.children) {
    part.updateMatrix()
    const geo=part.geometry.index?part.geometry.toNonIndexed():part.geometry
    geo.applyMatrix4(part.matrix)
    coords.push(...geo.attributes.position.array)
    normals.push(...geo.attributes.normal.array)
    const {r,g,b}=part.material.color
    for(let j=0;j<geo.attributes.position.count;j++) rgb.push(r,g,b)
    geo.dispose()
    if (part.geometry!==geo) part.geometry.dispose()
    part.material.dispose()
  }
  parent.clear()
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  mesh(parent,geo,new T.MeshLambertMaterial({vertexColors:true}))
}

function skater(parent,rival) {
  const base = group(parent), body=group(base)
  const color = rival ? CORAL : LIME
  const main = rival ? '#e3352c' : '#084942'
  const navy = '#192039', white='#fffbe8', rubber='#0d1723'
  const mat = col => new T.MeshLambertMaterial({color:col})
  function ball(p,col,x,y,z,w,h,d) {
    const b=mesh(p,new T.SphereGeometry(1,12,8),mat(col),x,y,z)
    b.scale.set(w,h,d)
    return b
  }
  function box(p,col,x,y,z,w,h,d) {
    return mesh(p,new T.BoxGeometry(w,h,d),mat(col),x,y,z)
  }
  function band(p,col,w1,w2,h,x,y,z,depth=.74) {
    const b=mesh(p,new T.CylinderGeometry(w1,w2,h,14),mat(col),x,y,z)
    b.scale.z=depth
    return b
  }
  function bone(p,col,r1,r2) {
    const b=mesh(p,new T.CylinderGeometry(r2,r1,1,10),mat(col))
    const axis = new T.Vector3(0,1,0)
    return (a,d)=>{
      b.position.copy(a).lerp(d,.5)
      b.scale.y=a.distanceTo(d)
      b.quaternion.setFromUnitVectors(axis,d.clone().sub(a).normalize())
    }
  }
  const jersey = group(body,0,.96,.05)
  const suit=group(jersey)
  // Oversized padded shoulders, piped jersey, helmet and chin guard.
  ball(suit,navy,0,-.042,.021,.35,.218,.258)
  band(suit,main,.49,.38,.61,0,.39,0,.63)
  band(suit,white,.4,.39,.06,0,.14,0)
  band(suit,color,.39,.38,.08,0,.07,0)
  band(suit,navy,.39,.38,.04,0,.01,0)
  ball(suit,main,0,.68,0,.54,.15,.31)
  for(const side of [-1,1]) {
    ball(suit,main,.4*side,.66,0,.23,.19,.245)
    ball(suit,color,.405*side,.755,0,.193,.108,.22)
  }
  band(suit,navy,.23,.27,.16,0,.8,0)
  ball(suit,rival?'#ae693e':'#d59361',0,.99,-.045,.216,.21,.211)
  const helm = rival ? '#faf9ea' : '#15243a'
  ball(suit,helm,0,1.108,-.035,.272,.266,.286)
  band(suit,rubber,.267,.268,.063,0,1.03,-.035,1.08)
  band(suit,helm,.267,.234,.092,0,.976,.013,.938)
  box(suit,navy,0,1.046,-.271,.404,.114,.1)
  box(suit,'#a8eafc',0,1.09,-.325,.34,.022,.02)
  for(const side of [-1,1]) {
    ball(suit,helm,side*.235,1.009,-.032,.058,.11,.117)
    box(suit,rubber,side*.176,1.201,.138,.048,.026,.038)
    box(suit,rubber,side*.074,1.224,.194,.057,.026,.016)
  }
  box(suit,color,0,.994,.244,.15,.041,.025)
  bake(suit)
  const decal=paper(256,256)
  decal.fillStyle=white
  decal.textAlign='center'
  decal.font='900 42px sans-serif'
  decal.fillText(rival?'RIVAL':'OCHO',128,51)
  decal.font='italic 900 169px sans-serif'
  decal.fillText(rival?'17':'08',125,204)
  mesh(jersey,new T.PlaneGeometry(.5,.45),new T.MeshLambertMaterial({map:texture(decal),transparent:true}),0,.455,.309)
  const club=group(body)
  const grip=new T.Vector3(-.025,1.42,-.53), mid=new T.Vector3(.464,.876,-.469), blade=new T.Vector3(1.048,.137,-.397)
  bone(club,rubber,.043,.048)(grip.clone().add(new T.Vector3(-.08,.093,-.01)),blade)
  bone(club,color,.046,.046)(mid,mid.clone().lerp(blade,.28))
  bone(club,white,.048,.048)(blade,blade.clone().lerp(mid,.23))
  box(club,rubber,1.283,.116,-.397,.546,.163,.085)
  box(club,white,1.39,.117,-.397,.308,.17,.092).rotation.z=.085
  for(const p of [grip,mid]) {
    ball(club,navy,p.x,p.y,p.z,.156,.155,.148)
    for(let i=0;i<3;i++) box(club,main,p.x+(i-1)*.079,p.y+.066,p.z+.08,.067,.136,.112)
    box(club,white,p.x,p.y+.109,p.z+.022,.236,.05,.12)
  }
  bake(club)
  const limbs = [-1,1].map(side=>{
    const thigh=bone(body,navy,.194,.173)
    const kneePad=ball(body,navy,0,0,0,.185,.163,.169)
    const shin=group(body)
    band(shin,white,.157,.094,.43,0,-.215,0,1)
    band(shin,color,.151,.151,.077,0,-.104,0,1)
    band(shin,main,.142,.137,.05,0,-.176,0,1)
    ball(shin,navy,0,-.439,-.038,.128,.128,.207)
    box(shin,rubber,0,-.526,-.047,.208,.057,.4)
    for(let i=0;i<3;i++) mesh(shin,new T.CylinderGeometry(.049,.049,.068,10),mat('#70899a'),0,-.592,-.184+i*.145).rotation.z=Math.PI/2
    bake(shin)
    const shoeShadow=contact(base,0,0,.71,.84)
    const upper=bone(body,main,.195,.147)
    const elbowPad=ball(body,main,0,0,0,.15,.149,.156)
    const sleeve=bone(body,white,.143,.115)
    const cuff=bone(body,color,.149,.136)
    const V = T.Vector3
    return (run,phase,swing) => {
      const stride=run*Math.sin(phase)*side
      const knee=new V(side*(.338+.08*run),.638+Math.max(0,stride)*.115,-.154-.214*stride)
      thigh(new V(.189*side,1,.074),knee)
      kneePad.position.copy(knee)
      shin.position.copy(knee)
      shoeShadow.position.x=knee.x+side*.045
      shoeShadow.position.z=knee.z+.096
      shin.rotation.set(-.22+Math.min(0,stride)*.55,-side*(.12+.22*run),side*(.065+.21*run))
      const shoulder=new V(side*.423,.633,.0).applyEuler(jersey.rotation).add(jersey.position)
      const hand=(side<0?grip:mid).clone().applyEuler(club.rotation)
      const elbow=new V(side*(.576-.06*swing),side<0?1.201:1.184,-.3*side*.2-.217-.23*swing)
      upper(shoulder,elbow)
      elbowPad.position.copy(elbow)
      sleeve(elbow,hand)
      cuff(elbow.clone().lerp(hand,.34),elbow.clone().lerp(hand,.59))
    }
  })
  contact(base,0,-.06,2.1,1.3)
  contact(base,.71,.22,2.54,.89).rotation.z=-.42
  const puck=group(parent)
  band(puck,rubber,.252,.252,.137,0,.081,0,1)
  band(puck,color,.23,.23,.016,0,.155,0,1)
  band(puck,rubber,.171,.171,.018,0,.166,0,1)
  bake(puck)
  contact(puck,.045,0,.816,.67)
  const ring=mesh(puck,new T.RingGeometry(.387,.433,36),new T.MeshBasicMaterial({color}),0,.032)
  ring.rotation.x=-Math.PI/2
  return (r,t) => {
    const run=clamp(r.lag*.66,0,1), a=r.aim
    const pos=at(at(r,a,-r.lag-.702),a-Math.PI*.5,1.312)
    base.position.set(pos.x,0,-pos.s)
    base.rotation.y=-a
    puck.position.set(r.x,0,-r.s)
    ring.visible=run<.15
    const swing=r.follow > 0 ? Math.sin(r.follow*Math.PI/.48) : -.96*r.wind
    const phase=t*15
    jersey.rotation.x=-.265-run*.15+.018*Math.sin(4*t)
    jersey.rotation.y=(swing-.08)*.42+.08*run*Math.sin(phase)
    body.position.y=.015*Math.sin(phase*.28)+run*.047*Math.abs(Math.sin(phase))
    club.rotation.y=swing*1.03+run*.47
    club.rotation.z=Math.abs(swing)*.38+run*.28
    for(const limb of limbs) limb(run,phase,swing)
  }
}

function miniMap(field) {
  const c=paper(206,408)
  const sx=186/110, sy=382/(field.length+22)
  c.setTransform(sx,0,0,-sy,103,395-9*sy)
  function lane(col,w) {
    c.fillStyle=col
    c.beginPath()
    for(const side of [-1,1]) for(let i=0;i<=field.length+12;i++) {
      const s=(side===1?field.length+12-i:i)-6
      c.lineTo(field.center(s)+side*(w||field.width(s)),s)
    }
    c.closePath()
    c.fill()
  }
  lane('#405943',22)
  lane('#719753',0)
  oval(c,field.cup.x,field.cup.s,field.green.w,field.green.h,'#95c762')
  for(const z of field.hazards) {
    c.save()
    c.translate(z.x,z.s)
    c.transform(1,0,z.skew,1,0,0)
    oval(c,0,0,z.w,z.h,z.pond?'#56bfe7':'#f8d892')
    c.restore()
  }
  return {image:c.canvas, sx,sy}
}
function drawOverlay(api, camera, f, map, us, cpu, preview, power) {
  const {ctx:c,w,h}=api
  const compact=h<520 || w<690
  const p3=new T.Vector3()
  function project(p, y=.05) {
    p3.set(p.x,y,-p.s).project(camera)
    return {x:(p3.x+1)*w/2, y:(1-p3.y)*h/2, z:p3.z}
  }
  function panel(x,y,width,height,fill) {
    c.fillStyle=fill
    c.beginPath()
    c.roundRect(x,y,width,height,9)
    c.fill()
  }
  function label(txt,x,y,col,size=17) {
    c.fillStyle=col
    c.font='italic 800 '+size+'px "Barlow Condensed", sans-serif'
    c.fillText(txt,x,y)
  }
  c.save()
  c.textAlign='center'
  for (const r of [us,cpu]) {
    if (!r.flight) continue
    const i=r.index
    // Short ribbons expose the in-motion puck through the moving camera.
    c.save()
    c.lineCap='round'
    c.strokeStyle=r===us?LIME:CORAL
    for(let j=0;j<14 && j<=i-1;j++) {
      const p=project(r.flight.path[i-j],.082)
      const q=project(r.flight.path[i-j-1],.082)
      if(p.z>1 || q.z>1) break
      c.globalAlpha=.72-j*.05
      c.lineWidth=(1-j/14)*h*.009
      c.beginPath()
      c.moveTo(p.x,p.y)
      c.lineTo(q.x,q.y)
      c.stroke()
    }
    c.restore()
  }
  const bad=preview && (preview.rim || ['water','out'].includes(preview.ground))
  const bright=bad?CORAL:LIME
  if (preview) {
    const path=preview.path
    c.save()
    c.shadowColor='#152d2dd6'
    c.shadowBlur=1.8
    c.shadowOffsetY=1
    for(let i=3;i<path.length;i+=4) {
      const q=project(path[i])
      const r=clamp(h*0.041/(7+i*.2),1,4.2)
      if (q.z<1) oval(c,q.x,q.y,r,r,power ? bright : 'white')
    }
    const end=project(preview.end)
    if(end.z<1) {
      const r=clamp(h*.39/(7+dist(preview.end,us)),4,25)
      c.strokeStyle=bright
      c.lineWidth=3
      c.beginPath()
      c.ellipse(end.x,end.y,r,r*.42,0,0,TAU)
      c.stroke()
    }
    c.restore()
  }
  function tag(p,text,color,dy,limit) {
    const point=project(p,dy)
    const i=compact?28:36
    const hidden=point.z>1 || point.x<i || point.x>w-i
    if(hidden && !limit) return
    const x=hidden?(wrap(heading(us,p)-us.aim)>0?w-i-5:i+5):point.x
    const y=clamp(point.y,compact?64:92,h*.58)
    panel(x-i,y-12,i*2,23,'#0b1427eb')
    label(text,x,y+5,color,compact?13:16)
    c.fillStyle=color
    c.beginPath()
    c.moveTo(x-4,y+14)
    c.lineTo(x+4,y+14)
    c.lineTo(x,y+19)
    c.fill()
  }
  tag(f.cup,Math.ceil(dist(us,f.cup))+' M','#ffffff',dist(us,f.cup)<8?2.34:4.1,true)
  if(dist(us,cpu)<29 && dist(us,cpu)>1.9 && dist(cpu,f.cup)>5) tag(at(at(cpu,cpu.aim,-cpu.lag-.7),cpu.aim-Math.PI/2,1.32),'CPU',CORAL,2.58,false)
  const scale=Math.min(.48,h/1500,w/1300)
  const x0=compact?10:21, y0=h-x0-408*scale
  panel(x0,y0,206*scale,408*scale,'#0a1721da')
  c.save()
  c.translate(x0,y0)
  c.scale(scale,scale)
  c.drawImage(map.image,0,0)
  const mx=p=>103+p.x*map.sx,my=p=>395-(p.s+9)*map.sy
  if(preview) {
    c.beginPath()
    c.moveTo(mx(us),my(us)); c.lineTo(mx(preview.end),my(preview.end))
    c.strokeStyle=bright
    c.lineWidth=3.5
    c.stroke()
    oval(c,mx(preview.end),my(preview.end),5,5,bright)
  }
  for(const [p,col] of [[f.cup,'#fff'],[cpu,CORAL],[us,LIME]]) {
    const r=clamp(4.1/scale,9,17)
    oval(c,mx(p),my(p),r+3,r+3,INK)
    oval(c,mx(p),my(p),r,r,col)
    if(p===f.cup) oval(c,mx(p),my(p),r*.57,r*.57,INK)
  }
  c.restore()
  c.textAlign='left'
  const width=compact?144:204, gx=w-x0-width, gy=h-x0-(compact?54:70)
  panel(gx,gy,width,compact?54:70,'#0a1721e6')
  const gap=dist(us,f.cup)
  const ground=f.surface(us.x,us.s)
  const state=us.flight ? 'IN PLAY' : us.drop ? 'DROP' : power ? bad ? (preview.rim?'TOO HOT':preview.ground.toUpperCase()) : (preview?.ground==='cup'?'ON LINE':'POWER') : us.shots?ground.toUpperCase():'TEE'
  const strength=power ? Math.round(power*100)+'%' : 'SHOT '+(us.shots+(us.flight || us.drop ? 0 : 1))
  const lineY=gy+(compact?21:28)
  label(state,gx+13,lineY,power?bright:'#fff',compact?13:19)
  c.textAlign='right'
  label(strength,gx+width-13,lineY,LIME,compact?13:19)
  const barY=lineY+(compact?10:14)
  panel(gx+13,barY,width-26,compact?8:11,'#ffffff31')
  if(power) panel(gx+13,barY,(width-26)*power,compact?8:11,bright)
  if(preview && gap<MAX) {
    const approximate = clamp(gap/Math.max(6,Math.min(MAX,gap*1.46+1)),.08,1)
    c.fillStyle=power?'#ffffff':'#ffffffa8'
    c.fillRect(gx+13+(width-26)*approximate-1,barY-2,2,compact?12:15)
  }
  c.restore()
}

export function create(api) {
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(45,api.w/api.h,.055,334)
  const skyLight=new T.HemisphereLight(0xfffdf5,0x96ac9e,1.86)
  const sun=new T.DirectionalLight(0xfff4d7,2.14)
  sun.position.set(-7,11,5)
  scene.add(skyLight,sun)
  scene.fog=new T.FogExp2(0xc7e6ef,.0091)
  const player=skater(scene,false), rival=skater(scene,true)
  const score=[0,0]
  let field, map, scenery, sky, animateFlag, rng
  let us,cpu,hole=0,time=0,ready=false,winner=-1,ending=0,finished=false
  let charge=null, dragX=null, camAngle, focus, loft=0, shots=0
  function reset() {
    charge=null
    dragX=null
    ready=false
    winner=-1
    ending=0
    if(scenery) disposeGroup(scenery)
    scenery=group(scene)
    const seed=(api.seed + Math.imul(hole,0x9e3779b9))>>>0
    field=course(seed,hole)
    map=miniMap(field)
    rng=random(seed ^ 0x539abd9)
    sky=landscape(scenery,field,hole)
    animateFlag=flagstick(scenery,field,hole)
    sun.color.set([0xfff4d7,0xfff2d2,0xffdcad][hole])
    scene.fog.color.set([0xc7e6ef,0xd7e5f4,0xffd8be][hole])
    function racer(x) {
      return {x,s:0,aim:0,wind:0,lag:0,follow:0,shots:0,flight:null,drop:0,wait:0}
    }
    us=racer(-1.65)
    cpu=racer(1.65)
    us.aim=chooseLine(field,us)
    cpu.aim=chooseLine(field,cpu)
    camAngle=us.aim
    focus={x:us.x,s:us.s}
    loft=0
    setRival()
  }
  function setRival() {
    cpu.plan=planRival(field,cpu,rng,hole)
    cpu.wait=2.55+rng()*1.15-hole*.37
    cpu.wind=0
  }
  function fire(r,power) {
    r.flight=trace(field,{x:r.x,s:r.s},r.aim,power)
    r.elapsed=0
    r.index=0
    r.follow=.48
    r.wind=0
    r.shots++
    if(r===us) {
      shots++
      api.sound('hit',1,.88+power/MAX*.24)
      api.sound('swoosh',.5)
    } else if(dist(us,cpu)<25) api.sound('hit',.48,.78)
  }
  function advance(r,dt) {
    r.follow=Math.max(0,r.follow-dt)
    if(r.drop>0) {
      r.drop=Math.max(0,r.drop-dt)
      if(!r.drop) {
        r.x=r.safe.x
        r.s=r.safe.s
        r.lag=0
        if(r===us) r.aim=chooseLine(field,r)
        else setRival()
      }
      return
    }
    if(!r.flight) {
      if(r===cpu && ready) {
        cpu.wait-=dt
        cpu.aim+=wrap(cpu.plan.a-cpu.aim)*(1-Math.exp(-6*dt))
        cpu.wind=clamp(1-cpu.wait/.96,0,1)
        if(cpu.wait<=0) { cpu.aim=cpu.plan.a; fire(cpu,cpu.plan.power) }
      }
      return
    }
    if(r.flight.rim && r.elapsed<r.flight.rim && r.elapsed+dt>=r.flight.rim && r===us) {
      api.sound('bounce',1,1.25)
      api.toast('Off the pin! Try less power',1.35)
    }
    r.elapsed+=dt
    const {path,end,ground}=r.flight
    while(r.index<path.length-2 && path[r.index+1].t<r.elapsed) r.index++
    const a=path[r.index], b=path[r.index+1]
    const u=clamp((r.elapsed-a.t)/(b.t-a.t),0,1)
    r.x=mix(a.x,b.x,u)
    r.s=mix(a.s,b.s,u)
    r.lag=Math.min(3.57,r.elapsed*7.5,Math.max(0,end.t-r.elapsed)*6)
    if(r.elapsed<end.t) return
    r.flight=null
    if(ground==='cup') {
      winner=r===us?0:1
      score[winner]++
      ending=2.3
      us.wind=0
      charge=null
      api.sound(winner?'miss':'goal')
      api.toast(winner?'CPU takes hole '+(hole+1):'You take hole '+(hole+1)+'!',2.1)
    } else if(ground==='water'||ground==='out') {
      r.safe=path[0]
      r.drop=.89
      if(r===us) {
        api.sound('miss')
        api.toast(ground==='water'?'Water • re-hit':'Out • re-hit',1.28)
      }
    } else if(r===us) {
      r.aim=chooseLine(field,r)
      if(ground==='sand') api.toast('Bunker • extra drag',1)
    } else setRival()
  }
  const maxPower=()=>Math.min(MAX,Math.max(6,dist(us,field.cup)*1.46+1))
  function canShoot() { return !finished && winner<0 && !us.flight && !us.drop }
  function begin(x) {
    if(!canShoot() || charge!==null) return
    ready=true
    charge=0
    dragX=x
  }
  function release() {
    if(charge===null || !canShoot()) return
    const energy=Math.max(.095,us.wind)*maxPower()
    fire(us,energy)
    charge=null
    dragX=null
  }
  function update(dt) {
    time+=dt
    if (finished) return
    if(winner>=0) {
      ending-=dt
      if(ending<=0) {
        if(hole===2) {
          finished=true
          const won=score[0]>score[1]
          api.finish(won?'Course won!':'CPU wins',score[0]+' – '+score[1]+'  •  '+shots+' shots',score[0],won)
          return
        }
        hole++
        reset()
      }
    } else {
      if(canShoot()) {
        const down=(a,b)=>api.keys.has(a)||api.keys.has(b)
        const steer=Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft'))
        us.aim+=steer*dt*(charge!==null?.61:1.12)
        if(charge!==null) {
          charge+=dt
          const cycle=charge%2.72
          us.wind=clamp(.095+Math.min(cycle,2.72-cycle)*.84,.095,1)
          if((dragX===null&&!api.keys.has('Space')) || (dragX!==null&&!api.p.down)) {
            // Losing focus or pausing clears input without a release event.
            charge=null
            dragX=null
            us.wind=0
          }
        }
      }
      advance(us,dt)
      if(winner<0) advance(cpu,dt)
    }
    player(us,time)
    rival(cpu,time)
    animateFlag(time)
    camAngle+=wrap(us.aim-camAngle)*(1-Math.exp(-8.6*dt))
    const k=1-Math.exp(-15*dt)
    focus.x=mix(focus.x,us.x,k)
    focus.s=mix(focus.s,us.s,k)
    loft=mix(loft,us.flight ? 1 : winner<0 ? 0 : .47,1-Math.exp(-3.8*dt))
    const mobile=clamp((1.33-api.w/api.h)*1.3,0,1)
    const portrait=clamp((.94-api.w/api.h)*2.65,0,1)
    const fov=45+20*portrait
    if(camera.fov!==fov) {
      camera.fov=fov
      camera.updateProjectionMatrix()
    }
    const behind=7.25+loft*6.35+mobile*2.8+1.15*portrait
    const eye=at(focus,camAngle,-behind)
    // Rise when backing into a stand of trees at the edge of the rough.
    const edge=Math.max(Math.abs(eye.x-field.center(eye.s))-18,-eye.s-9,eye.s-field.length-11)
    const lift=clamp(edge/5,0,1)
    eye.x=mix(eye.x,focus.x,lift*.89)
    eye.s=mix(eye.s,focus.s,lift*.89)
    const elevation=2.95+loft*6.3+mobile*1.24+lift*(6-4*loft)+portrait*.45
    camera.position.set(eye.x,elevation,-eye.s)
    const target=at(focus,camAngle,4.4*(1-loft)*(1-.65*lift))
    const view=at(target,camAngle+Math.PI/2,.47*portrait)
    camera.lookAt(view.x,.57,-view.s)
    camera.updateMatrixWorld()
    sky.position.copy(camera.position)
    sky.position.y+=25
    api.hud('YOU  '+score[0],'HOLE '+(hole+1)+'/3','CPU  '+score[1])
    let preview=null
    if(canShoot()) preview=trace(field,{x:us.x,s:us.s},us.aim,maxPower()*(us.wind||1))
    const compact=api.w<710 || api.h<520
    const hint=compact||winner>=0?'':charge!==null?(preview?.ground==='cup'?'Release now!':'Release to shoot'):us.flight||us.drop?'':preview?.rim?'Aim for the white power mark':api.p.touch?'Hold & drag to aim  •  Release to shoot':'A/D to aim  •  Hold SPACE for power'
    api.hint(hint)
    drawOverlay(api,camera,field,map,us,cpu,preview,us.wind)
  }
  reset()
  return {
    scene, camera, update,
    pointerDown(p){ begin(p.x) },
    pointerMove(p){
      if(dragX!==null && charge!==null) {
        us.aim+=(p.x-dragX)*2.35/Math.max(410,api.w)
        dragX=p.x
      }
    },
    pointerUp(){ if(dragX!==null) release() },
    keyDown(code){ if(code==='Space') begin(null) },
    keyUp(code){ if(code==='Space' && dragX===null) release() },
    dispose(){}
  }
}
