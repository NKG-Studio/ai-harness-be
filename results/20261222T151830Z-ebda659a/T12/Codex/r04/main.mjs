import {random,resetSeed,replayTick,cancelReplay} from './input.mjs'
import {initial,step,DT,W,H,SPEED,GOAL,LIFE,trackLength,capacity} from './game.mjs'
import {points,learn,activate} from './game.mjs'
import {initDock,updateDock,tickDock} from './tactics.mjs'
import {draw,compactView} from './draw.mjs'
import {populate,COUNT} from './swarm.mjs'

const $=s=>document.querySelector(s)
const canvas=$('canvas')
const held=new Set()
const directions=['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','KeyD','KeyA','KeyS','KeyW']
const pad=n=>String(n).padStart(2,'0')
const time=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60))
const swarm=location.hash==='#swarm'
document.body.classList.toggle('swarm',swarm)
const sizeButton=$('#size')
sizeButton.hidden=!swarm
function setCompact(value){
  compactView(value)
  sizeButton.setAttribute('aria-pressed',String(value))
  sizeButton.textContent=value?'切换原尺寸':'切换小图标'
}
setCompact(swarm)
sizeButton.onclick=()=>setCompact(sizeButton.getAttribute('aria-pressed')!=='true')
const startGame=()=>swarm?populate(initial(),random):initial()
let game=startGame(), seed=42, target, pointer, guided=false
$('#mode').textContent=swarm?'返回常规场':'挑战 '+COUNT+' 敌群'
$('#mode').onclick=()=>{
  location.hash=swarm?'':'swarm'
}
window.addEventListener('hashchange',()=>location.reload())
let sound=true, audio, noticeUntil=0
let last=performance.now(), acc=0, visual=0

$('#bar').innerHTML='<i></i>'.repeat(GOAL)
$('#hearts').innerHTML='<svg viewBox="0 0 13 12"><path d="M2 1h3v1h1v1h1V2h1V1h3v1h1v1h1v4h-2v2H9v1H8v1H7v1H6v-1H5v-1H4V9H2V7H0V3h1V2h1Z"/></svg>'.repeat(LIFE)

function unlock(){
  if(!sound || !window.AudioContext || !navigator.userActivation.hasBeenActive)return
  audio??=new AudioContext()
  if(audio.state==='suspended')audio.resume()
}
function tone(freq,end,duration,type='sine',delay=0){
  if(!sound || !audio)return
  const o=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime+delay
  o.type=type
  o.frequency.setValueAtTime(freq,t)
  o.frequency.exponentialRampToValueAtTime(end,t+duration)
  gain.gain.setValueAtTime(.0001,t)
  gain.gain.exponentialRampToValueAtTime(.09,t+.009)
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
  o.connect(gain).connect(audio.destination)
  o.start(t);o.stop(t+duration)
}
function sync(){
  updateMeter()
  updateDock(game)
  $('#notice').hidden=true
  const {phase,hp,score}=game
  const paused=phase==='paused', over=phase==='won'||phase==='lost'
  $('#timer').textContent=time(game.time)
  $('#score').textContent=pad(score)
  Array.from($('#bar').children).forEach((e,i)=>e.classList.toggle('on',i<score))
  Array.from($('#hearts').children).forEach((e,i)=>e.classList.toggle('off',i>=hp))
  $('#hearts').ariaLabel=hp+' 颗心'
  $('#tip').hidden=phase!=='ready'
  $('#mode').hidden=phase==='running'||phase==='planning'
  $('#population').textContent=swarm?'场上 '+game.enemies.length:''
  $('#status').textContent={ready:'等待出击',running:'作战中',planning:'战术升级',paused:'已暂停',won:'已完成',lost:'已结束'}[phase]
  $('#pause span').textContent=paused?'继续':'暂停'
  $('#pauseIcon').setAttribute('d',paused?'M6 5 18 12 6 19Z':'M8 5v14m8-14v14')
  $('#pause').disabled=over||phase==='planning'
  $('#cover').classList.toggle('ending',over)
  $('#cover').hidden=!paused&&!over
  if(paused||over){
    $('#result').textContent=paused?'PAUSED':phase==='won'?'MISSION COMPLETE':'GAME OVER'
    $('h2').textContent=paused?'游戏暂停':phase==='won'?'清除成功':'飞船坠毁'
    $('#cover p').textContent='已清除 '+score+' 个敌人　·　用时 '+time(game.time)
    $('#again').textContent=paused?'继续游戏  [P]':'再来一局  [R]'
  }
}
function clear(){
  held.clear()
  target=pointer=null
  guided=false
}
function restart(){
  clear()
  resetSeed(seed)
  game=startGame()
  visual=noticeUntil=0
  sync()
}
function plan(){
  if(game.phase==='planning'){
    game.phase=game.resume
  }else if(['ready','running','paused'].includes(game.phase)){
    game.resume=game.phase
    game.phase='planning'
  }else return
  noticeUntil=0
  clear()
  document.activeElement?.blur()
  sync()
}
function buy(i){
  if(learn(game,i)){
    tone(660,990,.23)
    sync()
  }
}
function use(i){
  if(game.phase==='planning')return
  if(!game.ranks[i] || game.phase==='ready')return plan()
  if(activate(game,i)){
    tone([440,650,840][i],[660,430,1150][i],.13)
    tickDock(game)
  }
}
initDock(plan,buy,use)
function pause(){
  if(game.phase==='planning'){plan();return}
  if(game.phase==='paused') game.phase=game.previous
  else if(['ready','running'].includes(game.phase)){
    game.previous=game.phase
    game.phase='paused'
  }
  clear()
  sync()
}
window.addEventListener('replaystart',e=>{
  seed=e.detail>>>0
  restart()
  last=performance.now()
  acc=0
})
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return
  const skill=['KeyQ','KeyE','KeyF'].indexOf(e.code)
  const choice=['Digit1','Digit2','Digit3'].indexOf(e.code)
  if(skill<0 && choice<0 && !directions.includes(e.code)&&!['KeyG','KeyP','KeyR','Escape'].includes(e.code))return
  e.preventDefault()
  if(e.repeat)return
  unlock()
  if(e.code==='KeyG')plan()
  else if(choice>=0)buy(choice)
  else if(skill>=0)use(skill)
  else if(e.code==='KeyR'){if(e.isTrusted)cancelReplay();restart()}
  else if(e.code==='KeyP'||e.code==='Escape')pause()
  else if(['ready','running'].includes(game.phase)){
    guided=false
    target=null
    held.add(e.code)
  }
})
window.addEventListener('keyup',e=>held.delete(e.code))
window.addEventListener('blur',()=>{
  if(game.phase==='running')pause()
  clear()
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && game.phase==='running')pause()
  last=performance.now()
})
$('#pause').onclick=pause
$('#restart').onclick=()=>{cancelReplay();restart()}
$('#again').onclick=()=>game.phase==='paused'?pause():$('#restart').click()
$('#audio').onclick=()=>{
  sound=!sound
  $('#audio').setAttribute('aria-pressed',sound)
  unlock()
  tone(560,800,.15)
}
$('#tip').onclick=()=>{
  unlock()
  guided=true
}
function aim(e){
  const r=canvas.getBoundingClientRect()
  target={x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}
}
canvas.onpointerdown=e=>{
  if(e.button!==0 || pointer!=null)return
  unlock()
  guided=false
  pointer=e.pointerId
  canvas.setPointerCapture(pointer)
  aim(e)
}
canvas.onpointermove=e=>{if(pointer===e.pointerId)aim(e)}
canvas.onlostpointercapture=e=>{if(pointer===e.pointerId)pointer=target=null}

