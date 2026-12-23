import { load, save } from './storage.mjs'

const key = 'bag.v2'

// Call under a browser lock. Never fall back from a damaged new slot to the old rewards.
export async function openProfile(storage, readInitial) {
  let snapshot = storage.getItem(key)
  const first = snapshot === null
  if (first) snapshot = storage.getItem('bag') ?? await readInitial()
  const state = load(snapshot, { allowLegacy: first })
  if (first) {
    snapshot = save(state)
    storage.setItem(key, snapshot)
  }
  return {
    state,
    persist() {
      if (storage.getItem(key) !== snapshot) throw new Error('其他页面已更新存档，请先备份本页数据再刷新')
      const next = save(state)
      storage.setItem(key, next)
      snapshot = next
    }
  }
}
