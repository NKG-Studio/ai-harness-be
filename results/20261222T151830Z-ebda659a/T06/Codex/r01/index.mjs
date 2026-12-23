/*
 * 网格边长 32 -> 2 -> 1/4 -> 1/32 米。单位槽从 1 开始，0 是空指针。
 * head > 0 是双向链表头，< 0 是子网格起始地址的相反数。
 * 每个子网格预留 256 个格子，parent 按块寻址。count 包括所有后代。
 */
const SIDE = 320, AREA = SIDE * SIDE, ROOT = 2 * AREA, BLOCK = 256
const SPLIT = 48, MERGE = 12

function grow(a) {
  const b = new Int32Array(a.length * 2)
  b.set(a)
  return b
}

function split(s, c, level) {
  const base = s.free.pop() ?? (s.blocks++ * BLOCK)
  if (base === s.head.length) {
    s.head = grow(s.head)
    s.count = grow(s.count)
    s.parent = grow(s.parent)
  }
  s.parent[base >> 8] = c
  let i = s.head[c]
  s.head[c] = -base
  const scale = level === 0 ? 0.5 : level === 1 ? 4 : 32
  const side = level === 0 ? 16 : 8
  while (i) {
    const next = s.next[i]
    const child = base + ((s.x[i] * scale | 0) & (side-1))
      + side * ((s.y[i] * scale | 0) & (side-1))
    link(s, i, child)
    i = next
  }
  if (level < 2) {
    for (let j = base; j < base + side*side; j++)
      if (s.count[j] > SPLIT) split(s, j, level+1)
  }
}

function link(s, i, c) {
  const first = s.head[c]
  s.cell[i] = c
  s.prev[i] = 0
  s.next[i] = first
  if (first) s.prev[first] = i
  s.head[c] = i
  s.count[c]++
}

function unlink(s, i) {
  let merged = false
  let c = s.cell[i]
  const a = s.prev[i], b = s.next[i]
  if (a) s.next[a] = b
  else s.head[c] = b
  if (b) s.prev[b] = a
  s.cell[i] = -1
  s.count[c]--
  while (c >= ROOT) {
    const base = c & ~255
    c = s.parent[base >> 8]
    if (--s.count[c] < MERGE) {
      // 自底向上收缩，子树若仍有分支，至少含 MERGE 个单位。
      merged = true
      s.free.push(base)
      s.head[c] = s.count[c] = 0
      const end = base + (c < ROOT ? 256 : 64)
      for (let j = base; j < end; ++j) {
        let k = s.head[j]
        s.head[j] = s.count[j] = 0
        while (k) {
          const next = s.next[k]
          link(s, k, c)
          k = next
        }
      }
    }
  }
  return merged
}

function locate(s, x, y, layer) {
  let c = layer + (x >> 5) + SIDE * (y >> 5)
  if (s.head[c] < 0) {
    c = -s.head[c] + ((x >> 1) & 15) + 16*((y >> 1) & 15)
    if (s.head[c] < 0) {
      c = -s.head[c] + ((x*4 | 0) & 7) + 8*((y*4 | 0) & 7)
      if (s.head[c] < 0)
        c = -s.head[c] + ((x*32 | 0) & 7) + 8*((y*32 | 0) & 7)
    }
  }
  return c
}

function insert(s, i, c) {
  link(s, i, c)
  let depth = 0
  for (let p = c; p >= ROOT;) {
    p = s.parent[p >> 8]
    s.count[p]++
    depth++
  }
  if (depth < 3 && s.count[c] > SPLIT) split(s, c, depth)
}

// 将首个阵营与其余阵营分开。出现第三个阵营时，第二层仍需逐个过滤。
const UNSET = Symbol()
function layerFor(s, team) {
  if (team === s.primary) return 0
  if (s.secondary === UNSET) s.secondary = team
  if (team !== s.secondary) s.multiple = true
  return AREA
}