function update(){
  replayTick(DT)
  if(!['ready','running'].includes(game.phase))return
  visual+=DT
  const has=i=>Number(held.has(directions[i])||held.has(directions[i+4]))
  let x=has(0)-has(1),y=has(2)-has(3)
  if(target){
    x=(target.x-game.ship.x)/(SPEED*DT)
    y=(target.y-game.ship.y)/(SPEED*DT)
  }else if(guided){
    if(game.ship.y<367)y=1
    else guided=false
  }
  const {hp,score,phase,time:before,boosted}=game
  const bank=points(game)
  step(game,x,y,random)
  if(points(game)>bank){
    noticeUntil=game.time+2.6
    tone(1100,1500,.22,'sine',.25)
  }
  if(game.boosted && !boosted){
    tone(550,880,.15,'triangle')
    tone(880,1320,.23,'sine',.1)
  }
  if(hp>game.hp)tone(190,38,.34,'sawtooth')
  if(score!==game.score){
    tone(470,780,.18)
    tone(790,1175,.25,'sine',.09)
  }else if(game.effects.some(f=>!f.age && f.type==='loop'))tone(310,220,.14)
  if(phase!==game.phase || hp!==game.hp || score!==game.score){
    if(game.phase==='won') [660,880,1320].forEach((n,i)=>tone(n,n,.32,'triangle',.22+i*.13))
    if(game.phase==='lost')tone(155,45,.7,'triangle',.23)
    sync()
  }else if(Math.floor(before)!==Math.floor(game.time))$('#timer').textContent=time(game.time)
}
const meter=$('#track')
function updateMeter(){
  meter.hidden=game.phase!=='running'
  if(meter.hidden)return
  const left=Math.max(0,capacity(game)-trackLength(game.path))
  const percent=left<1e-6?0:Math.ceil(left/capacity(game)*100)
  const label=!percent?'起点回收中':game.boosted?'光轨已延长':'光轨余量'
  if(meter.dataset.label!==label || Number(meter.dataset.percent)!==percent){
    meter.dataset.label=label
    meter.dataset.percent=percent
    meter.firstElementChild.textContent=label
    meter.lastElementChild.textContent=percent+'%'
    meter.style.setProperty('--left',percent+'%')
    meter.classList.toggle('charged',game.boosted)
    meter.classList.toggle('low',percent<=20)
  }
  const near=p=>p.y<62 && Math.abs(p.x-W/2)<156
  meter.style.opacity=near(game.ship)||(!swarm && game.enemies.some(near))?.22:1
}
function frame(now){
  acc+=Math.min(.25,Math.max(0,(now-last)/1000))
  last=now
  while(acc>=DT){
    update()
    acc-=DT
  }
  const near=x=>game.ship.y<62 && Math.abs(game.ship.x-x)<75 ||
    (!swarm && game.enemies.some(p=>p.y<62 && Math.abs(p.x-x)<75))
  $('.clock').style.opacity=near(54)?.18:1
  $('#status').style.opacity=near(W-54)?.18:1
  updateMeter()
  tickDock(game)
  $('#notice').hidden=game.phase!=='running' || game.time>=noticeUntil || !points(game)
  draw(game,visual)
  requestAnimationFrame(frame)
}
sync()
requestAnimationFrame(frame)