import {run} from './local.mjs'
import {writeFileSync} from 'node:fs'
// Batch tiny measurements to exceed performance.now() resolution.
// No RAF or draw calls here. Includes recorder allocation and export per 840 ticks.
await run(async(page,url,chrome)=>{
  await page.goto(url+'/scene.mjs')
  const data=await page.evaluate(async()=>{
    const {recorder}=await import('/flight.mjs')
    const ids=new Map([[0,0],[1,1],[2,2],[3,3]])
    const batch=100
    let sum=0
    function measure(on,spikes){
      const start=performance.now()
      for(let j=0;j<batch;j++){
        const r=on?recorder():null
        for(let t=0;t<840;t++){
          const now=performance.now(), z=3-Math.abs(3-Math.floor(t/120))
          const a=r && performance.now()
          const miss=r && !ids.has(z)
          const b=r && performance.now()
          if(r)r.stage(t,z,70+z*40,now,miss,b-a,performance.now()-b,-1,0)
          const ms=spikes && t<480 && t%120<2?35:6
          if(r)r.finish(t,ms)
          sum+=now+ms
        }
        r?.export()
      }
      return (performance.now()-start)*1000/(batch*840)
    }
    const pairs=[]
    for(let i=-3;i<12;i++){
      for(const spikes of [false,true]){
        let off,on
        if(i%2){on=measure(true,spikes);off=measure(false,spikes)}
        else {off=measure(false,spikes);on=measure(true,spikes)}
        if(i>=0)pairs.push({spikes,off,on,deltaUs:on-off})
      }
    }
    return {batch,pairs,sum}
  })
  writeFileSync('results/cost.json',JSON.stringify({chrome,...data},null,2))
  for(const spike of [false,true]){
    const delta=data.pairs.filter(p=>p.spikes===spike).map(p=>p.deltaUs).sort((x,y)=>x-y)
    console.log(spike,(delta[5]+delta[6])/2)
  }
})
