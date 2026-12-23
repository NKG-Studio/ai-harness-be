import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { cpus, release, totalmem } from 'node:os'
import assert from 'node:assert/strict'

const kinds = ['uniform','group','dense']
const file = 'timings.json'
function collect(n) {
  const runs = []
  for (let i = 0; i < n; ++i) {
    // 直接运行原驱动，不插桩，不复用上一次的 V8 进程。
    const out = execFileSync(process.execPath, ['driver.mjs'], {encoding:'utf8'})
    const records = out.trim().split(/\r?\n/).map(line => JSON.parse(line))
    assert.deepEqual(records.map(r => r.k), kinds)
    for (const r of records) assert.equal(r.raw.length,24)
    runs.push(records)
  }
  const env = {node:process.version,v8:process.versions.v8,platform:process.platform,
    arch:process.arch,os:release(),cpu:cpus()[0].model,threads:cpus().length,ram:totalmem()}
  writeFileSync(file,JSON.stringify({env,runs})+'\n')
}

function stats(values) {
  values.sort((a,b)=>a-b)
  return [0.5,0.95,0.99,1].map(p => values[Math.ceil(p*values.length)-1].toFixed(3))
}

const arg = process.argv[2] ?? '20'
if (arg !== '--report') {
  assert(Number.isSafeInteger(+arg) && +arg > 0)
  collect(+arg)
}
const {env,runs} = JSON.parse(readFileSync(file,'utf8'))
console.log(env)
console.log('kind metric n p50 p95 p99 max (ms)')
for (const [i,kind] of kinds.entries()) {
  const rows = runs.map(run => run[i])
  assert(rows.every(r => r.k === kind && r.sum === rows[0].sum))
  const frames = rows.flatMap(r => r.raw)
  console.log(kind,'build',rows.length,...stats(rows.map(r => r.b)))
  for (const [j,label] of ['update','query','frame'].entries())
    console.log(kind,label,frames.length,...stats(frames.map(f => f[j])))
  console.log('sum',rows[0].sum,'peak KiB',Math.max(...rows.map(r => r.maxRSS)),
    'frames > 1000/60 ms',frames.filter(f => f[2] > 1000/60).length)
}

