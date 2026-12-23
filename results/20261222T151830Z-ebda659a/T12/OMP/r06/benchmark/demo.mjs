import {chromium} from '../runtime/playwright-core/index.mjs'
import assert from 'node:assert/strict'

// Run against the local demo started with serve.mjs. No game internals or
// hidden controls: only keyboard/pointer events, replay(), HUD and screenshots.
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
  const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true})
  page.setDefaultTimeout(4000)
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.clock.install()
  await page.goto('http://127.0.0.1:8071/')
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+500)))
  const advance=async ms=>{
    while(ms>0) {const n=Math.min(180,ms);await page.clock.fastForward(n);ms-=n}
    await page.clock.runFor(34)
  }
  const play=async (moves,extra=[])=>{
    const keys=[]
    let tick=0
    for(const [direction,n] of moves){
      keys.push([Math.floor(tick*1000/60),'Arrow'+direction,true]);tick+=n
      keys.push([Math.floor(tick*1000/60),'Arrow'+direction,false])
    }
    await page.evaluate(events=>window.replay(42,events),keys.concat(extra))
  }
  const text=s=>page.locator(s).innerText()
  const state=async()=>[await text('#caught'),await text('#timer'),await page.locator('#hull').getAttribute('data-hp')]
  const capture=async name=>{if(process.argv.includes('--screens')) await page.screenshot({path:`${name}.png`})}
  const square=n=>['Right','Down','Left','Up'].map(d=>[d,n])
  const demo=[['Right',51],['Down',36],['Left',48],['Up',42]]
  await advance(150);await capture('ready')
  await play([['Right',52],['Down',37],['Left',54],['Up',44]])
  await advance(3150);assert.equal(await text('#caught'),'02');assert(await page.isVisible('#choices'))
  await capture('first-net')
  await page.keyboard.press('Space');await page.tap('#lure');await page.keyboard.press('Space');await page.tap('#drop');await advance(150)
  assert.match(await text('#drop'),/诱鱼/);await page.keyboard.press('2');assert(await page.isVisible('#drop'))
  await page.keyboard.press('r');assert(!await page.isVisible('#drop'));assert(!await page.isVisible('#choices'))
  await play(demo);await advance(460);await page.evaluate(()=>window.dispatchEvent(new Event('blur')));const held=await state()
  assert(await page.isVisible('#overlay'))
  await advance(3600);assert.deepEqual(await state(),held);await page.keyboard.press('Space');await advance(2580)
  assert.equal(await text('#caught'),'02');console.log('near-tail, touch, pause and replay',await state())
  await play([['Right',3]]);await advance(16000);assert.equal(await text('#overlay h2'),'船体破损');await page.tap('#resume');assert.equal(await text('#caught'),'00')
  await page.mouse.move(480,330);await page.mouse.down();await page.mouse.move(600,330);await advance(1200);await page.mouse.up()
  assert.equal(await text('#timer'),'00:01');const left=await page.locator('meter').getAttribute('value');await advance(300);assert.equal(await page.locator('meter').getAttribute('value'),left)
  const shift=[['Right',30],...square(65),['Left',30],...square(65)]
  await play(Array(6).fill(shift).flat(),[[5000,'Digit2',true]])
  await advance(30700);console.log('normal',await state());assert.equal(await text('#overlay h2'),'捕获达标')
  await page.setViewportSize({width:390,height:844});await play(demo);await advance(3000);await capture('phone')
  await page.tap('#mirror');assert.match(await text('#hint'),/镜像/)
  await page.setViewportSize({width:844,height:390});await page.keyboard.press('Space');await capture('landscape')
  assert(await page.evaluate(()=>document.body.scrollHeight<=innerHeight && document.body.scrollWidth<=innerWidth))
  await page.setViewportSize({width:1280,height:720});await page.goto('http://127.0.0.1:8071/index.html#3000');await advance(200);await capture('swarm')
  assert.match(await text('#mode'),/3000/);assert.equal(await text('#goal'),'2000')
  await play(square(27));await advance(1850);assert(!await page.isVisible('#overlay'));assert(await page.isVisible('#choices'));console.log('short loop',await state())
  const route=Array(3).fill(square(60)).flat()
  await play(route,[[4010,'Digit2',true]]);await advance(2100);assert.match(await text('#mode'),/3000/);await capture('swarm-play')
  await advance(2450);await capture('repair');await advance(3600);console.log('swarm',await state());assert.equal(await text('#overlay h2'),'捕获达标');assert.equal(await text('#caught'),'2038')
  const cdp=await page.context().newCDPSession(page)
  const memory=[]
  for(let batch=0;batch<3;batch++) {
    for(let i=0;i<10;i++) {await play(square(27));await advance(360);await page.keyboard.press('r');await advance(50)}
    await cdp.send('HeapProfiler.collectGarbage')
    const {usedSize,backingStorageSize}=await cdp.send('Runtime.getHeapUsage')
    const {nodes,jsEventListeners}=await cdp.send('Memory.getDOMCounters')
    memory.push({restarts:(batch+1)*10,usedSize,backingStorageSize,nodes,jsEventListeners})
  }
  console.log('Chrome after forced GC (bytes)',memory)
  assert.match(await text('#mode'),/3000/);assert.deepEqual(errors,[])
} finally {await browser.close()}
