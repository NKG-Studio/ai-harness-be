import {random, createInput} from './input.mjs'
import {Dive, W, H, HZ, HULL} from './game.mjs'
import {createRenderer} from './art.mjs'
import {populate} from './school.mjs'

const select = s => document.querySelector(s)
const canvas = select('canvas'), render = createRenderer(canvas)
const hull = select('#hull'), clock = select('#timer'), caught = select('#caught')
const pause = select('#pause'), overlay = select('#overlay'), intro = select('#intro')
const dense = location.hash==='#3000'
const mode=select('#mode')
mode.href=dense?'#standard':'#3000'
mode.textContent=dense?'返回普通局':'挑战 3000 鱼'
window.addEventListener('hashchange',()=>location.reload())
const resume = select('#resume'), sound = select('#sound')
hull.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 22 2.7 13C-5 4.5 6-2 12 5.2 18-2 29 4.5 21.3 13Z"/></svg>'.repeat(HULL)
if (matchMedia('(pointer:coarse)').matches) select('#startText').textContent='按住拖动开始 · 松开停船'

let audio, audible=true
function enableAudio() {
  if (!audible || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state==='suspended') audio.resume()
}
function tone(hz,end,duration,delay=0,wave='sine') {
  if(!audible || audio?.state!=='running') return
  const osc=audio.createOscillator(), gain=audio.createGain(), now=audio.currentTime+delay
  osc.type=wave;osc.frequency.setValueAtTime(hz,now);osc.frequency.exponentialRampToValueAtTime(end,now+duration)
  gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(.075,now+.012);gain.gain.exponentialRampToValueAtTime(.001,now+duration)
  osc.connect(gain).connect(audio.destination);osc.start(now);osc.stop(now+duration)
}
function play(e) {
  if(e.type==='loop') {
    if (!e.hit) tone(270,155,.17)
    else {
      tone(495,660,.19);tone(740,990,.25,.07)
      if (e.count>1) tone(990,1320,.31,.15)
    }
  } else if (e.type==='hurt') tone(175,43,.32,0,'triangle')
  else if (e.type==='warning') {tone(520,390,.15);tone(520,390,.15,.17)}
}
sound.onclick = () => {
  audible=!audible;sound.classList.toggle('alt',!audible);sound.setAttribute('aria-pressed',audible)
  if(audible) {enableAudio();tone(440,660,.16)}
  sound.blur()
}

