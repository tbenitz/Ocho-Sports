import {audio,sound,unlock,toggleSound,isOn} from './sound.js'

const $=id=>document.getElementById(id)
const games=[
  {id:'kick',title:'Pocket Kick',tags:'Soccer × Billiards',color:'#c0ff3e',shade:'#061910',size:8.35,
   desc:'Take the pitch on a giant pool table. Beat your rival to the ball and sink it in any pocket.',
   rules:'Race the CPU to 9. Balls are worth 1 point, or 2 for the black 8 ball. Aim for the glowing pocket for an extra point. Last touch gets the credit, even on a combination.',
   controls:[['WASD / arrows','Move your lime player'],['Space','Kick at the highlighted pocket'],['Mouse + click','Aim and kick manually'],['Shift','Dash to intercept']],
   tip:'Hold Space to kick as you run. On touch, use the stick and Kick button.',unit:'pts'},
  {id:'moto',title:'Moto Mallet',tags:'Motocross × Polo',color:'#ff9144',shade:'#21120d',size:7.7,
   desc:'Launch off dirt ramps, set up your teammate and smash the ball through the red goal.',
   rules:'Play two-on-two motocross polo. Attack the red goal at the far end and defend the lime goal. First team to 3 wins.',
   controls:[['WASD / arrows','Steer toward the ball'],['Shift','Boost while moving'],['Space','Swing toward goal'],['E','Loft a pass to your teammate']],
   tip:'Hit the side ramps at speed to line up an aerial strike.',unit:'goals'},
  {id:'hoops',title:'Rebound Rush',tags:'Basketball × Trick shots',color:'#d797ff',shade:'#1c1026',size:6.8,
   desc:'Turn every wall into a backboard. Chain banks and swishes for a high score on the rooftop.',
   rules:'Score 40 points in 10 shots. A basket earns 2, each bank adds 3 and a clean swish adds 1. Consecutive makes earn up to 3 more.',
   controls:[['Drag / release','Adjust your shot and throw'],['WASD / arrows','Adjust aim and range'],['Space','Shoot'],['Q / E','Cycle bank routes']],
   tip:'Fine-tune the arc until it turns lime. Try a double bank for extra points.',unit:'pts'},
  {id:'golf',title:'Slapshot Golf',tags:'Hockey × Golf',color:'#6ee7ff',shade:'#051b26',size:7.1,
   desc:'Rip a slapshot down the fairway. Race your rival across three newly generated holes.',
   rules:'Both players shoot at the same time. Reach the cup first to win the hole. Win at least two of three holes to take the course. Sand slows your puck and water forces a drop.',
   controls:[['A / D or ← / →','Adjust your aim'],['Hold Space','Build power, release to shoot'],['Touch / mouse','Hold and drag sideways to aim, release to shoot']],
   tip:'Play now generates a new course. Choose Replay course to try the same holes again.',unit:'holes'},
  {id:'puck',title:'Puck Pocket',tags:'Air hockey × Billiards',color:'#ff6962',shade:'#210b13',size:8,
   desc:'Fire pucks across a neon table. Bank off the rails and chain collisions to beat the keeper.',
   rules:'Defend the two lime pockets on the left. Send pucks into the red pockets on the right. A combination earns 2 points. First to 7 wins.',
   controls:[['Mouse / touch','Move your striker on the left'],['WASD / arrows','Move with the keyboard'],['Click / Space','Power shot near a puck']],
   tip:'A power shot aims at a red pocket. Land one puck against another for a combo.',unit:'pts'}
]
const paths={
  trophy:'M6 3h12v5c0 10-12 10-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 4v5m-4 0h8',
  play:'M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z',
  book:'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21',
  left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',
  sound:'M3 9h4l5-5v16l-5-5H3zm13-1q4 4 0 8m3-11q7 7 0 14',
  mute:'M3 9h4l5-5v16l-5-5H3zm13 1 6 6m-6 0 6-6',
  full:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5',
  exit:'M8 4v5H3m18 0h-5V4m0 16v-5h5m-18 0h5v5',
  close:'m6 6 12 12M6 18 18 6',pause:'M6 4h4v16H6zm8 0h4v16h-4z',
  shuffle:'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q2 0 4-3m5-6q2-3 4-3h3m-3-3 3 3-3 3',
  repeat:'M4 10a8 8 0 1 1 2 8M4 4v6h6'
}
function icon(id){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="'+(['play','pause'].includes(id)?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(['play','pause'].includes(id)?0:1.85)+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[id]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(n=>n.outerHTML=icon(n.dataset.icon))
const modal=$('modal'),root=document.documentElement,surface=$('surface'),ctx=$('overlay').getContext('2d')
let index=0, state='home',renderer,game,api,token=0,stamp,toastTime=0,primaryId=null,THREE
let stats={}
try{stats=JSON.parse(localStorage.getItem('ocho-v1'))||{}}catch{}
const pad=n=>String(n+1).padStart(2,'0')
const el=(tag,cls,parent)=>{const node=document.createElement(tag);node.className=cls;parent.append(node);return node}
const cards=games.map((g,i)=>{
  const art=el('div','art',$('covers'))
  art.style.setProperty('--shade',g.shade)
  art.innerHTML='<img alt="" src="art/'+g.id+'.webp" draggable="false">'
  const card=el('button','card',$('lineup'))
  card.innerHTML=art.innerHTML+'<span class="index">'+pad(i)+'</span><span class="cardtitle">'+g.title+'</span>'
  const dot=el('button','',$('dots'))
  dot.ariaLabel='Show '+g.title
  dot.onclick=()=>choose(i)
  card.onclick=()=>{
    if(index===i){start();return}
    choose(i)
    if(innerWidth<=700)window.scrollTo({top:0,behavior:'smooth'})
  }
  return {card,art,dot}
})
function choose(n,quiet=false){
  index=(n+games.length)%games.length
  const g=games[index]
  document.title=g.title+' • Ocho Sports'
  for(let [i,c] of cards.entries()){
    Object.values(c).forEach(node=>node.classList.toggle('active',i===index))
    c.card.setAttribute('aria-pressed',i===index)
    c.card.ariaLabel=(i===index?'Play ':'Select ')+games[i].title
  }
  $('sport').textContent=g.tags
  $('desc').textContent=g.desc
  const words=g.title.split(' ')
  $('title').innerHTML=words[0]+' <em>'+words[1]+'</em>'
  root.style.setProperty('--accent',g.color)
  root.style.setProperty('--title',g.size+'vw')
  if(!quiet){sound('click',.5,1+iTone());$('intro').animate([{opacity:.3,transform:'translateX(-8px)'},{opacity:1,transform:'none'}],{duration:240})}
}
function iTone(){return index*.065}
choose(Math.max(0,games.findIndex(g=>g.id===location.hash.slice(1))),true)
$('next').onclick=()=>choose(index+1)
$('prev').onclick=()=>choose(index-1)
$('shuffle').onclick=()=>{choose(index+1+Math.floor(Math.random()*4));start()}
$('play').onclick=()=>start()
$('pause').onclick=()=>pause()
$('help').onclick=()=>instructions(false)
$('records').onclick=()=>{
  dialog('On this device','My records','<div class="table">'+games.map(g=>{
    const s=stats[g.id]
    return '<div class="row"><img alt="" src="art/'+g.id+'.webp"><b>'+g.title+'</b><span>'+(s?Number(s.best)+' '+g.unit+'<br><small>'+Number(s.won)+' W / '+Number(s.played)+' played</small>':'—')+'</span></div>'
  }).join('')+'</div><p class="small">Finish a match to record your best score and wins.</p>',[],close)
}
function buttons(){
  document.querySelectorAll('.sound').forEach(b=>{b.innerHTML=icon(isOn()?'sound':'mute');b.ariaLabel=b.title=isOn()?'Mute sound':'Enable sound';b.onclick=()=>{toggleSound();buttons()}})
  document.querySelectorAll('.fullscreen').forEach(b=>{b.hidden=!document.fullscreenEnabled;b.innerHTML=icon(document.fullscreenElement?'exit':'full');b.ariaLabel=b.title=document.fullscreenElement?'Exit full screen':'Full screen';b.onclick=async()=>{try{await(document.fullscreenElement?document.exitFullscreen():root.requestFullscreen())}catch{}}})
}
buttons()
document.addEventListener('fullscreenchange',buttons)
document.addEventListener('pointerdown',unlock)
document.addEventListener('keydown',unlock)
function close(){modal.close()}
let dismiss=close
function dialog(label,title,content,actions,escape){
  dismiss=escape
  modal.innerHTML=(escape?'<button class="square close" aria-label="Close">'+icon('close')+'</button>':'')+
    '<div class="label">'+label+'</div><h2 id="modalTitle">'+title+'</h2>'+content
  if(escape) modal.querySelector('.close').onclick=escape
  if(actions.length){
    const bar=el('div','modalbtns',modal)
    for(const [name,cls,cb,symbol] of actions){
      const btn=el('button',cls,bar);btn.innerHTML=(symbol?icon(symbol):'')+name;btn.onclick=cb
    }
  }
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
  modal.querySelector('.primary')?.focus({preventScroll:true})
}
modal.addEventListener('cancel',e=>{e.preventDefault();dismiss?.()})
modal.addEventListener('click',e=>{
  if(e.target!==modal)return
  const r=modal.getBoundingClientRect()
  if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)dismiss?.()
})
function instructions(paused){
  const g=games[index]
  let actions=paused?[['Resume','primary',resume,'play'],['Restart','back',()=>start(api.seed),'repeat']]:[['Play now','primary',()=>start(),'play']]
  if(paused&&g.id==='golf')actions.push(['New course','back',()=>start()])
  if(paused)actions.push(['Game lineup','text',home])
  dialog(paused?'Game paused':'How to play',g.title,'<p>'+g.rules+'</p><div class="instructions">'+g.controls.map(([a,b])=>'<div class="row"><b>'+a+'</b><span>'+b+'</span></div>').join('')+'</div><p class="small">'+g.tip+'</p>',actions,paused?resume:close)
}
const keys=new Set()
let lastHUD=[],touchMode=matchMedia('(pointer:coarse)').matches
function hud(...values){
  const nodes=$('scores').children
  values.forEach((v,i)=>{if(v!==lastHUD[i])nodes[i].textContent=v})
  lastHUD=values
}
function toast(t,d=1.15){$('toast').textContent=t;toastTime=d}
function hint(t){if($('hint').textContent!==t)$('hint').textContent=t}
function finish(title,subtitle,score,won){
  if(state!=='playing')return
  state='finished';game.pause?.();resetInput()
  const g=games[index],s=stats[g.id]??={played:0,won:0,best:0}
  s.played++;s.won+=+!!won
  const record=score>s.best
  s.best=Math.max(score,s.best)
  try{localStorage.setItem('ocho-v1',JSON.stringify(stats))}catch{}
  const actions=[[g.id==='golf'?'New course':'Play again','primary',()=>start(),'play'],['Game lineup','back',home]]
  if(g.id==='golf')actions.push(['Replay course','text',()=>start(api.seed),'repeat'])
  dialog(g.title+(record?'  •  New best':''),title,'<p>'+subtitle+'</p>',actions,home)
  sound(won?'goal':'miss',.85)
}
function resize(){
  if(!api)return
  const w=api.w=innerWidth,h=api.h=innerHeight
  const dpi=Math.min(1.8,devicePixelRatio,Math.sqrt(1700000/(w*h)))
  renderer.setPixelRatio(dpi);renderer.setSize(w,h,false)
  ctx.canvas.width=w*dpi;ctx.canvas.height=h*dpi;ctx.setTransform(dpi,0,0,dpi,0,0)
  if(game){
    if(game.camera.isPerspectiveCamera){game.camera.aspect=w/h;game.camera.updateProjectionMatrix()}
    render(0)
  }
}
addEventListener('resize',resize)
function render(dt){
  ctx.clearRect(0,0,api.w,api.h)
  ctx.save()
  try{game.update(dt)}finally{ctx.restore()}
  renderer.render(game.scene,game.camera)
  if(toastTime>0&&(toastTime-=dt)<=0)$('toast').textContent=''
}
function frame(now,id){
  if(state!=='playing'||token!==id)return
  const dt=Math.max(0,Math.min(.05,(now-stamp)/1000))
  stamp=now
  try{render(dt)}catch(error){failure(error);return}
  if(state==='playing')requestAnimationFrame(t=>frame(t,id))
}
function resetInput(){
  keys.clear();primaryId=null;stickId=null
  $('stick').firstChild.style.transform=''
  if(api)api.p.down=false
}
function destroy(){
  resetInput();token++;toast('');hint('');$('pad').hidden=true
  if(game){
    const resources=new Set()
    game.scene.traverse(node=>{
      if(node.isInstancedMesh)resources.add(node)
      if(node.geometry)resources.add(node.geometry)
      if(node.material)for(let mat of [node.material].flat()){
        resources.add(mat)
        for(let entry of Object.values(mat))if(entry?.isTexture)resources.add(entry)
      }
    })
    if(game.scene.background?.isTexture)resources.add(game.scene.background)
    game.dispose?.()
    for(let obj of resources)obj.dispose()
    renderer.renderLists.dispose()
    renderer.shadowMap.enabled=false
    renderer.toneMapping=THREE.NoToneMapping
    renderer.toneMappingExposure=1
    renderer.setClearColor(0x10141b)
  }
  game=null;api=null
}
function home(){
  state='home';close();destroy()
  $('arena').hidden=true;$('home').hidden=false
  document.body.style.overflow=''
  $('play').focus({preventScroll:true})
}
function failure(error){
  console.error(error)
  state='failed'
  dialog('Launch error',games[index].title,'<p>'+(renderer?'The game could not start. Refresh to reload its files.':'WebGL 2 is required. Check that graphics acceleration is enabled in your browser.')+'</p>',[['Game lineup','primary',home]],home)
}
async function start(seed=crypto.getRandomValues(new Uint32Array(1))[0]){
  unlock();sound('click',.9,1.3);close();destroy()
  const g=games[index],id=token
  state='loading'
  dialog('Loading',g.title,'',[],home)
  try{
    const modules=await Promise.all([import('./three.js'),import('./'+(['kick','puck'].includes(g.id)?'table':g.id)+'.js')])
    if(id!==token)return
    THREE=modules[0]
    renderer??=new THREE.WebGLRenderer({canvas:$('world'),antialias:true,powerPreference:'high-performance'})
    api={audio,renderer,ctx,keys,seed,sound,hud,toast,hint,finish,p:{x:innerWidth/2,y:innerHeight/2,down:false,touch:touchMode,active:false}}
    $('gamename').textContent=g.title
    $('arena').hidden=false;$('home').hidden=true;document.body.style.overflow='hidden'
    resize()
    game=modules[1].create(api,g.id)
    configurePad(g.id)
    resize()
    if(id===token)resume()
  }catch(error){failure(error)}
}
function pause(){
  if(state!=='playing')return
  state='paused';game.pause?.();token++;resetInput();instructions(true)
}
function resume(){
  close();game.resume?.();state='playing';stamp=performance.now()
  const id=++token
  requestAnimationFrame(t=>frame(t,id))
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('blur',()=>pause())
function key(code,down){
  if(down){if(!keys.has(code)){keys.add(code);game.keyDown?.(code)}}
  else if(keys.delete(code))game.keyUp?.(code)
}
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return
  if(state==='paused'&&e.code==='KeyP'&&!e.repeat){resume();return}
  if(modal.open)return
  if(state==='home'){
    if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();choose(index+(e.code==='ArrowLeft'?-1:1))}
    if(e.code==='Enter'&&document.activeElement===document.body)start()
    return
  }
  if(state!=='playing')return
  if(['Escape','KeyP'].includes(e.code)){
    e.preventDefault();if(!e.repeat)pause();return
  }
  if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
  if(!e.repeat)key(e.code,true)
})
addEventListener('keyup',e=>{if(state==='playing')key(e.code,false)})
function pointer(e,type){
  if(state!=='playing'||(primaryId!==null&&e.pointerId!==primaryId))return
  const p=api.p
  p.active=true;p.x=e.clientX;p.y=e.clientY;p.touch=e.pointerType==='touch'
  if(type==='Down'){
    if(e.button!==0)return
    primaryId=e.pointerId;p.down=true;surface.setPointerCapture(primaryId)
  }else if(type==='Up'){if(primaryId===null)return;primaryId=null;p.down=false}
  game['pointer'+type]?.(p)
}
for(let type of ['Down','Move','Up'])surface.addEventListener('pointer'+type.toLowerCase(),e=>pointer(e,type))
surface.onpointercancel=()=>pause()
surface.oncontextmenu=e=>e.preventDefault()
let stickId=null
function configurePad(id){
  if(!touchMode||!['moto','kick'].includes(id))return
  $('pad').hidden=false
  const panel=$('touchkeys')
  panel.replaceChildren()
  for(let [name,code] of (id==='moto'?[['Pass','KeyE'],['Boost','ShiftLeft'],['Strike','Space']]:[['Dash','ShiftLeft'],['Kick','Space']])){
    const b=el('button','',panel);b.textContent=name
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);key(code,true)}
    b.onlostpointercapture=()=>{if(state==='playing')key(code,false)}
  }
}
const stick=$('stick')
stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);stick.onpointermove(e)}
stick.onpointermove=e=>{
  if(e.pointerId!==stickId||state!=='playing')return
  const r=stick.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2,L=Math.max(32,Math.hypot(x,y))
  stick.firstChild.style.transform='translate('+x/L*32+'px,'+y/L*32+'px)'
  for(const [code,v] of [['KeyA',-x],['KeyD',x],['KeyW',-y],['KeyS',y]])key(code,v/L>.34)
}
stick.onlostpointercapture=()=>{
  stickId=null;stick.firstChild.style.transform=''
  if(state==='playing')for(const k of ['KeyA','KeyD','KeyW','KeyS'])key(k,false)
}
