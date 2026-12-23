import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { batch } from './batch.mjs'
import { change, count, grant, merge, split, usableCount, use, useBatch } from './inventory.mjs'
import { equip, remove } from './equipment.mjs'
import { ready } from './quest.mjs'
import { buy, sell, sellBatch } from './shop.mjs'
import { load, save } from './storage.mjs'
import { openProfile } from './profile.mjs'

const initial = readFileSync(new URL('save.json', import.meta.url), 'utf8')
const legacy = (items = {}, extra = {}) => JSON.stringify({ version: 1, items, gold: 100, ...extra })
const line = (uid, qty = 1) => ({ uid, qty })
function unchanged(s, fn) {
  const before = structuredClone(s)
  assert.throws(fn)
  assert.deepEqual(s, before)
}

test('v1 re-import and v2 round trips preserve counters, worn sword, metadata and rolls', () => {
  const raw = legacy({ 101: 21, 201: 2 }, { weapon: 201, progress: { level: 4 } })
  const s = load(raw)
  assert.equal(s.version, 2)
  assert.deepEqual(s.items.map(x => x.qty), [10, 10, 1, 1, 1])
  assert.equal(count(s, '101'), 21)
  assert.equal(count(s, 201), 2)
  assert.equal(s.weapon.id, 201)
  assert.equal(s.progress.level, 4)
  assert.equal(new Set([...s.items, s.weapon].map(x => x.uid)).size, 6)
  assert.deepEqual(load(raw), s)
  for (let i = 0; i < 3; i++) assert.deepEqual(load(save(s)), s)
  const wornOnly = load(legacy({ 201: 0 }, { weapon: 201 }))
  assert.equal(count(wornOnly, 201), 0)
  remove(wornOnly)
  assert.equal(count(wornOnly, 201), 1)
})

test('two swords roll independently; equip, swap, remove and targeted sale preserve identity', () => {
  const s = load(legacy())
  const rolls = [0, 0.11, 0.99, 0.99]
  grant(s, 201, 2, {}, () => rolls.shift())
  const [a, b] = structuredClone(s.items)
  assert.deepEqual(a.affixes, [{ stat: '攻击', value: 2 }])
  assert.deepEqual(b.affixes, [{ stat: '破甲', value: 10 }])
  assert.notEqual(a.uid, b.uid)
  assert.notEqual(s.items[0].affixes, s.items[1].affixes)
  unchanged(s, () => merge(s, a.uid, b.uid))
  unchanged(s, () => split(s, b.uid, 1))
  equip(s, b.uid)
  equip(s)
  assert.deepEqual(s.weapon, b)
  assert.equal(count(s, 201), 1)
  unchanged(s, () => sellBatch(s, [line(b.uid)]))
  equip(s, a.uid)
  assert.deepEqual(s.weapon, a)
  assert.deepEqual(s.items, [b])
  const again = load(save(s))
  remove(again)
  remove(again)
  assert.deepEqual(again.items, [b, a])
  sellBatch(again, [line(a.uid)])
  assert.deepEqual(again.items, [b])
  assert.equal(again.gold, 105)
  buy(again, 201)
  assert.notEqual(again.items[1].uid, a.uid)
  assert.equal(again.gold, 95)
})

test('different limits, auto-filling compatible stacks only, partial and whole moves', () => {
  const s = load(legacy())
  change(s, 101, 11)
  change(s, 102, 6)
  change(s, 101, 2, { boundTo: 'hero', expiresAt: 50 })
  change(s, 101, 2, { boundTo: 'hero', expiresAt: 51 })
  change(s, 101, 2, { boundTo: 'other', expiresAt: 50 })
  change(s, 101, 2, { expiresAt: 50 })
  change(s, 101, 1, { boundTo: 'hero', expiresAt: 50 })
  assert.deepEqual(s.items.map(x => x.qty), [10, 1, 5, 1, 3, 2, 2, 2])
  for (const target of ['i5', 'i6', 'i7', 'i8', 'i2', 'i4', 'unknown']) unchanged(s, () => merge(s, 'i5', target))
  unchanged(s, () => merge(s, 'i2', 'i1'))
  unchanged(s, () => split(s, 'i5', 3))
  const uid = split(s, 'i5', 2)
  assert.deepEqual(s.items.at(-1), { uid, qty: 2, id: 101, boundTo: 'hero', expiresAt: 50 })
  merge(s, uid, 'i5', 1)
  assert.equal(s.items.at(-1).qty, 1)
  merge(s, uid, 'i5')
  assert.equal(s.items[4].qty, 3)
  unchanged(s, () => merge(s, uid, 'i5'))
  assert.deepEqual(load(save(s)), s)
  assert.equal(count(s, 101), 20)
  assert.equal(count(s, 102), 6)
})

test('ownership differs from task progress and eligible inventory; exact expiry is invalid', () => {
  const s = load(legacy({ 101: 1 }))
  grant(s, 101, 1, { boundTo: s.characterId })
  grant(s, 101, 1, { expiresAt: 100 })
  grant(s, 101, 4, { boundTo: 'other' })
  assert.equal(count(s, 101), 7)
  assert.equal(usableCount(s, 101, 99), 3)
  assert.equal(ready(s, 99), true)
  assert.equal(ready(s, 100), false)
  unchanged(s, () => use(s, 3, 100))
  unchanged(s, () => useBatch(s, [line('i1'), line('i3')], 100))
  unchanged(s, () => useBatch(s, [line('i1'), line('i4')], 90))
  use(s, 2, 100)
  assert.equal(count(s, 101), 5)
  assert.equal(usableCount(s, 101, 100), 0)
  sell(s, 101)
  assert.equal(s.gold, 105)
  unchanged(s, () => sell(s, 101))
  unchanged(s, () => change(s, 101, -1))
})

