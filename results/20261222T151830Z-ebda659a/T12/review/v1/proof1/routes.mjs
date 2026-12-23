import fs from 'node:fs'
const paths={
 lap:[['D',1.5],['L',3.1],['U',2.5],['R',4.5],['D',2.5],['L',4.5],['U',2.5],['R',4.5],['D',2.5],['L',4.5]],
 corner:[['D',1.5],['L',3.1],...Array(10).fill([['U',1],['R',1],['D',1],['L',1]]).flat()],
 square:Array(12).fill([['R',1],['D',1],['L',1],['U',1]]).flat(),
 short:Array(14).fill([['R',.7],['D',.7],['L',.7],['U',.7]]).flat()
}
const results={}
for(let n of [1,2,5,6])for(let side of ['L','R']){
const mod=await import('../work1/'+side+'/r0'+n+'/game.mjs'),left=side==='L'
let runs=results[side+n]={}
for(let [name,path] of Object.entries(paths)){
const trials=runs[name]=[]
for(let seed of [472,42,1,7,19,73,101,256,999,2026]){
let s=seed, rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
const g=left?new mod.Dive(rand):mod.initial()
for(let [dir,sec] of path){
const [x,y]={R:[1,0],L:[-1,0],D:[0,1],U:[0,-1]}[dir]
for(let i=0;i<Math.round(sec*(left?60:120));i++)left?g.step(x,y):mod.step(g,x,y,rand)
}
trials.push({seed,phase:g.state??g.phase,score:g.caught??g.score,health:g.hull??g.hp,warnings:g.events?.filter(e=>e.type==='warning').length})
}
console.log(side+n,name,'avg',trials.reduce((t,g)=>t+g.score,0)/10,'wins',trials.filter(g=>g.phase==='won').length,'seed472',trials[0].score,trials[0].warnings??'')
}}
fs.writeFileSync('proof1/routes.json',JSON.stringify({paths,results},null,2))
