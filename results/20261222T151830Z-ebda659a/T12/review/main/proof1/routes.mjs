import fs from 'node:fs'
for(const id of ['Codex','OMP']){
const a=id==='Codex',results=[]
for(let r=1;r<=6;r++){
const api=await import('../work1/'+id+'/r0'+r+'/game.mjs')
function play(seed,commands){
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),g=a?api.initial():new api.Dive(random)
let warnings=0
for(const [x,y,n] of commands)for(let i=0;i<n;i++){
if(a)api.step(g,x,y,random)
else{g.step(x,y);warnings+=g.events.filter(e=>e.type==='warning').length;g.events.length=0}
if(['lost','won'].includes(g.phase??g.state))return end()
}
return end()
function end(){return {state:g.phase??g.state,score:g.score??g.caught,hp:g.hp??g.hull,ticks:g.ticks,warnings}}
}
const repeat=c=>Array(10).fill(c).flat(),w=r===6?280:260
const normal=a?[[0,1,120],...repeat([[-1,0,w],[0,-1,160],[1,0,w],[0,1,160]])]:repeat([[-1,0,55],[0,-1,65],[1,0,55],[0,1,65]])
const edge=a?[[0,1,120],[1,0,200],...repeat([[0,-1,280],[-1,0,500],[0,1,280],[1,0,500]])]:[[0,-1,73],[-1,0,134],...repeat([[1,0,85],[0,1,70],[-1,0,85],[0,-1,70]])]
const row={r,normal,edge}
for(let [key,c] of Object.entries({standard:normal,coast:edge})){
let games=[42,472,1,2,3,4,5,6,7,8].map(seed=>({seed,...play(seed,c)}))
row[key]={games,wins:games.filter(g=>g.state==='won').length,avg:games.reduce((x,y)=>x+y.score,0)/10}
}
results.push(row)
console.log(id,r,row.standard.wins,row.standard.avg,row.coast.wins,row.coast.avg,row.coast.games[0].warnings)
}
fs.writeFileSync('proof1/'+id+'/routes.json',JSON.stringify(results,null,2))
}
