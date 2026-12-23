import { checkMeta, config, maxEntries, positive, requireValid, rollAffixes } from './catalog.mjs'

// Ownership and availability are different: expired and bound items still occupy the bag.
export function count(s, id) {
  const key = Number(id)
  let total = 0
  for (const item of s.items) if (item.id === key) total += item.qty
  return total
}

export function available(s, item, now = Date.now()) {
  requireValid(Number.isSafeInteger(now) && now >= 0, '时间无效')
  return (item.boundTo === null || item.boundTo === s.characterId) &&
    (item.expiresAt === null || now < item.expiresAt)
}

export function usableCount(s, id, now = Date.now()) {
  let total = 0
  for (const item of s.items) if (item.id === id && available(s, item, now)) total += item.qty
  return total
}

function fits(a, b) {
  return a.id === b.id && a.boundTo === b.boundTo && a.expiresAt === b.expiresAt
}

function reserve(s, slots) {
  requireValid(slots <= maxEntries - s.items.length - Number(!!s.weapon) &&
    Number.isSafeInteger(s.nextUid + slots), '超出物品记录上限')
}

export function grant(s, id, qty, meta = {}, random = Math.random) {
  const { limit, kind } = config(id)
  positive(qty)
  requireValid(meta && typeof meta === 'object' && !Array.isArray(meta) &&
    Object.keys(meta).every(k => k === 'boundTo' || k === 'expiresAt'), '物品属性无效')
  const { boundTo = null, expiresAt = null } = meta
  checkMeta(boundTo, expiresAt)
  const base = { id, boundTo, expiresAt }
  const fills = []
  if (limit > 1) {
    for (const item of s.items) {
      if (!fits(item, base) || item.qty === limit) continue
      const n = Math.min(qty, limit - item.qty)
      fills.push([item, n])
      qty -= n
      if (!qty) break
    }
  }
  reserve(s, Math.ceil(qty / limit))
  const added = []
  while (qty > 0) {
    const n = Math.min(qty, limit)
    const item = { uid: `i${s.nextUid + added.length}`, ...base, qty: n }
    if (kind === 'weapon') item.affixes = rollAffixes(random)
    added.push(item)
    qty -= n
  }
  for (const [item, n] of fills) item.qty += n
  for (const item of added) s.items.push(item)
  s.nextUid += added.length
}

function find(s, uid) {
  const item = s.items.find(x => x.uid === uid)
  requireValid(item, '背包中没有这件物品')
  return item
}

export function split(s, uid, qty) {
  const item = find(s, uid)
  positive(qty)
  requireValid(qty < item.qty, '拆分后原堆至少保留一件')
  reserve(s, 1)
  const part = { ...item, uid: `i${s.nextUid++}`, qty }
  item.qty -= qty
  s.items.push(part)
  return part.uid
}

export function merge(s, fromUid, toUid, qty) {
  const from = find(s, fromUid)
  const to = find(s, toUid)
  const limit = config(from.id).limit
  requireValid(from !== to && limit > 1 && fits(from, to), '只能合并同款、同绑定、同期限的不同药水堆')
  if (qty === undefined) qty = from.qty
  positive(qty)
  requireValid(qty <= from.qty && to.qty + qty <= limit, '来源不足或合并后超过堆叠上限')
  to.qty += qty
  from.qty -= qty
  if (!from.qty) s.items.splice(s.items.indexOf(from), 1)
}

// Configuration-based callers may span stacks, but explicit UID requests never substitute another item.
export function selectQuantity(s, id, qty, eligible) {
  config(id)
  positive(qty)
  const lines = []
  for (const item of s.items) {
    if (item.id !== id || !eligible(item)) continue
    const n = Math.min(qty, item.qty)
    lines.push({ uid: item.uid, qty: n })
    qty -= n
    if (!qty) return lines
  }
  throw new Error('符合条件的背包数量不足')
}

// Validate every line (including duplicates) and the wallet before touching any live record.
export function consume(s, lines, eligible, unitPrice = 0) {
  requireValid(Array.isArray(lines) && lines.length > 0, '请选择背包物品')
  const plan = new Map()
  let total = 0
  for (const line of lines) {
    requireValid(line && typeof line.uid === 'string' && !plan.has(line.uid), '物品编号缺失或重复')
    positive(line.qty)
    plan.set(line.uid, line.qty)
    total += line.qty
  }
  let matched = 0
  for (const item of s.items) {
    const qty = plan.get(item.uid)
    if (!qty) continue
    requireValid(qty <= item.qty, '所选物品数量不足')
    requireValid(eligible(item), '所选物品不满足操作条件')
    matched++
  }
  requireValid(matched === plan.size, '物品已移出背包')
  const gold = s.gold + total * unitPrice
  requireValid(Number.isSafeInteger(gold), '金币超出范围')
  let write = 0
  for (const item of s.items) {
    item.qty -= plan.get(item.uid) ?? 0
    if (item.qty) s.items[write++] = item
  }
  s.items.length = write
  s.gold = gold
}

export function change(s, id, n, meta) {
  config(id)
  requireValid(Number.isSafeInteger(n), '数量必须是整数')
  if (n > 0) return grant(s, id, n, meta)
  if (n === 0) return
  requireValid(meta === undefined, '定向扣减请使用物品编号')
  const now = Date.now()
  const eligible = item => available(s, item, now)
  consume(s, selectQuantity(s, id, -n, eligible), eligible)
}

export function useBatch(s, lines, now = Date.now()) {
  consume(s, lines, item => config(item.id).kind === 'potion' && available(s, item, now))
}

export function use(s, qty = 1, now = Date.now()) {
  useBatch(s, selectQuantity(s, 101, qty, item => available(s, item, now)), now)
}
