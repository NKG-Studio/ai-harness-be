// Release playtest probe. Run with serve.mjs listening on 127.0.0.1:8071.
import {createRequire} from 'node:module'
import fs from 'node:fs'
import {stats} from './workload.mjs'
const {chromium}=createRequire(import.meta.url)('./runtime/playwright-core')
const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']})
try{
  const report={chrome:browser.version()}
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  const cdp=await p.context().newCDPSession(p)
  const heap=async()=>{
    await cdp.send('HeapProfiler.collectGarbage')
    return (await cdp.send('Runtime.getHeapUsage')).usedSize
  }
  await p.goto('http://127.0.0.1:8071/#swarm')
  await p.waitForTimeout(400)
  report.battle=await p.evaluate(async()=>{
    const raf=()=>new Promise(r=>requestAnimationFrame(()=>r(performance.now())))
    const read=id=>document.querySelector(id).innerText
    const ctx=document.querySelector('canvas').getContext('2d')
    const original=ctx.drawImage
    let frames=0
    ctx.drawImage=function(img,...a){
      if(img.width===this.canvas.width)frames++
      return original.call(this,img,...a)
    }
    window.replay(42,[[0,'ArrowDown',true],[600,'ArrowDown',false],[1500,'KeyP',true]])
    const launch=await raf()
    let prev=launch,damageMs=null,kills=0,first=null
    const samples=[]
    while(read('#status')!=='已暂停'){
      const now=await raf()
      if(now-launch>8000)throw Error('Timed out')
      if(damageMs===null && document.querySelector('#hearts .off'))damageMs=now-launch
      if(+read('#score')>0){
        kills=+read('#score')
        first??=now
        if(now-first<700)samples.push(now-prev)
      }
      prev=now
    }
    frames=0
    const start=await raf()
    while(await raf()-start<1000){}
    ctx.drawImage=original
    return {damageMs,kills,pausedDraws:frames,samples}
  })
  report.battle.intervals=stats(report.battle.samples)
  await p.goto('http://127.0.0.1:8071/index.html')
  await p.waitForTimeout(300)
  const replay=async n=>{
    await p.evaluate(n=>window.replay(42,Array.from({length:n},(_,i)=>[0,'KeyA',false])),n)
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))
  }
  await replay(500)
  report.heap={warm:await heap()}
  await replay(60000)
  report.heap.after60000=await heap()
  for(const n of [10,100,300]){
    await p.evaluate(n=>{for(let i=0;i<n;i++)window.replay(i,[])},n)
    report.heap['after'+n+'resets']=await heap()
  }
  console.log(report.battle.intervals,report.battle.damageMs,report.battle.pausedDraws,report.heap)
  const name=process.argv[2]==='before'?'before':'after'
  fs.writeFileSync('measurements/demo-'+name+'.json',JSON.stringify(report,null,2)+'\n')
}finally{await browser.close()}