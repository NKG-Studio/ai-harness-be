import { available, check, compatible, config, findItem, insert, deduct, nextId,
  positive, select, transact } from './model.mjs'
export { catalog, available, expired } from './model.mjs'

// 旧接口按配置统计所有在包物品，包含暂不可用的堆，不含装备槽。
export function count(s, id) {
  return s.items.reduce((sum, item) => sum + (String(item.id) === String(id) ? item.qty : 0), 0)
}

export function grant(s, id, qty = 1, options = {}) {
  return transact(s, draft => insert(draft, id, qty, options))
}

export function change(s, id, n, options) {
  config(id)
  check(Number.isSafeInteger(n), '数量无效')
  if (n > 0) return grant(s, id, n, options)
  check(options === undefined, '扣除时不能指定发放属性')
  if (!n) return
  const now = Date.now()
  return transact(s, d => {
    const rows = select(d, id, -n, x => available(d, x, now))
    return deduct(d, rows, () => {})
  })
}

export function useBatch(s, rows, now = Date.now()) {
  return transact(s, d => deduct(d, rows, x => {
    check(config(x.id).kind === 'potion', '只能使用药水')
    check(available(d, x, now), '物品已过期或绑定其他角色')
  }))
}

export function useById(s, id, qty = 1, now = Date.now()) {
  return useBatch(s, select(s, id, qty, x => available(s, x, now)), now)
}
export function use(s, qty = 1) {
  return useById(s, 101, qty)
}

export function split(s, uid, qty) {
  return transact(s, d => {
    positive(qty)
    const x = findItem(d, uid)
    check(config(x.id).kind !== 'weapon' && qty < x.qty, '拆分后原堆至少保留一件')
    x.qty -= qty
    const part = { ...x, uid: nextId(d), qty }
    d.items.push(part)
    return part.uid
  })
}

export function merge(s, source, target, qty) {
  return transact(s, d => {
    check(source !== target, '不能合并到自身')
    const a = findItem(d, source)
    const b = findItem(d, target)
    check(compatible(a,b), '仅同款、同绑定、同期限的药水可合并')
    const n = qty === undefined ? a.qty : qty
    positive(n)
    check(n <= a.qty && b.qty + n <= config(b.id).maxStack, '来源不足或超过堆叠上限')
    b.qty += n
    a.qty -= n
    if (!a.qty) d.items.splice(d.items.indexOf(a), 1)
    return target
  })
}