export function build(units) {
  const n = units.length + 1
  const s = {
    primary: units[0]?.team, secondary: UNSET, multiple: false,
    x: new Float64Array(n), y: new Float64Array(n),
    id: new Float64Array(n), team: new Array(n),
    cell: new Int32Array(n).fill(-1),
    prev: new Int32Array(n), next: new Int32Array(n),
    slots: new Map(), free: [], blocks: ROOT / BLOCK,
    head: new Int32Array(2*ROOT), count: new Int32Array(2*ROOT),
    parent: new Int32Array(2*ROOT/BLOCK),
    dist: new Float64Array(5), best: new Float64Array(5)
  }
  for (let i = 1; i < n; i++) {
    const u = units[i-1]
    s.id[i] = u.id
    if (u.id !== i-1) s.slots.set(u.id, i)
    s.team[i] = u.team
    s.x[i] = u.x
    s.y[i] = u.y
    if (u.alive) insert(s, i, locate(s, u.x, u.y, layerFor(s, u.team)))
  }
  return s
}

export function update(s, changes) {
  for (let j = 0; j < changes.length; j++) {
    const u = changes[j]
    let i = u.id + 1
    if (i < 1 || s.id[i] !== u.id) i = s.slots.get(u.id)
    if (!i) throw new Error('未知单位 ID ' + u.id)
    const x = u.x, y = u.y, old = s.cell[i]
    s.x[i] = x
    s.y[i] = y
    s.team[i] = u.team
    if (!u.alive) {
      if (old >= 0) unlink(s, i)
    } else {
      const layer = layerFor(s, u.team)
      let c = locate(s, x, y, layer)
      if (old === c) continue
      if (old >= 0) {
        const merged = unlink(s, i)
        // 删除可能令目标所在的子网格合并。
        if (merged) c = locate(s, x, y, layer)
      }
      insert(s, i, c)
    }
  }
}

// 五个槽始终按 (距离平方, ID) 排序，空槽为 (半径平方, +∞)。
function scan(s, i, x, y, team) {
  const d = s.dist, ids = s.best
  for (; i; i = s.next[i]) {
    if (s.multiple && s.team[i] === team) continue
    const dx = s.x[i]-x, dy = s.y[i]-y
    const v = dx*dx + dy*dy
    if (v > d[4]) continue
    const id = s.id[i]
    if (v === d[4] && id >= ids[4]) continue
    let k = 4
    while (k && (v < d[k-1] || (v === d[k-1] && id < ids[k-1]))) {
      d[k] = d[k-1]
      ids[k] = ids[k-1]
      k--
    }
    d[k] = v
    ids[k] = id
  }
}

// 从最近的行、列向两侧展开。沿单个方向，到格子的距离下界单调不减。
function visit(s, base, side, size, ox, oy, x, y, team) {
  const cx = Math.min(side-1, Math.max(0, Math.floor((x-ox)/size)))
  const cy = Math.min(side-1, Math.max(0, Math.floor((y-oy)/size)))
  for (let sy = 1; sy >= -1; sy -= 2) {
    for (let row = sy === 1 ? cy : cy-1; row >= 0 && row < side; row += sy) {
      const by = oy + row*size
      const dy = Math.max(0, by-y, y-(by+size))
      const yy = dy*dy
      if (yy > s.dist[4]) break
      const start = base + row*side
      for (let sx = 1; sx >= -1; sx -= 2) {
        for (let col = sx === 1 ? cx : cx-1; col >= 0 && col < side; col += sx) {
          const bx = ox + col*size
          const dx = Math.max(0, bx-x, x-(bx+size))
          if (dx*dx + yy > s.dist[4]) break
          const h = s.head[start + col]
          if (h > 0) scan(s, h, x, y, team)
          else if (h < 0) {
            const width = size === 32 ? 16 : 8
            visit(s, -h, width, size/width, bx, by, x, y, team)
          }
        }
      }
    }
  }
}

export function query(s, u) {
  const r2 = u.r*u.r
  for (let i = 0; i < 5; ++i) {
    s.dist[i] = r2
    s.best[i] = Infinity
  }
  if (u.team !== s.primary) visit(s, 0, SIDE, 32, 0, 0, u.x, u.y, u.team)
  if (s.multiple || u.team !== s.secondary) visit(s, AREA, SIDE, 32, 0, 0, u.x, u.y, u.team)
  const ids = s.best
  if (ids[4] !== Infinity) return [ids[0], ids[1], ids[2], ids[3], ids[4]]
  const result = []
  for (let i = 0; i < 4 && ids[i] !== Infinity; ++i) result.push(ids[i])
  return result
}
