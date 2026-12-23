import assert from 'node:assert/strict'
import { naive } from './naive.mjs'
import { data } from './driver.mjs'
import { build, update, query } from './index.mjs'

function order(a, b) {
  return a.d - b.d || a.id - b.id
}

// 独立的整帧参考实现。按 x 排序，分别向左和向右扫描。
// 只用横向距离作下界，等距时继续。与被测实现不共享状态或几何代码。
function reference(units) {
  const line = units.filter(v => v.alive).sort((a,b) => a.x-b.x)
  return u => {
    let l = 0, h = line.length
    while (l < h) {
      const m = (l+h) >>> 1
      if (line[m].x < u.x) l = m+1
      else h = m
    }
    const hits = []
    let limit = u.r**2
    for (const step of [-1, 1]) {
      for (let j = step < 0 ? l-1 : l; j >= 0 && j < line.length; j += step) {
        const v = line[j]
        const dx2 = (v.x-u.x)**2
        if (dx2 > limit) break
        if (u.team === v.team) continue
        const d = dx2 + (v.y-u.y)**2
        if (d <= limit) {
          hits.push({d, id:v.id})
          if (hits.length >= 5) {
            hits.sort(order)
            hits.length = 5
            limit = hits[4].d
          }
        }
      }
    }
    return hits.sort(order).map(v => v.id)
  }
}

function check(actual, expected, label, frame, u) {
  if (!Array.isArray(actual) || actual.length !== expected.length ||
      expected.some((id, k) => id !== actual[k])) {
    assert.deepEqual(actual, expected, label+' frame='+frame+' id='+u.id)
  }
}

function replay(kind, n, seed, full) {
  const {units, frames} = data(kind, n, seed)
  const label = [kind,n,seed].join('/')
  if (!full) units.forEach(Object.freeze)
  const idx = build(units)
  let queries = 0, sum = 0
  for (const [f, changes] of frames.entries()) {
    if (!full) changes.forEach(Object.freeze)
    for (const v of changes) units[v.id] = v
    update(idx, changes)
    const ref = reference(units)
    for (let i = f%12; i < n; i += 12) {
      const u = units[i]
      if (!u.alive) continue
      const expected = full ? ref(u) : naive(units,u)
      if (!full) check(ref(u), expected, label+' reference',f,u)
      const result = query(idx,u)
      check(result, expected, label,f,u)
      queries++
      for (const id of result) sum += id
    }
  }
  console.log(label, {queries, sum})
}

function edges() {
  const unit = (id,x,y,team=1,alive=true,r=5) => Object.freeze({id,x,y,team,alive,r})
  const me = unit(501,32,32,0)
  const units = [me, unit(0,32,32,0),unit(1,32,32,1,false),
    unit(9,35,36),unit(14,32,27),unit(10,29,28),unit(2,27,32),
    unit(12,36,29),unit(7,37,32),unit(3,32,37),unit(4,37+1e-12,32)]
  const idx = build(Object.freeze(units))
  const first = query(idx,me)
  assert.deepEqual(first,[2,3,7,9,10])
  update(idx,[unit(2,32,32,1,false),unit(14,32,32,2),unit(3,0,0),unit(1,32,32)])
  assert.deepEqual(query(idx,me),[1,14,7,9,10])
  assert.deepEqual(first,[2,3,7,9,10])
  update(idx,[unit(3,10000,10000),unit(9,9900,10000),unit(2,0,0,2)])
  assert.deepEqual(query(idx,unit(99,10000,10000,0,true,100)),[3,9])
  assert.deepEqual(query(idx,unit(99,0,0,0)),[2])
  assert.deepEqual(query(idx,unit(99,9999,9999,1)),[])
  assert.deepEqual(query(build([]),me),[])
  // 全重合的高密度叶格，多个阵营，数字 ID 平局。
  const pile = Array.from({length:10000},(_,id)=>unit(id,32,32,id%3))
  assert.deepEqual(query(build(pile),pile[0]),[1,2,4,5,7])
  console.log('edge cases OK')
}

// 反复跨层拆分、合并、复用，含同一批内重复 ID、阵营切换和复活。
function stress() {
  const units = Array.from({length:1500},(_,id)=>({id,x:0,y:0,team:id%4,alive:false,r:5}))
  const s = build(units)
  let checks = 0
  for (let f = 0; f < 36; ++f) {
    const changes = []
    for (let i = 0; i < units.length; ++i) {
      const t = (i*13 + f*223) % 1500
      const a = t < 720 ? 32 : t < 1440 ? 64 : 9999
      const scale = [1/8192, 1/64, 1/1024, 1/8, 1/256, 1][f%6]
      const u = {id:i, x:a+(t%31-15)*scale, y:a+(t%43-21)*scale,
        team:(i+f)%5, alive:f%6 !== 5 || i%100 === 0, r:i%2?5:100}
      if (a === 9999) u.x = u.y = 10000
      if (i%7 === 0) changes.push({...u, alive:false})
      changes.push(u)
      units[i] = u
    }
    update(s,changes)
    for (const u of units) if (u.alive && u.id%12 === f%12) {
      check(query(s,u),naive(units,u),'stress',f,u)
      ++checks
    }
  }
  console.log('stress OK',checks)
}

// 同时制造 300 个各有三级子网格的热点，强制扩容，再整体传送、收缩。
function resize() {
  const units = Array.from({length:15000}, (_,id)=>({
    id, x:Math.floor(id/50)*32, y:0, team:1, alive:true, r:100
  }))
  const s = build(units)
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < 300; j++) {
      const u = {...units[j*50],team:0}
      check(query(s,u),naive(units,u),'resize',pass,u)
    }
    if (!pass) {
      for (const u of units) u.y = 10000
      update(s,units)
    }
  }
  console.log('resize OK')
}

edges()
resize()
stress()
for (const k of ['uniform','group','dense']) {
  for (const seed of [2026,357]) replay(k,2401,seed,false)
}
if (process.argv.includes('--full')) {
  for (const k of ['uniform','group','dense']) replay(k,100000,2026,true)
}
