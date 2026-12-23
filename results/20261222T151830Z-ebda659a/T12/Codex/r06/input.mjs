let seed=42
export const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export function resetSeed(s){seed=s>>>0}

// Consume events once, including references to the caller's key arrays.
// A simulated pause does not stop the input clock (replays can unpause).
let events=[], tick=0, cursor=0
export function cancelReplay(){
  events=[]
  tick=cursor=0
}
export function replayTick(dt){
  if(!events.length)return
  const due=tick++*dt*1000+1e-8
  while(cursor<events.length && events[cursor][0]<=due){
    const [,code,down]=events[cursor]
    events[cursor++]=null
    window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code}))
  }
  if(cursor===events.length)cancelReplay()
}
window.replay=(s,keys)=>{
  resetSeed(s)
  events=keys.slice().sort((a,b)=>a[0]-b[0])
  tick=cursor=0
  window.dispatchEvent(new CustomEvent('replaystart',{detail:s}))
}