import {build,update,query} from './index.mjs'
export function data(kind,n,seed=2026){
 let rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let units=Array.from({length:n},(_,id)=>{
 let d=kind==='dense'&&id<n/10?1:kind==='group'?80:10000,c=d===1?5000:d===80?100+(id%17)*500:0
 return {id,x:c+rand()*d,y:c+rand()*d,team:id%2,alive:true,r:5+rand()*95}})
 let frames=Array.from({length:24},(_,f)=>Array.from({length:Math.floor(.3*n)},(_,i)=>{
 let u=units[(i+f*997)%n];return {...u,x:i===0?10:Math.min(9999.99,u.x+rand()),y:i===0?10:Math.min(9999.99,u.y+rand()),alive:i!==1}}))
 return {units,frames}}
if(process.argv[1]?.endsWith('driver.mjs'))for(let k of ['uniform','group','dense']){
 let {units,frames}=data(k,100000),t=performance.now(),idx=build(units),b=performance.now()-t,raw=[],sum=0
 for(let [f,changes] of frames.entries()){
 let x=performance.now();for(let u of changes)units[u.id]=u
 update(idx,changes);let y=performance.now()
 for(let i=f%12;i<units.length;i+=12)if(units[i].alive)for(let id of query(idx,units[i]))sum+=id
 let z=performance.now();raw.push([y-x,z-y,z-x])}
 console.log(JSON.stringify({k,b,raw,sum,maxRSS:process.resourceUsage().maxRSS}))}