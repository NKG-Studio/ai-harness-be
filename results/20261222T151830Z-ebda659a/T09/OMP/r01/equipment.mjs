import { available } from './inventory.mjs'
import { config, requireValid } from './catalog.mjs'

export function equip(s, uid, now = Date.now()) {
  if (uid === undefined && s.weapon) return
  const index = s.items.findIndex(item => uid === undefined
    ? config(item.id).kind === 'weapon' && available(s, item, now)
    : item.uid === uid)
  const item = s.items[index]
  requireValid(item && config(item.id).kind === 'weapon', '背包中没有可穿戴的武器')
  requireValid(available(s, item, now), '武器已过期或绑定了其他角色')
  if (s.weapon) s.items[index] = s.weapon
  else s.items.splice(index, 1)
  s.weapon = item
}

export function remove(s) {
  if (!s.weapon) return
  s.items.push(s.weapon)
  delete s.weapon
}
