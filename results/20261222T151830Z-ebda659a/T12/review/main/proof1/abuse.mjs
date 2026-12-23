import fs from 'node:fs'
for(let id of ['Codex','OMP']){
const a=id==='Codex',out=[]
for(let r of [5,6]){
const base='../work1/'+id+'/r0'+r+'/',api=await import(base+'game.mjs'),{populate}=await import(base+(a?'swarm':'school')+'.mjs')
for(let seed of [42,472,1,2,3,4,5,6,7,8]){
let s=seed,random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
let g=a?api.initial():new api.Dive(random,api.SWARM)
if(a)populate(g,random);else populate(g)
const keys=new Set(),ev=JSON.parse(fs.readFileSync('private/replay.json')).loop.slice(),hz=a?120:60
for(let i=0;i<11.25*hz;i++){
while(ev.length&&ev[0][0]*hz<=i*1000){let [,k,d]=ev.shift();if(d)keys.add(k);else keys.delete(k)}
const x=keys.has('ArrowRight')-keys.has('ArrowLeft'),y=keys.has('ArrowDown')-keys.has('ArrowUp')
if(a)api.step(g,x,y,random);else {g.step(x,y);g.events.length=0}
if(['lost','won'].includes(g.phase??g.state))break
}
out.push({r,seed,state:g.phase??g.state,ticks:g.ticks,score:g.score??g.caught,hp:g.hp??g.hull})
}}
fs.writeFileSync('proof1/'+id+'/abuse.json',JSON.stringify(out,null,2))
console.log(id,out.map(g=>g.state[0]+g.score).join(' '))
}
