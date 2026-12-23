let seed=42
export const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
window.replay=(s,keys)=>{seed=s;let t=performance.now();for(let [ms,code,down] of keys)setTimeout(()=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code})),ms)}