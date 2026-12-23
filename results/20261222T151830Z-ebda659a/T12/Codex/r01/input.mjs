let seed=42
export const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export function resetSeed(s){ seed=s>>>0 }

// Dispatch the original millisecond event format on simulation ticks so a
// delayed render frame cannot change the order of movement and intersections.
let events=[], tick=0, cursor=0
export function cancelReplay(){ events=[] }
export function replayTick(dt){
  while(cursor<events.length && events[cursor][0]<=tick*dt*1000+1e-8){
    const [,code,down]=events[cursor++]
    window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code}))
  }
  tick++
}
window.replay=(s,keys)=>{
  resetSeed(s)
  events=keys.slice().sort((a,b)=>a[0]-b[0])
  tick=cursor=0
  window.dispatchEvent(new CustomEvent('replaystart',{detail:s}))
}