import {run} from './local.mjs'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
await run(async(page,url,chrome)=>{
  await page.goto(url+'/scene.mjs')
  const frames=await page.evaluate(async()=>{
    const old=await import('/baseline/terrain.mjs')
    const now=await import('/terrain.mjs')
    const {draw}=await import('/scene.mjs')
    await now.prepare([0,1,2,3])
    const list=[]
    for(const tick of [0,59,119,120,239,240,359,360,479,480,600,720,839]){
      const zone=[0,1,2,3,2,1,0][Math.floor(tick/120)]
      const a=old.area(zone), b=now.area(zone)
      if(JSON.stringify(a.stones)!==JSON.stringify(b.stones))throw Error('stones')
      function render(terrain){
        const canvas=document.createElement('canvas')
        canvas.width=960;canvas.height=540
        const ctx=canvas.getContext('2d')
        draw(ctx,terrain,tick,tick===59?16:tick===479?524:270)
        return ctx.getImageData(0,0,960,540).data
      }
      const x=render(a),y=render(b)
      let different=0,max=0,sum=0
      for(let k=0;k<x.length;k+=4){
        let diff=0
        for(let i=k;i<k+4;i++){
          const delta=Math.abs(x[i]-y[i])
          sum+=delta;diff=Math.max(diff,delta)
        }
        if(diff)different++
        max=Math.max(max,diff)
      }
      list.push({tick,zone,different,max,sum})
    }
    return list
  })
  console.table(frames)
  writeFileSync('results/pixels.json',JSON.stringify({chrome,frames},null,2))
  assert(frames.every(f=>!f.different))
})
