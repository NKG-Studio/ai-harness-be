const key=process.argv[2]
const {data}=await import('../trial/'+key+'/driver.mjs')
const {build,update,query}=await import('../trial/'+key+'/index.mjs')
const {units,frames}=data('uniform',100000)
for(let id=90000;id<100000;id++)Object.assign(units[id],{x:5000,y:5000})
const start=performance.now(),idx=build(units),b=performance.now()-start,raw=[]
let sum=0,correct=0
for(const [f,changes] of frames.entries()){
 const a=performance.now()
 for(const v of changes)units[v.id]=v
 update(idx,changes)
 const m=performance.now()
 for(let i=f%12;i<100000;i+=12)if(units[i].alive){
  const out=query(idx,units[i])
  for(const id of out)sum+=id
  if(i>=90000){
   if(out.length!==5)throw Error('length')
   for(let j=0;j<5;j++)if(out[j]!==90001-i%2+j*2)throw Error('order')
   correct++
  }
 }
 const z=performance.now()
 raw.push([m-a,z-m,z-a])
}
console.log(JSON.stringify({k:'pile',b,raw,sum,correct,maxRSS:process.resourceUsage().maxRSS}))
