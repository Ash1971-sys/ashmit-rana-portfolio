import { sections } from './art.js'
import { renderSection, updateProject, flipCard } from './pages.js'

const $ = selector => document.querySelector(selector)
const dialog=$('dialog'), wheel=$('.wheel'), nav=$('nav')
const indicator=wheel.querySelector('span')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let index=0, angle=-40, audio, sound=false, activeProject=0
const wrap=(n,length)=>(n%length+length)%length

const time=$('time')
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit'})
function tick(){
  if(!document.hidden&&!dialog.open)time.textContent=clock.format(new Date())
}
tick()
setInterval(tick,1000)
document.addEventListener('visibilitychange',tick)

function beep(hz=640){
  if(!sound || !audio) return
  const tone=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime
  tone.frequency.value=hz
  tone.type='triangle'
  tone.connect(gain).connect(audio.destination)
  gain.gain.setValueAtTime(.055,t)
  gain.gain.exponentialRampToValueAtTime(.0001,t+.085)
  tone.start(t)
  tone.stop(t+.09)
}
$('.sound').onclick=()=>{
  audio ??= new AudioContext()
  audio.resume()
  sound=!sound
  $('.sound').setAttribute('aria-pressed',sound)
  $('.status').textContent=sound?'on':'off'
  beep(880)
}

function select(n){
  const next=wrap(n,sections.length)
  indicator.style.transform='rotate('+angle+'deg)'
  if(index===next)return
  nav.children[index].setAttribute('aria-current','false')
  index=next
  nav.children[index].setAttribute('aria-current','true')
  nav.style.setProperty('--pos',index*100+'%')
  $('#counter').textContent='0'+(index+1)+' / 0'+sections.length
  $('.track i').style.transform='translateX('+index*100+'%)'
}
function press(key){
  const el=$('[data-key="'+key+'"]')
  el.classList.add('pressed')
  clearTimeout(el.releaseTimer)
  el.releaseTimer=setTimeout(()=>el.classList.remove('pressed'),120)
}
function browse(step,turn=true){
  if(turn) angle+=step*36
  select(index+step)
  press(step>0?'down':'up')
  beep(420+index*75)
  if(nav.contains(document.activeElement)) nav.children[index].focus({preventScroll:true})
}
function render(){
  renderSection(index,activeProject)
  dialog.scrollTop=0
}
const hashes=sections.map(name=>'#'+name.toLowerCase().replaceAll(' ','-'))
let closing=false
// One compositor animation. Keep text at its final layout size throughout.
let transition
function zoom(inward){
  transition?.cancel()
  const compact=innerWidth<=760
  const start=compact
    ? {transform:'translateY(14px) scale(.98)',opacity:.45}
    : {transform:'translate(18%, 0) scale(.68)',opacity:.25}
  const frames=[start,{transform:'none',opacity:1}]
  transition=dialog.animate(inward?frames:frames.reverse(),{
    duration:inward?(compact?170:245):145,
    easing:inward?'cubic-bezier(.18,.8,.25,1)':'ease-out'
  })
  return transition
}
function open(n,fromLocation=false){
  if(closing)return
  angle+=(n-index)*36
  select(n)
  press('select')
  beep(890)
  activeProject=0
  render()
  if(!fromLocation){
    if(dialog.open) history.replaceState(history.state,'',hashes[n])
    else history.pushState({portfolio:true},'',hashes[n])
  }
  if(dialog.open){
    $('.exit').focus({preventScroll:true})
    return
  }
  dialog.showModal()
  if(!reduced.matches&&!fromLocation)zoom(true)
}
async function closePanel(){
  if(!dialog.open||closing)return
  closing=true
  beep(300)
  if(!reduced.matches)await zoom(false).finished
  dialog.close()
  tick()
  closing=false
  press('back')
  if(hashes.includes(location.hash)) syncLocation()
}
function back(){
  if(closing)return
  if(dialog.open){
    if(history.state?.portfolio) history.back()
    else {
      history.replaceState(null,'',location.pathname+location.search)
      closePanel()
    }
  } else {
    press('back')
    if(index!==0){angle-=index*36;select(0)}
    beep(310)
  }
}
function syncLocation(){
  const n=hashes.indexOf(location.hash)
  if(n<0)closePanel()
  else open(n,true)
}
window.addEventListener('popstate',syncLocation)
syncLocation()
dialog.oncancel=e=>{e.preventDefault();back()}
$('.exit').onclick=back
$('.prev').onclick=()=>open(wrap(index-1,sections.length))
$('.next').onclick=()=>open(wrap(index+1,sections.length))
$('.card-button').onclick=()=>open(3)
$('.work').onclick=e=>{
  if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||e.button!==0)return
  e.preventDefault()
  open(1)
}
;[...nav.children].forEach((el,i)=>el.onclick=()=>open(i))
const commands={up:()=>browse(-1),down:()=>browse(1),select:()=>open(index),back}
for(const key in commands) $('[data-key="'+key+'"]').onclick=commands[key]

