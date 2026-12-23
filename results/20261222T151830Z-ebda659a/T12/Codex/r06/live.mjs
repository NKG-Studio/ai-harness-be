import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {stats} from './workload.mjs'
const {chromium}=createRequire(import.meta.url)('./runtime/playwright-core')
const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']})
try{
  const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(process.argv.includes('--demo')?pathToFileURL('LoopHunter.html').href:'http://127.0.0.1:8071/')
  await p.click('#mode')
  await p.waitForFunction(()=>document.querySelector('#population')?.textContent==='场上 3000')
  const report={chrome:browser.version(),cases:{}}
  for(const mode of ['compact','full']){
    if(mode==='full')await p.click('#size')
    assert.equal(await p.getAttribute('#size','aria-pressed'),String(mode==='compact'))
    const result=await p.evaluate(async()=>{
      const raf=()=>new Promise(r=>requestAnimationFrame(()=>r(performance.now())))
      const read=s=>document.querySelector(s).textContent
      const canvas=document.querySelector('canvas')
      window.replay(42,[[0,'ArrowRight',true],[1050,'ArrowRight',false],
        [1050,'ArrowUp',true],[1900,'ArrowUp',false],[1900,'ArrowLeft',true],
        [4400,'ArrowLeft',false],[4500,'KeyP',true],[4600,'KeyP',false]])
      const intervals=[]
      const start=await raf()
      let prev=start
      while(read('#status')!=='已暂停'){
        const t=await raf()
        if(t-start>12000 || read('#population')!=='场上 3000' || read('#score')!=='00')throw Error('Invalid stress run')
        if(prev-start>=500 && t-start<=4000)intervals.push(t-prev)
        prev=t
      }
      return {intervals,canvas:[canvas.width,canvas.height],time:read('#timer'),
        elapsed:prev-start,hp:document.querySelectorAll('#hearts svg:not(.off)').length}
    })
    assert.equal(result.time,'00:04')
    const summary=stats(result.intervals)
    console.log(mode,summary,'rAF/s',1000/summary.mean,result.hp)
    assert.equal(result.hp,3)
    report.cases[mode]={summary,rafPerSecond:1000/summary.mean,...result}
    await p.click('#restart')
    await p.evaluate(()=>window.replay(7,[[0,'ArrowDown',true],[550,'ArrowDown',false],[600,'KeyP',true]]))
    await p.waitForFunction(()=>document.querySelector('#status').textContent==='已暂停')
    assert.equal(await p.innerText('#score'),'387')
    assert.equal(await p.innerText('#goal'),'1000')
    assert.equal(await p.innerText('#population'),'场上 2613')
    await p.click('[data-style=lure]')
    await p.click('#again')
    await p.click('#use')
    assert.match(await p.innerText('#use span'),/^诱敌中/)
    await p.evaluate(()=>{
      const keys=[]
      let tick=0
      for(const [code,n] of [['ArrowDown',110],['ArrowLeft',200],['ArrowUp',150],['ArrowRight',200],['ArrowDown',150]]){
        keys.push([tick*1000/120,code,true])
        tick+=n
        keys.push([tick*1000/120,code,false])
      }
      window.replay(7,keys)
    })
    await p.waitForFunction(()=>document.querySelector('#status').textContent==='已完成')
    assert.equal(await p.innerText('#score'),'1058')
    assert.equal(await p.innerText('#population'),'场上 1942')
    await p.click('#again')
    assert.equal(await p.innerText('#population'),'场上 3000')
  }
  await p.click('#mode')
  await p.waitForFunction(()=>location.hash==='' && !document.body.classList.contains('swarm'))
  assert.deepEqual(errors,[])
  fs.mkdirSync('measurements',{recursive:true})
  fs.writeFileSync('measurements/demo-live.json',JSON.stringify(report,null,2)+'\n')
  console.log('Swarm entry, full replay, pause, restart, win and mode switch passed')
}finally{await browser.close()}