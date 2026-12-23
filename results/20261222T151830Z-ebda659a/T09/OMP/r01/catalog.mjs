export const catalog = {
  101: { name: '治疗药水', limit: 10, kind: 'potion' },
  102: { name: '解毒药水', limit: 5, kind: 'potion' },
  201: { name: '铁剑', limit: 1, kind: 'weapon' }
}
export const stats = ['攻击', '暴击', '破甲']
// Bound the cost of expanding a corrupt or oversized legacy counter.
export const maxEntries = 100_000

export function requireValid(condition, message) {
  if (!condition) throw new Error(message)
}

export function positive(n) {
  requireValid(Number.isSafeInteger(n) && n > 0, '数量必须是正整数')
}

export function config(id) {
  requireValid(Number.isSafeInteger(id) && Object.hasOwn(catalog, id), '未知物品配置')
  return catalog[id]
}

export function checkMeta(boundTo, expiresAt) {
  requireValid(boundTo === null || (typeof boundTo === 'string' && boundTo.trim() === boundTo && boundTo.length > 0), '角色 ID 无效')
  requireValid(expiresAt === null || (Number.isSafeInteger(expiresAt) && expiresAt >= 0 && expiresAt <= 8.64e15), '过期时间无效')
}

export function rollAffixes(random) {
  const kind = random()
  const power = random()
  requireValid(Number.isFinite(kind) && kind >= 0 && kind < 1 && Number.isFinite(power) && power >= 0 && power < 1, '随机数无效')
  return [{ stat: stats[Math.floor(kind * stats.length)], value: 1 + Math.floor(power * 10) }]
}
