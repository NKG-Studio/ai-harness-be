import { available, check, config, findItem, transact } from './model.mjs'

const isWeapon = x => config(x.id).kind === 'weapon'

export function equip(s, uid, now = Date.now()) {
  if (s.weapon && uid === undefined) return
  return transact(s, d => {
    check(!d.weapon, '请先卸下当前武器')
    const item = uid === undefined
      ? d.items.find(x => isWeapon(x) && available(d, x, now))
      : findItem(d, uid)
    check(item && isWeapon(item), '没有可穿戴的武器')
    check(available(d, item, now), '武器已过期或绑定其他角色')
    d.items.splice(d.items.indexOf(item), 1)
    d.weapon = item
    return item.uid
  })
}

export function remove(s) {
  if (!s.weapon) return
  return transact(s, d => {
    const item = d.weapon
    d.items.push(item)
    d.weapon = null
    return item.uid
  })
}

