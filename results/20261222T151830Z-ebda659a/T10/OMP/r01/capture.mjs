import {chromium} from './runtime/playwright-core/index.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const quick=process.argv.includes('--preview')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking','--disable-sync','--no-first-run']})
const page=await browser.newPage({viewport:quick?{width:1152,height:648}:{width:1920,height:1080},deviceScaleFactor:1})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.log(e)})
page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());if(msg.type()!=='debug')console.log(msg.text())})
 const directory=quick?'proof/preview':'proof'
 await mkdir(directory,{recursive:true})
try {
 await page.goto('http://127.0.0.1:8080/')
 await page.waitForFunction(()=>window.lakeView?.state.tick>0,null,{timeout:15000})
 const info=await page.evaluate(()=>{
   const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info')
   return {size:[canvas.width,canvas.height],gpu:gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL||gl.RENDERER),api:gl.getParameter(gl.VERSION),samples:gl.getParameter(gl.SAMPLES),draw:lakeView.metrics}
 })
 console.log(info);assert.deepEqual(errors,[])
 const state=()=>page.evaluate(()=>lakeView.state)
 const frames=n=>page.evaluate(n=>new Promise(resolve=>{function f(){if(--n<=0)resolve();else requestAnimationFrame(f)}requestAnimationFrame(f)}),n)
 const shot=async(name,o)=>{
   if(o)await page.evaluate(o=>window.replay(o),o)
   await frames(2);console.log(name,await state());await page.screenshot({path:`${directory}/${name}.jpg`,quality:94,timeout:30000})
 }
 await shot('isle')
 if(!quick){
   assert.deepEqual(info.size,[1920,1080]);await frames(12)
   const measure=()=>page.evaluate(()=>new Promise(resolve=>{
     let start,prev;const delta=[]
     function step(now){
       if(start===undefined)start=now;else delta.push(now-prev)
       prev=now
       if((now-start<5000||delta.length<24)&&now-start<22000)requestAnimationFrame(step)
       else {
         const sorted=delta.slice().sort((a,b)=>a-b),pct=f=>sorted[Math.ceil(sorted.length*f)-1]
         resolve({elapsedMs:now-start,frames:delta.length,fps:delta.length*1000/(now-start),p50ms:pct(.5),p95ms:pct(.95),p99ms:pct(.99),over20ms:delta.filter(x=>x>20).length,frameIntervalsMs:delta.map(x=>+x.toFixed(2))})
       }
     }requestAnimationFrame(step)
   }))
   const perf=await measure()
   await page.keyboard.down('a');const moving=await measure();await page.keyboard.up('a');await page.keyboard.press('r')
   const record={browser:browser.version(),...info,defaultView:perf,strafeLeft:moving}
   for(const r of [perf,moving])console.log({...r,frameIntervalsMs:undefined})
   await writeFile('proof/perf.json',JSON.stringify(record,null,2))
 }
 await page.keyboard.press('h')
 const base={camera:[0,6,15],target:[0,0,0],hour:9,wind:1}
 await shot('replay',base)
 await shot('sunset',{camera:[-7.2,2.25,11.3],target:[.5,1.95,0],hour:17.61,wind:2.3})
 await shot('night',{camera:[5.7,1.86,10.9],target:[.25,1.92,1.65],hour:23.4,wind:.5})
 if(!quick){
   await shot('dawn',{camera:[9.7,1.57,7.8],target:[0,2,0],hour:6.42,wind:.32})
   await shot('bank',{camera:[-2.9,1.02,6.85],target:[-.4,.44,3.52],hour:14,wind:3})
   for(const [hour,wind] of [[0,0],[24,3],[12,1]]){
     const input={...base,hour,wind};await page.evaluate(o=>window.replay(o),input);const start=await state();await frames(4)
     const {tick,playing,...actual}=await state();assert.deepEqual(actual,input);assert.equal(playing,false);assert.ok(tick>start.tick)
   }
   await page.keyboard.press('h');await page.keyboard.press('Space');await frames(3);assert.ok((await state()).hour>12)
   await page.keyboard.press('p');await page.locator('#wind').focus();await page.keyboard.press('End');assert.equal((await state()).wind,3)
   await page.keyboard.press('r');await shot('settings')
   for(const k of ['waves','reflectivity','clouds','haze','shadowStrength','exposure','speed','scale']){
     await page.locator('#'+k).focus();await page.keyboard.press('Home')
   }
   assert.equal(await page.locator('canvas').evaluate(c=>c.width),960)
   await page.click('#defaults');assert.equal(await page.locator('canvas').evaluate(c=>c.width),1920)
   await page.locator('#hour').focus();await page.keyboard.press('End');assert.equal((await state()).hour,24);assert.equal((await state()).playing,false)
   await page.keyboard.press('Space');await frames(3);assert.ok((await state()).hour<1)
   await page.keyboard.press('r');await page.keyboard.press('p');await page.mouse.move(900,450);await page.mouse.down();await page.mouse.move(1060,465);await page.mouse.up()
   const rotated=await state();assert.notEqual(rotated.camera[0],5.4)
   await page.mouse.down({button:'right'});await page.mouse.move(900,420);await page.mouse.up({button:'right'});assert.notDeepEqual((await state()).target,rotated.target)
   await page.mouse.wheel(0,-130);await frames(3);assert.notDeepEqual((await state()).camera,rotated.camera)
   for(const k of ['w','a','s','d','q','e']){const before=await state();await page.keyboard.down(k);await frames(3);await page.keyboard.up(k);assert.notDeepEqual((await state()).camera,before.camera)}
   console.log('PASS: replay, time rollover, render controls, navigation')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