test('expired or foreign weapon cannot replace a valid weapon; expired equipment can be removed', () => {
  const s = load(legacy())
  grant(s, 201, 1, { boundTo: 'other' })
  grant(s, 201, 1, { expiresAt: 0 })
  grant(s, 201, 1, { boundTo: 'hero', expiresAt: 10 })
  equip(s, undefined, 9)
  assert.equal(s.weapon.uid, 'i3')
  unchanged(s, () => equip(s, 'i1', 9))
  unchanged(s, () => equip(s, 'i2', 9))
  const next = load(save(s))
  remove(next)
  unchanged(next, () => equip(next, 'i3', 10))
  unchanged(next, () => sellBatch(next, [line('i2'), line('i3')]))
  sell(next, 201)
  assert.deepEqual(next.items.map(x => x.uid), ['i1', 'i3'])
})

test('invalid counts, duplicates, absent rows, overflow and late failures leave all state intact', () => {
  const s = load(initial)
  for (const qty of [0, -1, 0.5, '1', NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    unchanged(s, () => use(s, qty))
    unchanged(s, () => sell(s, 101, qty))
    unchanged(s, () => buy(s, 101, qty))
    unchanged(s, () => split(s, 'i1', qty))
    unchanged(s, () => useBatch(s, [line('i1', qty)]))
  }
  for (const lines of [[], [line('i1'), line('i1')], [line('i1'), line('i8')], [line('i1'), line('i2', 2)]]) {
    unchanged(s, () => useBatch(s, lines))
    unchanged(s, () => sellBatch(s, lines))
  }
  unchanged(s, () => useBatch(s, [line('i1'), line('i2')]))
  unchanged(s, () => equip(s, 'i1'))
  unchanged(s, () => buy(s, 101, 11))
  unchanged(s, () => buy(s, 999))
  unchanged(s, () => buy(s, 101, 1, { boundTo: '' }))
  unchanged(s, () => grant(s, 101, Number.MAX_SAFE_INTEGER))
  unchanged(s, () => change(s, 101, -4))
  s.gold = Number.MAX_SAFE_INTEGER
  unchanged(s, () => sellBatch(s, [line('i1'), line('i2')]))
})

test('mixed transactions commit all changes or none, including gold, UID sequence and equipment', () => {
  const s = load(initial)
  grant(s, 102, 3, { boundTo: 'hero' })
  const ops = [
    { type: 'split', uid: 'i1', qty: 1 },
    { type: 'equip', uid: 'i2' },
    { type: 'sell', lines: [line('i1'), line('i3')] },
    { type: 'use', lines: [line('i1'), line('i4', 2)] }
  ]
  unchanged(s, () => batch(s, [...ops, { type: 'sell', lines: [line('i4')] }]))
  unchanged(s, () => batch(s, [...ops, { type: 'remove', uid: 'i3' }]))
  batch(s, ops)
  assert.equal(s.weapon.uid, 'i2')
  assert.equal(s.gold, 110)
  assert.deepEqual(s.items.map(x => [x.uid, x.qty]), [['i4', 1], ['i5', 1]])
  grant(s, 101, 1)
  batch(s, [{ type: 'remove', uid: 'i2' }, { type: 'split', uid: 'i5', qty: 1 }, { type: 'merge', from: 'i6', to: 'i5' }])
  assert.equal(count(s, 101), 2)
  assert.equal(count(s, 201), 1)
  assert.equal(s.weapon, undefined)
  assert.deepEqual(load(save(s)), s)
})

test('unknown versions, damaged records, excessive expansion and UID collisions fail closed', () => {
  for (const raw of ['{', 'null', legacy({ 101: -1 }), legacy({ 201: 1.5 }), legacy({ 404: 1 }),
    legacy({ 201: 100001 }), legacy({}, { version: 3 }), legacy({}, { weapon: 101 })]) assert.throws(() => load(raw))
  for (const damage of [s => s.nextUid = 2, s => s.items[0].qty = 11, s => s.items[1].qty = 2,
    s => s.items[0].expiresAt = 'tomorrow', s => s.items[1].boundTo = 1, s => delete s.items[2].affixes,
    s => s.items[0].uid = 'i2', s => s.weapon = s.items[2], s => s.gold = -1]) {
    const s = load(initial)
    damage(s)
    assert.throws(() => save(s))
    assert.throws(() => load(JSON.stringify(s)))
  }
})

test('browser slots: v1 stays intact, v2 wins, stale saves and corruption never overwrite progress', async () => {
  const slots = new Map([['bag', initial]])
  const storage = { getItem: k => slots.get(k) ?? null, setItem: (k, value) => slots.set(k, value) }
  const a = await openProfile(storage)
  const b = await openProfile(storage)
  equip(a.state, 'i3')
  a.persist()
  assert.throws(() => b.persist())
  assert.deepEqual((await openProfile(storage)).state, a.state)
  assert.equal(slots.get('bag'), initial)
  for (const raw of ['', '{', initial, legacy({}, { version: 3 })]) {
    slots.set('bag.v2', raw)
    await assert.rejects(openProfile(storage))
    assert.equal(slots.get('bag.v2'), raw)
  }
  slots.delete('bag.v2')
  storage.setItem = () => { throw new Error('quota') }
  await assert.rejects(openProfile(storage), /quota/)
  assert.equal(slots.get('bag'), initial)
})
