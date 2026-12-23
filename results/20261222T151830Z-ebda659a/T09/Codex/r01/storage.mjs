import { check, record, natural, config, insert, validate } from './model.mjs'

// v1 没有种子。按角色生成固定序列，顺序固定为背包武器、已穿戴武器。
// 从同一份旧档重试时不读取当前时间或随机源。
function legacyRandom(characterId) {
  let seed = 1779033703
  for (const c of String(characterId)) seed = Math.imul(seed ^ c.codePointAt(0), 16777619)
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function migrate(old) {
  check(record(old.items) && natural(old.gold) && !Object.hasOwn(old, 'nextUid'),
    '旧存档格式无效')
  check(old.weapon === undefined || old.weapon === null || old.weapon === 201,
    '旧装备槽无效')
  const characterId = old.characterId === undefined ? 'hero' : old.characterId
  const s = { ...old, version: 2, characterId, items: [], weapon: null, nextUid: 1 }
  const random = legacyRandom(characterId)
  for (const [key, qty] of Object.entries(old.items)) {
    const id = Number(key)
    check(String(id) === key && natural(qty), '旧物品数量或编号无效')
    config(id)
    if (qty) insert(s, id, qty, {}, random)
  }
  if (old.weapon === 201) {
    insert(s, 201, 1, {}, random)
    s.weapon = s.items.pop()
  }
  return validate(s)
}

function decode(s) {
  check(record(s) && [1, 2].includes(s.version), '不支持的存档版本')
  return s.version === 1 ? migrate(s) : validate(s)
}
export function load(text) {
  return decode(JSON.parse(text))
}
export function save(s) {
  return JSON.stringify(validate(s))
}

// 保留旧客户端的 bag。发现损坏的新档时禁止自动降级或覆盖。
export function openSlot(storage, initialText) {
  const key = 'bag.v2'
  const backup = 'bag.v1.backup'
  let last = storage.getItem(key)
  const source = last ?? storage.getItem('bag') ?? initialText
  const parsed = JSON.parse(source)
  if (last !== null) check(parsed?.version === 2, '新版存档槽版本错误')
  const state = decode(parsed)
  function persist() {
    const data = save(state)
    check(storage.getItem(key) === last, '存档已在其他页面更新，请刷新')
    if (last === null && parsed.version === 1) {
      if (storage.getItem(backup) === null) storage.setItem(backup, source)
      check(storage.getItem(backup) === source, '旧档与备份不一致，请先核对')
    }
    storage.setItem(key, data)
    last = data
  }
  if (last === null) persist()
  return { state, persist }
}