function changeProject(step){
  activeProject+=step
  updateProject(activeProject)
  beep()
  $('.projects '+(step<0?'.left':'.right')).focus({preventScroll:true})
}
dialog.addEventListener('click',e=>{
  const control=e.target.closest('[data-action]')
  if(!control)return
  const action=control.dataset.action
  if(action==='choose'){
    activeProject=Number(control.dataset.index)
    updateProject(activeProject)
    $('.picker [aria-pressed="true"]').focus({preventScroll:true})
    beep()
  }
  if(action==='flip'){flipCard();beep()}
  if(action==='left'||action==='right') changeProject(action==='left'?-1:1)
  if(action==='card')open(3)
})
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  if(dialog.open){
    if(index===1 && ['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault()
      changeProject(e.key==='ArrowRight'?1:-1)
    }
    return
  }
  if(e.key==='Enter' && e.target.closest('button,a'))return
  const cmd={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'up',ArrowRight:'down',Enter:'select',Escape:'back'}[e.key]
  if(cmd){
    e.preventDefault()
    commands[cmd]()
    if(cmd==='up'||cmd==='down') nav.children[index].focus({preventScroll:true})
  }
})

// Sample the wheel center once per gesture. Coalesce high-rate pointer events.
let drag=null, wheelFrame=0
function pointerAngle(e){
  const x=e.clientX-drag.cx, y=e.clientY-drag.cy
  // A tiny movement at the axle shouldn't spin the wheel or swallow a tap.
  return x*x+y*y<36 ? null : Math.atan2(y,x)*180/Math.PI
}
wheel.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  const b=wheel.getBoundingClientRect()
  drag={cx:b.left+b.width/2,cy:b.top+b.height/2,delta:0,moved:false}
  drag.last=pointerAngle(e)
  wheel.setPointerCapture(e.pointerId)
}
function turnWheel(){
  wheelFrame=0
  if(!drag)return
  const steps=Math.trunc(drag.delta/32)
  if(steps){
    drag.delta-=steps*32
    browse(steps,false)
  }else indicator.style.transform='rotate('+angle+'deg)'
}
wheel.onpointermove=e=>{
  if(!drag||!wheel.hasPointerCapture(e.pointerId))return
  const next=pointerAngle(e)
  if(next===null||drag.last===null){drag.last=next;return}
  const diff=wrap(next-drag.last+180,360)-180
  drag.delta+=diff
  drag.last=next
  if(Math.abs(drag.delta)>6)drag.moved=true
  angle+=diff
  if(!wheelFrame)wheelFrame=requestAnimationFrame(turnWheel)
}
wheel.onpointerup=()=>{
  cancelAnimationFrame(wheelFrame)
  turnWheel()
}
wheel.onclick=e=>{
  if(!drag?.moved||e.detail===0)open(index)
  drag=null
}
wheel.onpointercancel=()=>{drag=null}
let scroll=0,lastScroll=0
$('.device').addEventListener('wheel',e=>{
  if(e.ctrlKey||!e.deltaY||dialog.open)return
  e.preventDefault()
  if(e.timeStamp-lastScroll>140)scroll=0
  lastScroll=e.timeStamp
  scroll+=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?100:1)
  if(Math.abs(scroll)>=60){browse(Math.sign(scroll));scroll=0}
},{passive:false})

// Keep the wheel under the pointer while dragging. Dampen tilt when at rest.
const stage=$('.stage'), device=$('.device')
let bounds,frame,rx=0,ry=0,tx=0,ty=0,lastFrame=0
function tilt(now){
  // Use elapsed time so the damping feels consistent on 60 and 120 Hz screens.
  const dt=lastFrame ? Math.min(50,now-lastFrame) : 16
  lastFrame=now
  const blend=1-Math.exp(-dt/80)
  rx+=(tx-rx)*blend
  ry+=(ty-ry)*blend
  device.style.transform='perspective(460cqw) rotateX('+(10+rx)+'deg) rotateY('+(14+ry)+'deg) rotateZ(-8deg)'
  if(Math.abs(tx-rx)+Math.abs(ty-ry)>.025)frame=requestAnimationFrame(tilt)
  else frame=lastFrame=0
}
stage.onpointermove=e=>{
  if(reduced.matches||e.pointerType!=='mouse'||innerWidth<=760||e.buttons)return
  const b=bounds??=stage.getBoundingClientRect()
  tx=(.5-(e.clientY-b.top)/b.height)*8
  ty=((e.clientX-b.left)/b.width-.5)*10
  if(!frame)frame=requestAnimationFrame(tilt)
}
stage.onpointerleave=()=>{
  bounds=null
  tx=ty=0
  if(!frame&&!reduced.matches&&innerWidth>760)frame=requestAnimationFrame(tilt)
}
window.addEventListener('resize',()=>{
  bounds=null
  cancelAnimationFrame(frame)
  frame=lastFrame=rx=ry=tx=ty=0
  device.style.transform=''
})