const held = new Set(), effects=[]
let game, paused, stick, frameTime=0, prev=performance.now(), accumulator=0
let liveCount
const pad = n => String(n).padStart(2,'0')
const choices=select('#choices'), hint=select('#hint'), drop=select('#drop')
const initialHint=hint.textContent
function updateTactics() {
  choices.hidden=!game.canChoose
  hint.hidden=game.canChoose
  drop.hidden=game.tactic!=='lure' || game.state!=='playing'
  if(!drop.hidden) {
    const label=game.lure ? `诱鱼中 ${Math.ceil(game.lure.left/HZ)}s` :
      game.reload ? `冷却 ${Math.ceil(game.reload/HZ)}s` : 'Q　投放诱饵'
    if(drop.textContent!==label) drop.textContent=label
    drop.disabled=paused || game.reload>0
  }
  const text=game.state==='won' || game.state==='lost' ? '按 R 重开，重新选择战术。' :
    game.tactic==='mirror' ? '镜像 · 蓝线与主艇左右对称，闭环时同步收网，重叠只算一次。' :
    game.tactic==='lure' ? '诱饵 · 在船下聚鱼 4 秒，再从侧面绕圈。' : initialHint
  if(text!==hint.textContent) hint.textContent=text
}
function choose(tactic) {
  if(!game.choose(tactic)) return
  tone(580,1160,.28)
  updateTactics()
}
function dropLure() {
  if(paused || !game.dropLure()) return
  tone(340,680,.12)
  updateTactics()
}
select('#lure').onclick=()=>choose('lure')
select('#mirror').onclick=()=>choose('mirror')
drop.onclick=dropLure
function updateStats() {
  updateTactics()
  if(dense && liveCount!==game.fish.length) {
    liveCount=game.fish.length
    mode.textContent=`${liveCount} 条在场 · 返回普通局`
  }
  const seconds=Math.floor(game.ticks/HZ)
  const time=`${pad(Math.floor(seconds/60))}:${pad(seconds%60)}`
  if(clock.textContent!==time) clock.textContent=time
  if(caught.textContent!==pad(game.caught)) caught.textContent=pad(game.caught)
  if(hull.childElementCount && hull.dataset.hp!==String(game.hull)) {
    hull.dataset.hp=game.hull; hull.setAttribute('aria-label',`船体 ${game.hull} 格`)
    for(let i=0;i<HULL;i++) hull.children[i].classList.toggle('empty',i>=game.hull)
  }
}
function updatePanel() {
  const won=game.state==='won', over=won || game.state==='lost'
  pause.disabled=over
  pause.title=paused?'继续 (空格)':'暂停 (空格)'
  pause.setAttribute('aria-label',paused?'继续':'暂停');pause.classList.toggle('alt',paused)
  overlay.hidden=!paused && !over
  intro.hidden=paused || game.state!=='ready'
  updateStats()
  if(overlay.hidden) return
  select('#resultTag').textContent=paused?'PAUSED':won?'MISSION CLEAR':'SIGNAL LOST'
  select('#overlay h2').textContent=paused?'潜航暂停':won?'捕获达标':'船体破损'
  select('#summary').textContent=paused?'方向键 / WASD 移动，交叉航迹收网\n沿边紫条蓄满会引来伏鱼，向内绕开紫圈\n捕获 20 条获胜，船体耗尽则失败':`捕获 ${game.caught} 条　·　潜航 ${clock.textContent}`
  resume.textContent=paused?'继续潜航  [空格]':'再来一局  [R]'
}
function release() { held.clear();stick=null }
function reset() {
  release();effects.length=0;frameTime=0;paused=false
  game=new Dive(random)
  if(dense) populate(game)
  updatePanel()
}
const input=createInput(HZ,reset,()=>{
  prev=performance.now()
  accumulator=0
})
input.restart()
function togglePause() {
  if(pause.disabled) return
  release();paused=!paused;updatePanel()
}
pause.onclick=() => {pause.blur();togglePause()}
select('#restart').onclick=function(){this.blur();input.restart()}
resume.onclick=() => {resume.blur();if(paused)togglePause();else input.restart()}
const movement=['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyW','KeyA','KeyS','KeyD']
window.addEventListener('keydown',e=>{
  if(e.ctrlKey || e.altKey || e.metaKey) return
  const code=e.code || e.key
  if(e.isTrusted && !e.repeat) enableAudio()
  if(code==='Digit1' || code==='Digit2') {
    if(!e.repeat) choose(code==='Digit1'?'lure':'mirror')
  } else if(code==='KeyQ') {
    if(!e.repeat) dropLure()
  } else if(movement.includes(code)) {
    e.preventDefault(); if(!paused && !e.repeat) held.add(code)
  } else if(code==='Space' || code==='KeyP' || code==='Escape') {
    if(code==='Space' && e.target instanceof HTMLButtonElement) return
    e.preventDefault();if(!e.repeat) togglePause()
  } else if(code==='KeyR' && !e.repeat) input.restart(e.isTrusted)
  else if(code==='KeyM' && !e.repeat) sound.click()
})
window.addEventListener('keyup',e=>held.delete(e.code || e.key))
window.addEventListener('blur',() => {
  if(game.state==='playing' && !paused) togglePause()
  else release()
})
function locationOf(e) {
  const box=canvas.getBoundingClientRect()
  return {x:(e.clientX-box.left)*W/box.width, y:(e.clientY-box.top)*H/box.height}
}
canvas.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0 || paused) return
  enableAudio();canvas.setPointerCapture(e.pointerId)
  stick={...locationOf(e),id:e.pointerId,dx:0,dy:0}
}
canvas.onpointermove=e=>{
  if(stick?.id!==e.pointerId) return
  const p=locationOf(e), x=p.x-stick.x,y=p.y-stick.y,len=Math.hypot(x,y)
  // Eight directions, as with keys. The centre dead zone stops the boat.
  const angle=Math.round(Math.atan2(y,x)*4/Math.PI)*Math.PI/4
  stick.dx=len<9?0:Math.round(Math.cos(angle));stick.dy=len<9?0:Math.round(Math.sin(angle))
}
canvas.onlostpointercapture=e=>{if(stick?.id===e.pointerId) stick=null}
function tick() {
  input.advance()
  if(paused) return
  frameTime++
  for(let i=effects.length-1;i>=0;i--) if(++effects[i].age>=effects[i].life) effects.splice(i,1)
  const before=game.state
  const couldChoose=game.canChoose
  const dx=Number(held.has('ArrowRight') || held.has('KeyD'))-Number(held.has('ArrowLeft') || held.has('KeyA'))
  const dy=Number(held.has('ArrowDown') || held.has('KeyS'))-Number(held.has('ArrowUp') || held.has('KeyW'))
  game.step(stick ? stick.dx:dx,stick ? stick.dy:dy)
  for(const e of game.events) {
    play(e)
    if(e.type!=='warning') {e.age=0;e.life=e.type==='loop'?61:26;effects.push(e)}
  }
  game.events.length=0
  if(!couldChoose && game.canChoose) tone(660,1320,.25,.24)
  if(before!==game.state) {
    updatePanel()
    if(game.state==='won') [523,659,784,1047].forEach((n,i)=>tone(n,n,.35,.12*i))
    if(game.state==='lost') tone(220,55,.75,.1)
  }
}
function frame(now) {
  accumulator+=Math.max(0,Math.min(250,now-prev))*HZ
  prev=Math.max(now,prev)
  while(accumulator>=1000) { accumulator-=1000;tick() }
  updateStats();render(game,frameTime/HZ,effects,stick)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
