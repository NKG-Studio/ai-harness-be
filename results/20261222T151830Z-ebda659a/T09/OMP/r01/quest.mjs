import { usableCount } from './inventory.mjs'

export const ready = (s, now = Date.now()) => usableCount(s, 101, now) >= 3
