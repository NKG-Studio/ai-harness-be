import {run} from './local.mjs'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
// Isolated functional check, excluded from timing runs.
await run(async(page,url,chrome)=>{
  await page.addInitScript(()=>{
    const arc=CanvasRenderingContext2D.prototype.arc
    CanvasRenderingContext2D.prototype.arc=function(x,y,...rest){
      window.lastY=y
      return arc.call(this,x,y,...rest)
    }
  })
  await page.goto(url)
  const values=[]
  async function check(target){
    await page.waitForFunction(y=>window.lastY===y,target,{timeout:10000})
    values.push(await page.evaluate(()=>[window.samples.length,window.lastY]))
  }
  await check(270)
  for (const [key,y] of [['ArrowUp',16],['ArrowDown',524]]){
    await page.keyboard.down(key)
    await check(y)
    await page.keyboard.up(key)
  }
  await page.locator('button:enabled').click()
  await check(270)
  assert(values[3][0]<values[2][0])
  console.log(values)
  writeFileSync('results/keys.json',JSON.stringify({chrome,values}))
})
