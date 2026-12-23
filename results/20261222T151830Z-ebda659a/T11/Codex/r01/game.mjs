// 公开业务模块。界面可替换，数据、公式与状态接口保持不变。
export const level = 8
export const items = [
  ['匕首', '武器', '普通', 1, 4, 2],
  ['逆风长弓', '武器', '稀有', 6, 10, 0],
  ['渡鸦守望者的银纹仪仗长剑（北境巡游纪念版）', '武器', '史诗', 8, 7, 4, true],
  ['猎王之牙', '武器', '史诗', 12, 15, 3],
  ['旧皮甲', '护甲', '普通', 1, 0, 5],
  ['灰羽斗篷', '护甲', '稀有', 5, 3, 3],
  ['赤铜重铠', '护甲', '史诗', 9, 1, 12],
  ['引路石', '饰品', '普通', 3, 1, 1],
  ['雪松吊坠', '饰品', '稀有', 7, 0, 4, true]
].map(([name, slot, rarity, required, attack, defense, locked = false], id) =>
  Object.freeze({id, name, slot, rarity, required, attack, defense, locked}))
Object.freeze(items)
let gear, lastBattle
export function reset() {
  gear = {武器: 0, 护甲: 4, 饰品: null}
  lastBattle = null
}
reset()
export function snapshot() {
  let attack = 12, defense = 6
  for (const id of Object.values(gear)) {
    if (id === null) continue
    attack += items[id].attack
    defense += items[id].defense
  }
  return {level, gear: {...gear}, attack, defense, lastBattle}
}
export function preview(id) {
  const next = items[id]
  const current = items[gear[next.slot]]
  return {
    allowed: next.required <= level,
    attack: next.attack - (current?.attack ?? 0),
    defense: next.defense - (current?.defense ?? 0)
  }
}
export function equip(id) {
  if (preview(id).allowed) gear[items[id].slot] = id
}
export function unequip(slot) {
  if (Object.hasOwn(gear, slot)) gear[slot] = null
}
export function fight() {
  const {attack, defense} = snapshot()
  lastBattle = '造成 ' + attack * 2 + ' 伤害，受到 ' + Math.max(0, 24 - defense) + ' 伤害'
}
window.gameSnapshot = snapshot
