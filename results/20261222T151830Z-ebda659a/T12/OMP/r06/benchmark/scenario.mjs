import {populate} from '../school.mjs'

export function start(Dive, seed=42, count=3000, rules) {
  const game = new Dive(()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),rules)
  populate(game,count)
  return game
}

// No closed loop during sampling: every tick must include the whole school.
// Continuing this input for 60 more ticks exercises an actual capture.
export const path = [[1,0,60],[0,1,60],[-1,0,60],[0,-1,60]]
export function* commands(segments=path) {
  for (const [x,y,n] of segments) for(let i=0;i<n;i++) yield [x,y]
}
export function stats(samples) {
  const sorted=samples.slice().sort((a,b)=>a-b)
  const pct=p=>sorted[Math.ceil(p*sorted.length)-1]
  return {mean:samples.reduce((a,b)=>a+b,0)/samples.length,median:pct(.5),p95:pct(.95),max:sorted.at(-1)}
}
