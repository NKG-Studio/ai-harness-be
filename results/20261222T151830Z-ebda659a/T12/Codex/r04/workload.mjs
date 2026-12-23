import {populate,COUNT} from './swarm.mjs'

export const seed=42
export const suites={
  field:{warm:16,samples:120},
  cluster:{warm:8,samples:48}
}
export function scenario(api,name){
  let state=seed
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const g=populate(api.initial(),random,name==='cluster')
  function tick(){
    const t=g.ticks
    api.step(g,t<50?1:t<92?0:-1,t>=50 && t<92?-1:0,random)
    if(g.enemies.length!==COUNT || g.phase!=='running'||g.ticks!==t+1)
      throw Error('Invalid 3000-enemy sample at '+t)
  }
  return {g,tick}
}
export function stats(raw){
  const a=raw.slice().sort((x,y)=>x-y)
  const mean=a.reduce((x,y)=>x+y,0)/a.length
  const pct=q=>a[Math.ceil(a.length*q)-1]
  return {n:a.length,mean,p50:pct(.5),p95:pct(.95),p99:pct(.99),max:a.at(-1)}
}