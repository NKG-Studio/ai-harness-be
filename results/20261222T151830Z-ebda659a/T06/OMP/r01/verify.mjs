import assert from 'node:assert/strict'
import { data } from './driver.mjs'
import { build, update, query } from './index.mjs'

// Independent baseline: no grid, no incremental top-k, no shared state.
function naive(units, u) {
  if (!u.alive) return []
  const hits = []
  for (const v of units) {
    if (!v.alive || v.team === u.team || v.id === u.id) continue
    const dist2 = (u.x - v.x) ** 2 + (u.y - v.y) ** 2
    if (dist2 <= u.r ** 2) hits.push({ id: v.id, dist2 })
  }
  hits.sort((a, b) => a.dist2 - b.dist2 || a.id - b.id)
  return hits.slice(0, 5).map(v => v.id)
}

let checked = 0
function compare(idx, units, u, label) {
  const got = query(idx, u)
  assert.deepStrictEqual(got, naive(units, u), `${label}, id ${u.id}: got [${got}]`)
  checked++
  return got
}

for (const kind of ['uniform', 'group', 'dense']) {
  for (const seed of [2026, 117]) {
    const { units, frames } = data(kind, 1200, seed)
    units.forEach(Object.freeze)
    const idx = build(units)
    const before = checked
    for (const [frame, changes] of frames.entries()) {
      for (const u of changes) units[u.id] = Object.freeze(u)
      update(idx, changes)
      for (let i = frame % 12; i < units.length; i += 12) {
        if (units[i].alive) compare(idx, units, units[i], `${kind} ${seed} frame ${frame}`)
      }
    }
    console.log(`${kind} seed=${seed}: ${checked - before} matching queries`)
  }
}

function unit(id, x, y, team = 1, alive = true, r = 5) {
  return { id, x, y, team, alive, r }
}

// More than five equidistant enemies, on opposite sides of cell boundaries.
const center = unit(99, 64, 64, 0)
const ties = [center, unit(81, 61, 60), unit(24, 59, 64), unit(16, 61, 68),
  unit(9, 64, 59), unit(7, 67, 60), unit(2, 69, 64), unit(3, 64, 69, 2),
  unit(1, 64, 64, 0), unit(0, 64, 64, 1, false), unit(4, 69.00000000001, 64)]
const index = build(ties)
const first = compare(index, ties, center, 'closed disk')
assert.deepStrictEqual(first, [2, 3, 7, 9, 16])
const changes = [unit(0, 64, 64), unit(1, 64, 64), unit(2, 0, 0), unit(2, 500, 500),
  unit(3, 64, 69, 2, false), unit(9, 64, 59, 0)]
for (const u of changes) ties[ties.findIndex(v => v.id === u.id)] = u
update(index, changes)
for (const u of ties) compare(index, ties, u, 'team, death, revival, teleport')
assert.deepStrictEqual(first, [2, 3, 7, 9, 16])

const corners = [unit(0, 0, 0, 0, true, 100), unit(1, 60, 80), unit(2, 100, 0),
  unit(3, 10000, 10000, 0, true, 100), unit(4, 10000, 9900), unit(5, 9999, 9999)]
const edges = build(corners)
for (const u of corners) compare(edges, corners, u, 'map boundary')

// Force every level to split, collapse after removals, then split at a new location.
const cluster = Array.from({ length: 10000 }, (_, i) => unit(i, 5000, 5000, i % 2))
const dense = build(cluster)
for (const i of [0, 9999]) compare(dense, cluster, cluster[i], 'coincident 10000')
for (const count of [8, 0, 256, 7, 1024]) {
  const batch = []
  for (let i = 0; i < cluster.length; i++) {
    if (i >= count && !cluster[i].alive) continue
    const u = unit(i, 128 + (i % 17) / 512, 128 - (i % 13) / 128, i % 3, i < count)
    cluster[i] = u
    batch.push(u)
  }
  update(dense, batch)
  for (let i = 0; i < count; i++) compare(dense, cluster, cluster[i], `cluster ${count}`)
  compare(dense, cluster, unit(-1, 5000, 5000, 0), 'old location')
  compare(dense, cluster, unit(-1, 128, 128, 0), 'new location')
}
console.log(`PASS: ${checked} queries, exact ordered IDs`)
