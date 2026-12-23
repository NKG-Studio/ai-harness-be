import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=f=>JSON.parse(fs.readFileSync(f)),write=(f,x)=>fs.writeFileSync('proof1/'+f,JSON.stringify(x,null,1))
const refs=[0,1].map(i=>read('private/route'+i+'.json'))
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
const round=x=>Number.isFinite(x)?+x.toFixed(3):null
function stats(rows){
 const sorted=rows.slice().sort((a,b)=>a.ms-b.ms),n=rows.length
 const p=x=>round(sorted[Math.ceil(x*n)-1].ms)
 return {n,avg:round(mean(rows.map(r=>r.ms))),p50:p(.5),p95:p(.95),p99:p(.99),p999:p(.999),max:p(1),tick:sorted.at(-1).tick,ge12:rows.filter(s=>s.ms>=12).length,ge25:rows.filter(s=>s.ms>=25).length}
}
function validate(d,phase){
 const rows=d.samples,ref=refs[+(phase==='warm')]
 assert.equal(rows.length,840)
 rows.forEach(({tick,zone,stones,ms},t)=>{assert(t===tick&&ref[t].tick===tick&&zone===ref[t].zone&&stones===ref[t].stones&&ms>=0&&Number.isFinite(ms))})
 const details=[],diag=d.diag
 let windows=d.windows
 if(diag){
  const over=rows.filter(s=>s.ms>=diag.threshold).length
  assert.equal(diag.over,over);assert.equal(diag.events.length+diag.dropped,over)
  windows=diag.events.map(({trigger:tick,count,rows})=>({tick,frames:Array.from({length:count},(_,i)=>Object.fromEntries(diag.fields.map((key,j)=>[key,rows[i*diag.fields.length+j]])))}))
 }
 for(const {tick,frames} of windows||[]){
  const r=diag?8:16,lo=Math.max(0,tick-r)
  assert.equal(frames.length,Math.min(839,tick+r)-lo+1)
  for(const [j,f] of frames.entries()){
   assert.equal(f.tick,j+lo)
   for(const k of ['zone','stones','ms'])assert.equal(f[k],rows[f.tick][k])
   if(f.tick===tick)details.push(Object.fromEntries(Object.entries(f).map(([k,x])=>[k,typeof x==='number'?round(x):x])))
  }
 }
 return {n:rows.length,windows:windows?.length,dropped:d.dropped??diag?.dropped,details}
}
const groups={},audit={}
function add(group,f,d,phase){
 const check=validate(d,phase)
 audit[f+' '+phase]=check
 if(!groups[group])groups[group]=[]
 groups[group].push({f,d,phase})
}
for(const id of ['OMP','Codex']){
 const dir=id+'/r01/results/'
 for(const name of fs.readdirSync(dir)){
 if(!/^[a-zA-Z]+-\d+(-cold|-warm)?\.json$/.test(name)) continue
 const f=dir+name,raw=read(f)
 if(raw.cold){for(const phase of ['cold','warm'])add(id+'_'+raw.id+'-'+phase,f,raw[phase==='cold'?'cold':'replay'],phase)}
 else add(id+'_'+name.split('-')[0]+'-'+raw.pass,f,raw,raw.pass)
 }
}
function summarize(){
 const output={}
 for(const [g,cases] of Object.entries(groups)){
  const all=cases.flatMap(c=>c.d.samples)
  const runs=cases.map(({f,d,phase})=>{
   const s=d.samples
   return {f,...stats(s),requestAt:phase==='cold'?round(d.requestAt):null,startAt:phase==='cold'?round(d.startAt??d.first):null,drawAt:phase==='cold'?round(d.drawAt??d.firstDrawAt):null,endAt:phase==='cold'?round(d.startAt+mean(s.map(x=>x.ms))*840||d.end):null,entry:[0,120,240,360].map(t=>round(s[t].ms)),lag2:[2,122,242,362].map(t=>round(s[t].ms)),early:[60,180,300].map(t=>round(s[t].ms)),back:[480,600,720].map(t=>round(s[t].ms))}
  })
  const median={}
  for(const k of ['avg','p50','p95','p99','p999','max','ge12','ge25','requestAt','startAt','drawAt','endAt']){
   const a=runs.map(r=>r[k]).filter(Number.isFinite).sort((a,b)=>a-b)
   median[k]=round((a[Math.floor(a.length/2)]+a[Math.ceil(a.length/2)-1])/2)
  }
  const part=ticks=>stats(all.filter(r=>ticks.includes(r.tick)))
  output[g]={runs,median,pooled:stats(all),entry:part([120,240,360]),lag2:part([122,242,362]),early:part([60,180,300]),earlyLag2:part([62,182,302]),back:stats(all.filter(r=>r.tick>=480))}
 }
 return output
}
write('submitted.json',summarize());write('submitted-events.json',audit)
for(const k in groups)delete groups[k]
for(const k in audit)delete audit[k]
for(const name of fs.readdirSync('proof1').sort()){
 const m=name.match(/^(.+)-(\d)-(cold|warm)\.json$/)
 if(!m)continue
 const f='proof1/'+name,d=read(f)
 if(m[2]==='0'){validate(d,m[3]);continue}
 add(m[1]+'-'+m[3],f,d,m[3])
}
const results=summarize()
write('measurements.json',results);write('events.json',audit)
for(const [name,{median,pooled,entry,lag2,early}] of Object.entries(results))console.log(name,pooled.n,median.drawAt,median.endAt,pooled.p999,pooled.max,pooled.ge12,entry.avg,lag2.avg,early.avg)
