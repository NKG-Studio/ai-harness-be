import {random, createInput} from './input.mjs'
import {Dive, W, H, HZ, HULL, LIMIT, STANDARD, SWARM} from './game.mjs'
import {createRenderer} from './art.mjs'
import {populate} from './school.mjs'

const select = s => document.querySelector(s)
const canvas = select('canvas'), render = createRenderer(canvas)
const hull = select('#hull'), clock = select('#timer'), caught = select('#caught')
const pause = select('#pause'), overlay = select('#overlay'), intro = select('#intro')
const dense = location.hash==='#3000'
const rules=dense?SWARM:STANDARD
const notice=select('#notice'), gauge=select('#lineGauge'), meter=select('meter')
document.body.classList.toggle('swarm',dense)
select('#goal').textContent=select('.objective em').textContent=rules.goal
select('#repair').textContent=rules.repair
const mode=select('#mode')
mode.href=dense?'#standard':'#3000'
mode.textContent=dense?'返回普通局':'挑战 3000 鱼'
window.addEventListener('hashchange',()=>{
  if((location.hash==='#3000')!==dense) location.reload()
})
const resume = select('#resume'), sound = select('#sound')
hull.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 22 2.7 13C-5 4.5 6-2 12 5.2 18-2 29 4.5 21.3 13Z"/></svg>'.repeat(HULL)
if (matchMedia('(pointer:coarse)').matches) {
  select('#startText').textContent='按住拖动开始 · 松开停船'
  select('#hint').textContent='先沿虚线试一圈 · 捕获 2 条后可选战术 · 右上角暂停'
}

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
  osc.onended=()=>{osc.disconnect();gain.disconnect()}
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
let liveCount, noticeUntil, dirty, manualPause, bestCatch
const replayHeld=new Set()
const pad = n => String(n).padStart(2,'0')
const choices=select('#choices'), hint=select('#hint'), drop=select('#drop')
const initialHint=hint.textContent
function show(el,visible) {
  if(el.hidden===visible) el.hidden=!visible
}
function announce(text,kind='info',duration=90) {
  notice.textContent=text
  notice.dataset.kind=kind
  noticeUntil=game.ticks+duration
}
function feedback(e) {
  if(e.type==='hurt') announce('船体 −1 · 绿环消失前安全','hurt',60)
  if(e.type==='warning') announce('沿岸伏击 · 绕开紫圈','warning',60)
  if(e.type!=='loop') return
  const armor=e.hit-e.count
  let text=e.count?`捕获 +${e.count}`:''
  if(armor) text+=`${text?' · ':''}破甲 ${armor}`
  if(e.heal) text+=' · 修复 +1'
  if(e.blocked) text+=' · 移出粉圈再修复'
  announce(text || '空网 · 让鱼心留在圈内')
}
function updateTactics() {
  show(choices,game.canChoose)
  show(hint,!game.canChoose)
  show(drop,game.tactic==='lure' && game.state==='playing')
  if(!drop.hidden) {
    const label=game.lure ? `诱鱼中 ${Math.ceil(game.lure.left/HZ)}s` :
      game.reload ? `冷却 ${Math.ceil(game.reload/HZ)}s` : 'Q　投放诱饵'
    if(drop.textContent!==label) drop.textContent=label
    const disabled=paused || game.reload>0
    if(drop.disabled!==disabled) drop.disabled=disabled
  }
  const text=game.state==='won' || game.state==='lost' ? '重开后可以重新选择战术。' :
    game.tactic==='mirror' ? '镜像 · 蓝线与主艇左右对称，闭环时同步收网，重叠只算一次。' :
    game.tactic==='lure' ? '金圈聚鱼 4 秒，紫色伏鱼不受影响。' :
    game.state==='playing' && !game.caught ? '绕到鱼群背后，穿过绿线。只折返不会收网。' : initialHint
  if(text!==hint.textContent) hint.textContent=text
}
function choose(tactic) {
  if(!game.choose(tactic)) return
  dirty=true
  tone(580,1160,.28)
  updateTactics()
}
function dropLure() {
  if(paused || !game.dropLure()) return
  drop.blur()
  tone(340,680,.12)
  updateTactics()
}
for(const tactic of ['lure','mirror']) {
  const button=select('#'+tactic)
  button.onclick=()=>{button.blur();choose(tactic)}
}
drop.onclick=dropLure
function updateStats() {
  updateTactics()
  const active=!paused && game.state==='playing'
  if(active && noticeUntil<=game.ticks && game.trail.length>=LIMIT*.90 && notice.dataset.kind!=='limit') {
    announce('余线不足 · 尽快穿过绿线','limit',100)
  }
  if(game.trail.length<LIMIT*.90 && notice.dataset.kind==='limit') {
    noticeUntil=0
    notice.dataset.kind='info'
  }
  const bottom=game.player.y<85
  show(gauge,active && game.trail.length>0)
  if(!gauge.hidden) {
    const left=Math.round(100*(1-game.trail.length/LIMIT))
    if(meter.value!==left) meter.value=left
    gauge.classList.toggle('bottom',bottom)
  }
  show(notice,active && noticeUntil>game.ticks)
  if(!notice.hidden) notice.classList.toggle('bottom',bottom)
  if(dense && liveCount!==game.fish.length) {
    liveCount=game.fish.length
    mode.textContent=`${liveCount} 条在场 · 返回普通局`
  }
  const seconds=Math.floor(game.ticks/HZ)
  const time=`${pad(Math.floor(seconds/60))}:${pad(seconds%60)}`
  if(clock.textContent!==time) clock.textContent=time
  if(caught.textContent!==pad(game.caught)) caught.textContent=pad(game.caught)
  if(hull.dataset.hp!==String(game.hull)) {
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
  select('#summary').textContent=paused?`绕过鱼群，穿过绿线。捕获 ${rules.goal} 条获胜。\n沿岸紫条满会引来伏鱼，往内绕开紫圈。\n一网 ${rules.repair} 条修复一格，下次要在粉圈外收网。`:
    `捕获 ${game.caught} 条　·　潜航 ${clock.textContent}\n${won?'最大一网 '+bestCatch+' 条':game.ambush || game.exposure>.5?'沿岸有伏鱼，试试往水域中间绕。':'试试缩小包围圈，趁绿环还在时穿过鱼群。'}`
  resume.textContent=paused?'继续潜航  [空格]':'再来一局  [R]'
}
function release() { held.clear();stick=null }
function reset() {
  release();replayHeld.clear();effects.length=0;frameTime=0;noticeUntil=0;bestCatch=0
  paused=manualPause=false
  dirty=true
  game=new Dive(random,rules)
  if(dense) populate(game)
  updatePanel()
}
const input=createInput(HZ,reset,()=>{
  prev=performance.now()
  accumulator=0
})
input.restart()
function togglePause(manual=true) {
  if(pause.disabled) return
  release();paused=!paused
  manualPause=paused && manual
  if(!paused) for(const key of replayHeld) held.add(key)
  dirty=true
  updatePanel()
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
    e.preventDefault()
    if(!e.isTrusted) replayHeld.add(code)
    if(!paused && !e.repeat) held.add(code)
  } else if(code==='Space' || code==='KeyP' || code==='Escape') {
    if(code==='Space' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible') && e.target.offsetWidth) return
    e.preventDefault();if(!e.repeat) togglePause(e.isTrusted)
  } else if(code==='KeyR' && !e.repeat) input.restart(e.isTrusted)
  else if(code==='KeyM' && !e.repeat) sound.click()
})
window.addEventListener('keyup',e=>{
  held.delete(e.code || e.key)
  if(!e.isTrusted) replayHeld.delete(e.code || e.key)
})
function suspend() {
  if(game.state==='playing' && !paused) {
    togglePause()
  } else release()
}
window.addEventListener('blur',suspend)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) suspend()
  else prev=performance.now()
})
function locationOf(e) {
  const box=canvas.getBoundingClientRect()
  return {x:(e.clientX-box.left)*W/box.width, y:(e.clientY-box.top)*H/box.height}
}
canvas.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0 || paused || pause.disabled) return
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
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(stick?.id===e.pointerId) stick=null
}
function tick() {
  if(!manualPause && input.pending) input.advance()
  if(paused || game.state==='won' || game.state==='lost') return
  frameTime++
  if(game.state==='ready' && !held.size && !stick && frameTime%3!==0) return
  dirty=true
  let alive=0
  for(const e of effects) if(++e.age<e.life) effects[alive++]=e
  effects.length=alive
  const before=game.state
  const couldChoose=game.canChoose
  const dx=Number(held.has('ArrowRight') || held.has('KeyD'))-Number(held.has('ArrowLeft') || held.has('KeyA'))
  const dy=Number(held.has('ArrowDown') || held.has('KeyS'))-Number(held.has('ArrowUp') || held.has('KeyW'))
  game.step(stick ? stick.dx:dx,stick ? stick.dy:dy)
  for(const e of game.events) {
    play(e)
    feedback(e)
    if(e.type==='loop') bestCatch=Math.max(bestCatch,e.count)
    if(e.type!=='warning') {e.age=0;e.life=e.type==='loop'?31:26;effects.push(e)}
  }
  game.events.length=0
  if(!couldChoose && game.canChoose) tone(660,1320,.25,.24)
  if(before!==game.state) {
    if(game.state!=='playing') {release();effects.length=0;replayHeld.clear()}
    updatePanel()
    if(game.state==='won') [523,659,784,1047].forEach((n,i)=>tone(n,n,.35,.12*i))
    if(game.state==='lost') tone(220,55,.75,.1)
  }
}
function frame(now) {
  if(!document.hidden) accumulator+=Math.max(0,Math.min(250,now-prev))*HZ
  prev=Math.max(now,prev)
  while(accumulator>=1000) { accumulator-=1000;tick() }
  if(dirty) {
    updateStats();render(game,frameTime/HZ,effects,stick)
    dirty=false
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
