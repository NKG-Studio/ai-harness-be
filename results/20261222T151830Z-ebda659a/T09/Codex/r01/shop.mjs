import { check, insert, natural, positive, transact, deduct, select } from './model.mjs'

export const price = 10
export const resale = 5
export function buy(s, id, qty = 1, options = {}) {
  return transact(s, d => {
    positive(qty)
    check(natural(price * qty) && d.gold >= price * qty, '金币不足')
    const added = insert(d, id, qty, options)
    d.gold -= price * qty
    return added
  })
}

export function sellBatch(s, rows) {
  return transact(s, d => {
    const total = deduct(d, rows, x => check(x.boundTo === null, '绑定物品不可出售'))
    check(natural(d.gold + total * resale), '金币超过上限')
    d.gold += total * resale
    return total * resale
  })
}

export function sell(s, id, qty = 1) {
  return sellBatch(s, select(s, id, qty, x => x.boundTo === null))
}

