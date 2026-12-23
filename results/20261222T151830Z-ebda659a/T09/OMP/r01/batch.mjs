import { requireValid } from './catalog.mjs'
import { merge, split, useBatch } from './inventory.mjs'
import { equip, remove } from './equipment.mjs'
import { sellBatch } from './shop.mjs'

// Mixed commands run in order on a private snapshot. Single operations need no snapshot.
export function batch(s, commands, now = Date.now()) {
  requireValid(Array.isArray(commands) && commands.length > 0, '操作列表为空')
  const draft = structuredClone(s)
  for (const cmd of commands) {
    switch (cmd.type) {
      case 'use': useBatch(draft, cmd.lines, now); break
      case 'sell': sellBatch(draft, cmd.lines); break
      case 'split': split(draft, cmd.uid, cmd.qty); break
      case 'merge': merge(draft, cmd.from, cmd.to, cmd.qty); break
      case 'equip':
        requireValid(typeof cmd.uid === 'string', '请指定武器编号')
        equip(draft, cmd.uid, now)
        break
      case 'remove':
        requireValid(draft.weapon && draft.weapon.uid === cmd.uid, '当前未穿戴指定武器')
        remove(draft)
        break
      default: throw new Error('未知操作')
    }
  }
  s.items = draft.items
  s.nextUid = draft.nextUid
  s.gold = draft.gold
  if (draft.weapon) s.weapon = draft.weapon
  else delete s.weapon
}
