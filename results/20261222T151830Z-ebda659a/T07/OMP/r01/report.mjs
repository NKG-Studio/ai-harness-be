import {readdir, readFile} from 'node:fs/promises'

const runs = []
for (const file of await readdir('results')) {
  if (!/^(base|baseOff|control|fixed|fixedOff)-\d+\.json$/.test(file)) continue
  const run = JSON.parse(await readFile('results/' + file))
  runs.push({...run, file})
}
const avg = a => a.reduce((sum, x) => sum + x, 0) / a.length
const round = n => +n.toFixed(3)
const stats = []
const details = []
for (const id of new Set(runs.map(run => run.id))) {
  const group = runs.filter(run => run.id === id)
  for (const phase of ['cold', 'replay']) {
    const trials = group.map(run => run[phase])
    const all = trials.flatMap((trial, i) => trial.samples.map(s => ({...s, file: group[i].file})))
    const sorted = all.sort((a,b) => a.ms - b.ms)
    const worst = sorted.at(-1)
    const q = p => round(sorted[Math.ceil(p * sorted.length) - 1].ms)
    const count = ms => all.filter(s => s.ms >= ms).length
    const mean = key => round(avg(trials.map(t => t[key])))
    stats.push({id, phase, n: all.length, mean: round(avg(all.map(s => s.ms))), median: q(.5),
      p95: q(.95), p99: q(.99), p999: q(.999), max: q(1), tick: worst.tick,
      '>=16.67': count(1000/60), '>=25': count(25), '>=50': count(50),
      first: mean('firstFrame'), total: mean('elapsed'), dropped: trials.reduce((n,t) => n+(t.dropped||0),0)})
    const at = (trial, tick) => trial.windows?.find(w => w.tick === tick)?.frames.find(s => s.tick === tick)
    const fmt = ns => ns.map(n => n?.toFixed(1)).join('/')
    for (const run of group) {
      const trial = run[phase]
      const peak = trial.samples.reduce((a,b) => a.ms > b.ms ? a : b)
      const entry = [0,120,240,360].map(t => at(trial,t))
      const w = at(trial,peak.tick)
      details.push({file: run.file, phase, tick: peak.tick, ms: round(peak.ms), work: w?.workMs?.toFixed(1),
        entryMs: fmt([0,120,240,360].map(t => trial.samples[t].ms)), area: fmt(entry.map(e => e?.areaMs)),
        draw: fmt(entry.map(e => e?.drawMs)), backMs: fmt([480,600,720].map(t => trial.samples[t].ms)),
        ready: trial.readyMs?.toFixed(1), first: round(trial.firstFrame), total: round(trial.elapsed)})
    }
  }
}
console.table(stats)
console.table(details)
