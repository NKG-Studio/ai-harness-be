import {run} from './local.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const paths = {
  base:'/baseline/index.html', before:'/measured.html', old:'/measured.html?diag',
  shift:'/shift.html?diag', fixed:'/', trace:'/?diag'
}
const order=process.argv.slice(2)
if(!order.length) order.push('before-1','fixed-1','trace-1','old-3','shift-3','shift-4','old-4','trace-2','fixed-2','before-2')
await run(async(page,url,chrome)=>{
  // Only intervention: request the next terrain 60 ticks early, no draw changes.
  const html=readFileSync('measured.html','utf8').replace('// experiment hook',`
      if (tick % 120 === 60 && tick < 360) {
        prepZone = zone+1
        area(prepZone)
        prepMs = performance.now()-before
      }`)
  await page.route(url+'/shift.html*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}))
  for(const name of order){
    const mode=name.replace(/-\d+$/,'')
    assert(Object.hasOwn(paths,mode) && /^[a-z]+(-\d+)?$/.test(name))
    await page.goto(url+paths[mode])
    for(const pass of ['cold','warm']){
      if(pass==='warm') await page.evaluate(()=>document.querySelector('button').click())
      await page.waitForFunction(()=>!document.querySelector('button').disabled,null,{polling:250,timeout:90000})
      const data=await page.evaluate(()=>({samples:window.samples,diag:window.diag,
        ready:window.ready,first:window.first,end:window.end}))
      assert.equal(data.samples.length,840)
      data.samples.forEach(({tick,zone,stones,ms},i)=>{
        assert(tick===i && zone===3-Math.abs(3-Math.floor(i/120)) && stones===70+40*zone && ms>0)
      })
      writeFileSync('results/'+name+'-'+pass+'.json',JSON.stringify({chrome,name,pass,...data}))
      console.log(name,pass,data.first,data.samples.reduce((a,b)=>a.ms>b.ms?a:b))
    }
  }
})
