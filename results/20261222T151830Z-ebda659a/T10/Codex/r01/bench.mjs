import { chromium } from './runtime/playwright-core/index.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl']})
try{
 const p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto('http://127.0.0.1:8010')
 await p.waitForFunction(()=>window.sceneInfo?.().clock>.5)
 const info=()=>p.evaluate(()=>sceneInfo())
 const meta=await p.evaluate(()=>{
  const gl=document.querySelector('canvas').getContext('webgl2')
  return {gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),api:gl.getParameter(gl.VERSION),size:[gl.drawingBufferWidth,gl.drawingBufferHeight]}
 })
 assert.deepEqual(meta.size,[1920,1080])
 const results={chrome:browser.version(),...meta,errors,measurements:[]}
 const replay={camera:[0,6,15],target:[0,0,0],hour:9,wind:1}
 for(let state of [null,replay,{camera:[1.4,1.55,5.4],target:[.45,2,0],hour:23,wind:3},"cycle"]){
  if(state==="cycle"){
   await p.keyboard.press('h')
   await p.click('#menu')
   await p.locator('input').last().press('End')
   await p.click('#menu')
   await p.keyboard.press('Space')
   await p.keyboard.press('h')
  }else if(state)await p.evaluate(o=>window.replay(o),state)
  await p.waitForTimeout(1200)
  let before=await info()
  let samples=await p.evaluate(duration=>new Promise(resolve=>{
   let start,prev,dt=[]
   function frame(){
    const t=performance.now()
    if(start===undefined)start=t
    else dt.push(+(t-prev).toFixed(3))
    prev=t
    if(t-start<duration)requestAnimationFrame(frame)
    else resolve(dt)
   }
   requestAnimationFrame(frame)
  }),state==='cycle'?51000:6000)
  const after=await info()
  assert.ok(after.clock>before.clock)
  if(state==='cycle'){
   assert.equal(before.state.speed,6)
   assert.ok(after.clock-before.clock>50&&after.state.hour<2)
  }else if(state)for(let k in state)assert.deepEqual(after.state[k],state[k])
  else assert.ok(before.state.hour<after.state.hour)
  let sorted=samples.slice().sort((a,b)=>a-b),pct=q=>sorted[Math.ceil(q*samples.length)-1]
  let stats={fps:+(1000*samples.length/samples.reduce((a,b)=>a+b,0)).toFixed(2),p50:pct(.5),p95:pct(.95),p99:pct(.99),max:pct(1),over20:samples.filter(x=>x>20).length,frames:samples.length}
  console.log(stats)
  results.measurements.push({before,after,stats,callbackWallIntervalsMs:samples})
 }
 await p.keyboard.press('h')
 await p.click('#menu')
 await p.locator('input').first().press('Home')
 assert.equal((await info()).state.hour,0)
 await p.locator('input').nth(1).press('Home')
 assert.equal((await info()).state.wind,0)
 await p.click('#sunset')
 assert.equal((await info()).state.hour,17.34)
 await p.click('#night')
 assert.equal((await info()).state.hour,23)
 await p.click('#reset')
 const initial=await info()
 await p.mouse.move(970,510);await p.mouse.down();await p.mouse.move(1080,590);await p.mouse.up()
 assert.notDeepEqual((await info()).state.camera,initial.state.camera)
 await p.keyboard.down('w');await p.waitForTimeout(350);await p.keyboard.up('w')
 assert.notDeepEqual((await info()).state.target,initial.state.target)
 await p.keyboard.press('Space')
 assert.equal((await info()).playing,false)
 assert.deepEqual(errors,[])
 results.interactionChecks='passed'
 writeFileSync('performance.json',JSON.stringify(results,null,2))
 console.log(meta,browser.version())
}finally{await browser.close()}
