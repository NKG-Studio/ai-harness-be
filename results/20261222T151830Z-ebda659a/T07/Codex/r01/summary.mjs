import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const sets=new Map(), table=[], incidents=[]
const round=x=>Number.isFinite(x)?+x.toFixed(3):''
function stats(group,rows,info={}){
  const sorted=rows.slice().sort((a,b)=>a.ms-b.ms)
  const n=rows.length, peak=sorted.at(-1)
  const p=q=>round(sorted[Math.ceil(q*n)-1].ms)
  table.push({group,n,mean:round(rows.reduce((x,y)=>x+y.ms,0)/n),p95:p(.95),p99:p(.99),
    p999:p(.999),max:p(1),run:peak.run,tick:peak.tick,zone:peak.zone,
    over8_33:rows.filter(x=>x.ms>1000/120).length,ge12:rows.filter(x=>x.ms>=12).length,
    ge25:rows.filter(x=>x.ms>=25).length,ready:round(info.ready),first:round(info.first),end:round(info.end)})
}
for(const file of readdirSync('results').sort()){
  if(!/-(cold|warm)\.json$/.test(file))continue
  const d=JSON.parse(readFileSync('results/'+file))
  const run=d.name, group=run.replace(/-\d+$/,'')+'-'+d.pass
  const rows=d.samples.map(s=>({...s,run}))
  assert.equal(rows.length,840)
  stats(run+'-'+d.pass,rows,d.pass==='cold'?d:{})
  if(!sets.has(group))sets.set(group,[])
  sets.get(group).push(...rows)
  const diag=d.diag
  if(!diag)continue
  assert.equal(diag.over,rows.filter(x=>x.ms>=diag.threshold).length)
  assert.equal(diag.events.length+diag.dropped,diag.over)
  for(const {trigger,count,rows:flat} of diag.events){
    const packed=Object.values(flat)
    const w=diag.fields.length
    assert.equal(count,Math.min(839,trigger+8)-Math.max(0,trigger-8)+1)
    for(let j=0;j<count;j++){
      const r=Object.fromEntries(diag.fields.map((key,i)=>[key,packed[j*w+i]]))
      assert.equal(r.tick,Math.max(0,trigger-8)+j)
      assert.equal(r.ms,rows[r.tick].ms)
      if(r.tick===trigger) incidents.push({run,pass:d.pass,...Object.fromEntries(Object.entries(r).map(([k,v])=>[k,round(v)]))})
    }
  }
}
const cut=table.length
for(const [group,rows] of sets){
  stats(group,rows)
  if(group.endsWith('cold')){
    stats(group+'-return',rows.filter(r=>r.tick>=480))
    stats(group+'-entry',rows.filter(r=>[120,240,360].includes(r.tick)))
    stats(group+'-lag2',rows.filter(r=>[122,242,362].includes(r.tick)))
    stats(group+'-earlyLag2',rows.filter(r=>[62,182,302].includes(r.tick)))
    stats(group+'-early',rows.filter(r=>[60,180,300].includes(r.tick)))
  }
}
function csv(name,rows){
  if(rows.length)writeFileSync('results/'+name+'.csv',[Object.keys(rows[0]),...rows.map(Object.values)].map(a=>a.join(',')).join('\n')+'\n')
}
csv('summary',table)
csv('incidents',incidents)
console.log(readFileSync('results/summary.csv','utf8').split('\n').filter((s,i)=>!i || i>cut && !/entry|lag2|early|return/.test(s)).join('\n'))
