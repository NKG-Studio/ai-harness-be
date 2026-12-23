import { execFileSync } from 'node:child_process'
import { cpus, release } from 'node:os'
import { fileURLToPath } from 'node:url'

// Keep driver timing and process high-water marks independent of this reporter.
const driver = fileURLToPath(new URL('./driver.mjs', import.meta.url))
const lines = execFileSync(process.execPath, [driver], { encoding: 'utf8' })
const rows = lines.trim().split(/\r?\n/).map(line => JSON.parse(line))
function stats(raw, column) {
  const sorted = raw.map(row => row[column]).sort((a, b) => a - b)
  const rank = p => sorted[Math.ceil(p * sorted.length) - 1]
  return { p50: rank(.5), p95: rank(.95), p99: rank(.99), max: rank(1) }
}
const cpu = cpus()
console.log(JSON.stringify({
  env: { node: process.version, os: process.platform, release: release(), arch: process.arch,
    cpu: cpu[0].model, logicalCPUs: cpu.length },
  units: 100000, seed: 2026, frameBudgetMs: 1000 / 60,
  percentile: 'nearest rank, per scene, all frames including cold start',
  runs: rows.map(({ k, b, raw, sum, maxRSS }) => ({
    kind: k, buildMs: b, maintenanceMs: stats(raw, 0), queryMs: stats(raw, 1),
    totalMs: stats(raw, 2), overBudget: raw.filter(r => r[2] > 1000 / 60).length,
    processPeakKiB: maxRSS, sum, rawMs: raw
  }))
}, null, 2))
