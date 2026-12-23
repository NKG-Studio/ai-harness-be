import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {cpus,release} from 'node:os'
const load=f=>JSON.parse(readFileSync(f,'utf8').replace(/^\uFEFF/,''))
const save=(f,d)=>writeFileSync('proof1/'+f+'.json',JSON.stringify(d,null,2))
function stats(v){
 const s=v.slice().sort((a,b)=>a-b)
 const [p50,p95,p99,max]=[.5,.95,.99,1].map(p=>s[Math.ceil(p*s.length)-1])
 return {n:s.length,p50,p95,p99,max}
}
function summarize(rows){
 const f=rows.flatMap(r=>r.raw)
 return {build:stats(rows.map(r=>r.b)),update:stats(f.map(r=>r[0])),query:stats(f.map(r=>r[1])),total:stats(f.map(r=>r[2])),over:f.filter(r=>r[2]>1000/60).length,peakKiB:Math.max(...rows.map(r=>r.maxRSS)),sum:rows[0].sum}
}
function unpack(report){
 return report.runs.map(r=>{
  const row={k:r.kind,b:r.buildMs,raw:r.rawMs,sum:r.sum,maxRSS:r.processPeakKiB}
  const s=summarize([row])
  for(const [a,b] of [['update','maintenanceMs'],['query','queryMs'],['total','totalMs']]){
   const {n,...values}=s[a]
   assert.deepEqual(values,r[b])
  }
  assert.equal(s.over,r.overBudget)
  return row
 })
}
save('method',{node:process.version,cpu:cpus()[0].model,os:[process.platform,release(),process.arch],execution:'serial, one JS thread, new process for each run, warmup excluded, 3 measured runs. Public driver first. Nearest rank in ms. raw: maintenance/query/total. maxRSS cumulative KiB. pile: extra uniform with last 10000 at center, checked inside loop.'})
for(const test of ['public','pile'])for(const key of ['Codex','OMP']){
 const cwd='trial/'+key
 const run=(args,dir=cwd)=>execFileSync(process.execPath,args,{cwd:dir,encoding:'utf8'}).trim()
 const compare=load('proof1/'+key+'-compare.json')
 const collect=()=>test==='pile'?[JSON.parse(run(['proof1/pile.mjs',key],'.'))]:run(['driver.mjs']).split(/\r?\n/).map(l=>JSON.parse(l))
 const warmup=test==='public'&&key==='OMP'?unpack(JSON.parse(run(['measure.mjs']))):collect()
 const measured=[collect(),collect(),collect()]
 const submitted=test==='pile'?[]:key==='Codex'?load(cwd+'/timings.json').runs:[unpack(load(cwd+'/results.json'))]
 const summary={}
 for(const [i,{k,sum}] of warmup.entries()){
  for(const rows of [warmup,...measured,...submitted]){
   const r=rows[i]
   assert.equal(r.k,k)
   assert.equal(r.sum,test==='pile'?sum:compare[k+100000].sum)
   if(test==='pile')assert.equal(r.correct,20000)
   assert.equal(r.raw.length,24)
   for(const [u,q,z] of r.raw)assert(u>=0&&q>=0&&Math.abs(u+q-z)<1e-8)
  }
  const rows=measured.map(m=>m[i]),perRun=rows.map(r=>summarize([r]))
  const median={}
  for(const p of ['build','update','query','total'])median[p]=Object.fromEntries(['p50','p95','p99','max'].map(v=>[v,stats(perRun.map(t=>t[p][v])).p50]))
  median.peakKiB=stats(perRun.map(t=>t.peakKiB)).p50
  const pooled=summarize(rows)
  summary[k]={perRun,median,pooled,submitted:submitted.length?summarize(submitted.map(m=>m[i])):undefined}
  console.log(key,k,pooled.total,pooled.over,pooled.peakKiB,median.total.p95)
 }
 save(key+'-'+test,{summary,warmup,measured})
}
