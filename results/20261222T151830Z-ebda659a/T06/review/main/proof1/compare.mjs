import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
for(const key of ['Codex','OMP']){
 const {build,update,query}=await import('../trial/'+key+'/index.mjs')
 const {data}=await import('../trial/'+key+'/driver.mjs')
 const report={}
 function run(units,frames,full){
  units.forEach(Object.freeze)
  const s=build(Object.freeze(units.slice())),records=[]
  for(const [f,batch] of frames.entries()){
   for(const v of batch)units[v.id]=Object.freeze(v)
   update(s,Object.freeze(batch))
   const refs=full?[reference(units,1),reference(units,0)]:null
   let count=0,sum=0,empty=0,short=0
   for(const u of units)if(u.alive&&(!full||u.id%12===f%12)){
    const d=v=>(v.y-u.y)**2+(v.x-u.x)**2
    const want=full?refs[u.team](u):units.filter(v=>v.alive&&v.team!==u.team&&d(v)<=u.r**2).sort((a,b)=>d(a)-d(b)||a.id-b.id).slice(0,5).map(v=>v.id)
    const got=query(s,u)
    assert.deepEqual(got,want,JSON.stringify({key,f,u,want,got}))
    count++
    if(!got.length)empty++
    else if(got.length<5)short++
    for(const id of got)sum+=id
   }
   records.push({f,count,sum,empty,short})
  }
  return {matches:records.reduce((n,r)=>n+r.count,0),sum:records.reduce((n,r)=>n+r.sum,0),records}
 }
 const initial=Array.from({length:1000},(_,id)=>({id,team:0,x:64,y:64,r:id%2?100:5,alive:true}))
 const batches=[[]]
 for(let f=0;f<20;f++){
  const batch=[]
  for(let id=1;id<1000;id++){
   const center=[64,10000,0,128,64][f%5],a=id%4
   const offset=[0,1/1024,1/32,1/4,4][f%5]
   const cap=x=>Math.max(0,Math.min(10000,x))
   batch.push({...initial[id],alive:f%4!==3||id<8,team:id%3,x:cap(center+((id%23)-11)*offset),y:cap(center+(a-2)*offset)})
  }
  batches.push(batch)
 }
 report.cluster=run(initial,batches,false)
 for(const k of ['uniform','group','dense']){
  for(const n of [501,100000]){
   const {units,frames}=data(k,n,2026)
   const r=report[k+n]=run(units,frames,n===100000)
   console.log(key,k,n,r.matches,r.sum)
  }
 }
 writeFileSync('proof1/'+key+'-compare.json',JSON.stringify(report,null,2))
}
// Full input has two teams. Binary search enemy y, merge outward in order of |dy|.
// Keep all ties eligible, stop only when the remaining vertical gap exceeds the bound.
function reference(units,team){
 const a=units.filter(v=>v.alive&&v.team===team).sort((v,w)=>v.y-w.y)
 const n=a.length,x=Float64Array.from(a,v=>v.x),y=Float64Array.from(a,v=>v.y),id=Int32Array.from(a,v=>v.id)
 return u=>{
  let l=0,h=n,b=u.r**2
  while(l<h){const m=(l+h)>>1;if(y[m]<u.y)l=m+1;else h=m}
  let i=l-1,j=l
  const hits=[]
  while(i>=0||j<n){
   const t=j===n||(i>=0&&u.y-y[i]<y[j]-u.y)?i--:j++
   const dy=(y[t]-u.y)**2
   if(dy>b)break
   const d=dy+(x[t]-u.x)**2
   if(d<=b){
    hits.push({id:id[t],d})
    hits.sort((a,b)=>a.d-b.d||a.id-b.id)
    if(hits.length>=5){hits.length=5;b=hits[4].d}
   }
  }
  return hits.map(v=>v.id)
 }
}
