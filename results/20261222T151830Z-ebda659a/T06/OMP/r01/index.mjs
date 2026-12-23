// Power-of-two cell widths keep grid boundaries exact in world coordinates.
const ROOT_STEP = 64
const ROOT_WIDTH = Math.floor(10000 / ROOT_STEP) + 1
const FAN = 16
const SPLIT = 32
const MERGE = 8
const MIN_STEP = 1 / 1024
const K = 5

class Grid {
  constructor(left, top, step, width, parent = null, key = -1) {
    this.left = left
    this.top = top
    this.step = step
    this.scale = 1 / step
    this.width = width
    this.parent = parent
    this.key = key
    // 0: empty, positive: first slot, -1: subdivided.
    this.head = new Int32Array(width * width)
    this.count = new Uint32Array(width * width)
    this.children = []
  }
}

function link(s, g, cell, slot) {
  const first = g.head[cell]
  s.grid[slot] = g
  s.cell[slot] = cell
  s.prev[slot] = 0
  s.next[slot] = first
  if (first) s.prev[first] = slot
  g.head[cell] = slot
}

function split(s, g, cell) {
  const left = g.left + (cell % g.width) * g.step
  const top = g.top + Math.floor(cell / g.width) * g.step
  const child = new Grid(left, top, g.step / FAN, FAN, g, cell)
  let slot = g.head[cell]
  g.children[cell] = child
  g.head[cell] = -1
  while (slot) {
    const next = s.next[slot]
    insert(s, child, slot)
    slot = next
  }
}

function insert(s, g, slot) {
  const x = s.x[slot], y = s.y[slot]
  for (;;) {
    const col = Math.floor((x - g.left) * g.scale)
    const row = Math.floor((y - g.top) * g.scale)
    const cell = row * g.width + col
    const count = ++g.count[cell]
    if (g.head[cell] === -1) {
      g = g.children[cell]
      continue
    }
    link(s, g, cell, slot)
    if (count > SPLIT && g.step > MIN_STEP) split(s, g, cell)
    return
  }
}

function merge(s, g, cell) {
  const child = g.children[cell]
  g.children[cell] = null
  g.head[cell] = 0
  // Merging bottom-up guarantees no child cell is still subdivided at <= MERGE.
  for (let i = 0; i < child.head.length; i++) {
    let slot = child.head[i]
    while (slot) {
      const next = s.next[slot]
      link(s, g, cell, slot)
      slot = next
    }
  }
}

function remove(s, slot) {
  let g = s.grid[slot], cell = s.cell[slot]
  const prev = s.prev[slot], next = s.next[slot]
  if (prev) s.next[prev] = next
  else g.head[cell] = next
  if (next) s.prev[next] = prev
  s.grid[slot] = null
  g.count[cell]--
  while (g.parent) {
    cell = g.key
    g = g.parent
    if (--g.count[cell] === MERGE) merge(s, g, cell)
  }
}

export function build(units) {
  // Use one-based slots for intrusive lists. Sparse numeric IDs need a lookup;
  // the public driver's contiguous IDs can address the arrays directly.
  const n = units.length + 1
  const s = {
    root: new Grid(0, 0, ROOT_STEP, ROOT_WIDTH),
    slots: null, id: new Float64Array(n), team: new Array(n),
    x: new Float64Array(n), y: new Float64Array(n),
    grid: new Array(n).fill(null), cell: new Int32Array(n),
    next: new Int32Array(n), prev: new Int32Array(n),
    distances: new Float64Array(K), ids: null, limit: 0,
    qx: 0, qy: 0, qteam: 0, qid: 0
  }
  for (let i = 0; i < units.length; i++) {
    s.id[i + 1] = units[i].id
    if (units[i].id !== i && !s.slots) s.slots = new Map()
  }
  if (s.slots) {
    for (let i = 1; i < n; i++) s.slots.set(s.id[i], i)
  }
  update(s, units)
  return s
}

export function update(s, changes) {
  for (let i = 0; i < changes.length; i++) {
    const u = changes[i]
    const slot = s.slots ? s.slots.get(u.id) : u.id + 1
    const old = s.grid[slot]
    if (!u.alive) {
      if (old) remove(s, slot)
      continue
    }
    const x = u.x, y = u.y
    s.team[slot] = u.team
    if (old) {
      const scale = old.scale
      if (Math.floor(x * scale) === Math.floor(s.x[slot] * scale) &&
          Math.floor(y * scale) === Math.floor(s.y[slot] * scale)) {
        s.x[slot] = x
        s.y[slot] = y
        continue
      }
      remove(s, slot)
    }
    s.x[slot] = x
    s.y[slot] = y
    insert(s, s.root, slot)
  }
}

function candidates(s, slot) {
  const ids = s.ids, distances = s.distances
  for (; slot; slot = s.next[slot]) {
    if (s.team[slot] === s.qteam) continue
    const dx = s.x[slot] - s.qx, dy = s.y[slot] - s.qy
    const d = dx * dx + dy * dy
    if (d > s.limit) continue
    const id = s.id[slot]
    if (id === s.qid) continue
    let i = ids.length
    if (i === K) {
      if (d === s.limit && id >= ids[K - 1]) continue
      i--
    }
    while (i && (d < distances[i - 1] || (d === distances[i - 1] && id < ids[i - 1]))) {
      distances[i] = distances[i - 1]
      ids[i] = ids[i - 1]
      i--
    }
    distances[i] = d
    ids[i] = id
    if (ids.length === K) s.limit = distances[K - 1]
  }
}

// Visit the containing row/column first, then scan each half-axis outwards.
// The lower bound is monotone on each half, even for a point outside this grid.
function search(s, g) {
  const x = s.qx, y = s.qy, w = g.width, step = g.step
  const cx = Math.min(w, Math.max(0, Math.floor((x - g.left) * g.scale) + 1))
  const cy = Math.min(w, Math.max(0, Math.floor((y - g.top) * g.scale) + 1))
  for (let sy = -1; sy <= 1; sy += 2) {
    for (let row = sy < 0 ? cy - 1 : cy; row >= 0 && row < w; row += sy) {
      const top = g.top + row * step
      const dy = Math.max(0, top - y, y - (top + step))
      const dy2 = dy * dy
      if (dy2 > s.limit) break
      for (let sx = -1; sx <= 1; sx += 2) {
        for (let col = sx < 0 ? cx - 1 : cx; col >= 0 && col < w; col += sx) {
          const left = g.left + col * step
          const dx = Math.max(0, left - x, x - (left + step))
          if (dx * dx + dy2 > s.limit) break
          const cell = row * w + col
          const head = g.head[cell]
          if (head > 0) candidates(s, head)
          else if (head === -1) search(s, g.children[cell])
        }
      }
    }
  }
}

export function query(s, u) {
  if (!u.alive) return []
  s.qx = u.x
  s.qy = u.y
  s.qteam = u.team
  s.qid = u.id
  s.limit = u.r * u.r
  // Scratch distances belong to the index; each returned ID array belongs to its caller.
  s.ids = []
  search(s, s.root)
  return s.ids
}
