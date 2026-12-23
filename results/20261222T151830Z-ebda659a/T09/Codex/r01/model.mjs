// 位置即归属。武器对象在 items 和 weapon 中只能出现一次。
export const catalog = Object.freeze({
  101: Object.freeze({ name: '生命药水', kind: 'potion', maxStack: 10 }),
  102: Object.freeze({ name: '魔力药水', kind: 'potion', maxStack: 5 }),
  201: Object.freeze({ name: '远行长剑', kind: 'weapon', maxStack: 1 })
})
export const stats = Object.freeze(['力量', '敏捷', '耐力'])
export const MAX_ROWS = 100000

export function check(ok, message) {
  if (!ok) throw Error(message)
}
export const record = x => x !== null && typeof x === 'object' && !Array.isArray(x)
export const natural = x => Number.isSafeInteger(x) && x >= 0
export function positive(n) {
  check(natural(n) && n > 0, '数量必须为正安全整数')
}
export function config(id) {
  check(Number.isSafeInteger(id) && Object.hasOwn(catalog, id), '未知物品配置')
  return catalog[id]
}
function character(id) {
  return (typeof id === 'string' && id.trim() === id && id.length > 0) ||
    (natural(id) && id > 0)
}
function validateAttributes(boundTo, expiresAt) {
  check(boundTo === null || character(boundTo), '绑定角色无效')
  check(expiresAt === null || (natural(expiresAt) && expiresAt <= 8640000000000000),
    '过期时间无效')
}
function uidNumber(uid) {
  check(typeof uid === 'string' && /^i[1-9]\d*$/.test(uid) &&
    natural(Number(uid.slice(1))), '实例编号无效')
  return Number(uid.slice(1))
}
export function validate(s) {
  check(record(s) && s.version === 2 && Array.isArray(s.items), '背包格式无效')
  check(natural(s.gold) && character(s.characterId), '金币或角色无效')
  check(natural(s.nextUid) && s.nextUid > 0, '编号计数器无效')
  check(s.items.length + (s.weapon === null ? 0 : 1) <= MAX_ROWS, '存档超出记录上限')
  const seen = new Set()
  function inspect(item, worn) {
    check(record(item), '物品记录无效')
    const { uid, id, qty, boundTo, expiresAt, affixes } = item
    const cfg = config(id)
    check(uidNumber(uid) < s.nextUid && !seen.has(uid), '实例编号冲突')
    seen.add(uid)
    positive(qty)
    check(qty <= cfg.maxStack, '超过堆叠上限')
    validateAttributes(boundTo, expiresAt)
    if (cfg.kind === 'weapon') {
      check(Array.isArray(affixes) && affixes.length === 1, '武器词条缺失')
      const a = affixes[0]
      check(record(a) && stats.includes(a.stat) && natural(a.value) &&
        a.value >= 1 && a.value <= 10 && Object.keys(a).length === 2, '武器词条无效')
    } else {
      check(!worn && !Object.hasOwn(item, 'affixes'), '物品类型错误')
    }
    // 未知属性可能影响堆叠，拒绝用当前规则覆盖。
    check(Object.keys(item).length === (cfg.kind === 'weapon' ? 6 : 5), '未知物品属性')
  }
  for (const item of s.items) inspect(item, false)
  if (s.weapon !== null) inspect(s.weapon, true)
  return s
}

// 所有写操作只改草稿。提交前检查整个存档，异常时连编号和金币也保持原样。
export function transact(s, operation) {
  validate(s)
  const draft = structuredClone(s)
  const result = operation(draft)
  validate(draft)
  for (const key of ['items', 'weapon', 'nextUid', 'gold']) s[key] = draft[key]
  return result
}

export function nextId(s) {
  check(s.nextUid < Number.MAX_SAFE_INTEGER, '实例编号已耗尽')
  return 'i' + s.nextUid++
}
export function compatible(a, b) {
  return a.id === b.id && config(a.id).kind !== 'weapon' &&
    a.boundTo === b.boundTo && a.expiresAt === b.expiresAt
}

// 仅用于构造新存档和事务草稿。返回实际增加的各堆及数量。
export function insert(s, id, qty, options = {}, random = Math.random) {
  const cfg = config(id)
  positive(qty)
  check(record(options) && Object.keys(options).every(k => ['boundTo','expiresAt'].includes(k)),
    '未知发放属性')
  const { boundTo = null, expiresAt = null } = options
  validateAttributes(boundTo, expiresAt)
  const base = { id, boundTo, expiresAt }
  const added = []
  for (const item of s.items) {
    if (!compatible(item, base) || item.qty === cfg.maxStack) continue
    const n = Math.min(qty, cfg.maxStack - item.qty)
    item.qty += n
    added.push({ uid: item.uid, qty: n })
    qty -= n
    if (!qty) return added
  }
  check(Math.ceil(qty / cfg.maxStack) <= MAX_ROWS - s.items.length - (s.weapon ? 1 : 0),
    '存档超出记录上限')
  while (qty > 0) {
    const n = Math.min(qty, cfg.maxStack)
    const item = { ...base, uid: nextId(s), qty: n }
    if (cfg.kind === 'weapon') {
      item.affixes = [{ stat: stats[Math.floor(random() * stats.length)],
        value: 1 + Math.floor(random() * 10) }]
    }
    s.items.push(item)
    added.push({ uid: item.uid, qty: n })
    qty -= n
  }
  return added
}
export function findItem(s, uid) {
  const item = s.items.find(x => x.uid === uid)
  check(item, '背包中找不到该实例')
  return item
}
export function expired(item, now = Date.now()) {
  check(natural(now), '当前时间无效')
  return item.expiresAt !== null && now >= item.expiresAt
}
export function available(s, item, now) {
  return !expired(item, now) && (item.boundTo === null || item.boundTo === s.characterId)
}

// 旧配置 ID 调用自动跳过不合格的堆，临期优先，同期按背包顺序。
export function select(s, id, qty, eligible) {
  config(id)
  positive(qty)
  const choices = s.items.filter(x => x.id === id && eligible(x))
    .sort((a,b) => (a.expiresAt ?? Number.MAX_SAFE_INTEGER) - (b.expiresAt ?? Number.MAX_SAFE_INTEGER))
  const rows = []
  for (const x of choices) {
    const n = Math.min(qty, x.qty)
    rows.push({ uid: x.uid, qty: n })
    qty -= n
    if (!qty) return rows
  }
  throw Error('符合条件的物品数量不足')
}

// 先解析整批，拒绝重复目标、空批、越界数量和不符合业务条件的行。
export function deduct(draft, rows, eligible) {
  check(Array.isArray(rows) && rows.length > 0, '请选择物品')
  const byId = new Map(draft.items.map(x => [x.uid, x]))
  const amounts = new Map()
  let total = 0
  for (const row of rows) {
    check(record(row) && Object.keys(row).length === 2, '批量参数无效')
    const { uid, qty } = row
    positive(qty)
    const x = byId.get(uid)
    check(x, '实例不存在或重复选择')
    check(qty <= x.qty, '所选数量不足')
    eligible(x)
    byId.delete(uid)
    amounts.set(uid, qty)
    total += qty
  }
  for (const x of draft.items) x.qty -= amounts.get(x.uid) ?? 0
  draft.items = draft.items.filter(x => x.qty > 0)
  return total
}
