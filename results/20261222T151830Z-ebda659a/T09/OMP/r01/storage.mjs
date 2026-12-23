import { checkMeta, config, maxEntries, positive, requireValid, stats } from './catalog.mjs'
import { grant } from './inventory.mjs'

function record(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function validate(s) {
  requireValid(record(s) && s.version === 2, '无法识别存档版本')
  requireValid(Number.isSafeInteger(s.gold) && s.gold >= 0, '存档金币无效')
  requireValid(typeof s.characterId === 'string', '缺少当前角色')
  checkMeta(s.characterId, null)
  positive(s.nextUid)
  requireValid(Array.isArray(s.items) && s.items.length + Number('weapon' in s) <= maxEntries, '背包记录无效或过多')
  const seen = new Set()
  function checkItem(item, worn) {
    requireValid(record(item) && typeof item.uid === 'string' && /^i[1-9]\d*$/.test(item.uid) &&
      Number(item.uid.slice(1)) < s.nextUid && !seen.has(item.uid), '物品编号无效、重复或超过分配序号')
    seen.add(item.uid)
    const { limit, kind } = config(item.id)
    positive(item.qty)
    requireValid(item.qty <= limit, '物品超过堆叠上限')
    checkMeta(item.boundTo, item.expiresAt)
    if (worn) requireValid(kind === 'weapon' && (!item.boundTo || item.boundTo === s.characterId), '穿戴栏无效')
    if (kind === 'weapon') {
      requireValid(Array.isArray(item.affixes) && item.affixes.length > 0 && item.affixes.every(a =>
        record(a) && stats.includes(a.stat) && Number.isSafeInteger(a.value) && a.value >= 1 && a.value <= 10), '武器词条无效')
    } else requireValid(!('affixes' in item), '药水不能有装备词条')
  }
  for (const item of s.items) checkItem(item, false)
  if ('weapon' in s) checkItem(s.weapon, true)
}

// A fixed stream per legacy snapshot: re-importing the same v1 never consults the live RNG.
function migrationRandom(seed) {
  let state = 0x811c9dc5
  for (let i = 0; i < seed.length; i++) state = Math.imul(state ^ seed.charCodeAt(i), 16777619)
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function migrate(old) {
  requireValid(record(old.items) && !('nextUid' in old), '旧版背包结构无效')
  const { items, weapon, characterId = 'hero', ...rest } = old
  requireValid(weapon === undefined || weapon === null || weapon === 201, '旧版穿戴栏无效')
  const s = { ...rest, version: 2, characterId, nextUid: 1, items: [] }
  const random = migrationRandom(JSON.stringify([characterId, items[101], items[201], weapon, old.gold]))
  for (const [key, qty] of Object.entries(items)) {
    requireValid((key === '101' || key === '201') && Number.isSafeInteger(qty) && qty >= 0, '旧版物品或数量无效')
    if (qty) grant(s, Number(key), qty, {}, random)
  }
  // v1 deducted the equipped sword from its bag counter already.
  if (weapon === 201) {
    grant(s, 201, 1, {}, random)
    s.weapon = s.items.pop()
  }
  return s
}

export function load(text, { allowLegacy = true } = {}) {
  const data = JSON.parse(text)
  requireValid(allowLegacy || data?.version === 2, '新版存档槽版本错误')
  const s = data?.version === 1 ? migrate(data) : data
  validate(s)
  return s
}

export function save(s) {
  validate(s)
  return JSON.stringify(s)
}
