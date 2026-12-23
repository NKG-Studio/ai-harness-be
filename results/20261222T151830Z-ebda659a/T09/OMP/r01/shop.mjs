import { consume, grant, selectQuantity } from './inventory.mjs'
import { positive, requireValid } from './catalog.mjs'

export function buy(s, id, qty = 1, meta) {
  positive(qty)
  const cost = 10 * qty
  requireValid(s.gold >= cost, 'gold')
  grant(s, id, qty, meta)
  s.gold -= cost
}

const tradable = item => item.boundTo === null

export function sellBatch(s, lines) {
  consume(s, lines, tradable, 5)
}

export function sell(s, id, qty = 1) {
  sellBatch(s, selectQuantity(s, id, qty, tradable))
}
