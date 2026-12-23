import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { change, count, grant, merge, split, use, useBatch, useById } from './inventory.mjs'
import { equip, remove } from './equipment.mjs'
import { buy, sell, sellBatch } from './shop.mjs'
import { load, save, openSlot } from './storage.mjs'
import { ready } from './quest.mjs'

const legacy = readFileSync(new URL('./save.json', import.meta.url),'utf8')
const fresh = (extra = {}) => load(JSON.stringify({version:1,items:{},gold:100,...extra}))
const row = (uid, qty = 1) => ({uid,qty})
const quantities = s => s.items.map(x => x.qty)
function unchanged(s, fn) {
  const before = structuredClone(s)
  assert.throws(fn)
  assert.deepEqual(s,before)
  assert.equal(save(s),save(before))
}

test('旧档含独立装备槽，迁移和反复读写均不调用随机源', t => {
  t.mock.method(Math,'random',() => { throw Error('不允许重抽') })
  const old = { items:{101:23,201:2}, weapon:201, characterId:'r', questLog:[3] }
  let s = fresh(old)
  assert.deepEqual(quantities(s),[10,10,3,1,1])
  assert.equal(count(s,201),2)
  assert.equal(s.weapon.id,201)
  assert.equal(new Set([...s.items,s.weapon].map(x=>x.uid)).size,6)
  assert.deepEqual(s.questLog,[3])
  assert.deepEqual(s,fresh(old))
  const initial = save(s)
  for (let i=0; i<10; i++) s=load(save(s))
  assert.equal(save(s),initial)
  remove(s)
  assert.equal(count(s,201),3)
  const onlyWorn = fresh({items:{101:0,201:0},weapon:201})
  assert.equal(count(onlyWorn,201),0)
  remove(onlyWorn)
  assert.equal(count(onlyWorn,201),1)
})

test('新武器逐件抽取，指定穿卸保留全部属性和 ID，已售编号不复用', t => {
  const seq = [0,0,0.99,0.99,0.5,0.5]
  t.mock.method(Math,'random',() => seq.shift())
  const s = fresh()
  buy(s,201,2)
  const [a,b] = structuredClone(s.items)
  assert.deepEqual(a.affixes,[{stat:'力量',value:1}])
  assert.deepEqual(b.affixes,[{stat:'耐力',value:10}])
  unchanged(s,()=>merge(s,a.uid,b.uid))
  unchanged(s,()=>split(s,a.uid,1))
  equip(s,b.uid)
  equip(s)
  assert.deepEqual(s.weapon,b)
  unchanged(s,()=>equip(s,a.uid))
  unchanged(s,()=>sellBatch(s,[row(a.uid),row(b.uid)]))
  sell(s,201)
  unchanged(s,()=>sell(s,201))
  const restored = load(save(s))
  remove(restored)
  remove(restored)
  assert.deepEqual(restored.items,[b])
  buy(restored,201)
  assert.equal(restored.items[1].uid,'i3')
  assert.equal(restored.gold,75)
  assert.equal(seq.length,0)
})

test('不同上限，按绑定与精确期限补堆，持有量与可用量分开', () => {
  const s = fresh()
  grant(s,101,1,{expiresAt:0})
  grant(s,101,1,{boundTo:'other'})
  grant(s,101,1,{boundTo:'hero'})
  assert(ready(s))
  unchanged(s,()=>use(s,2))
  use(s)
  assert(!ready(s))
  change(s,101,12)
  change(s,101,1)
  grant(s,102,6)
  grant(s,102,3,{expiresAt:50})
  grant(s,102,4,{expiresAt:51})
  grant(s,102,1,{expiresAt:50})
  assert.deepEqual(quantities(s),[1,1,10,3,5,1,4,4])
  assert.equal(count(s,'101'),15)
  assert.equal(count(s,999),0)
  use(s,11)
  assert.deepEqual(quantities(s),[1,1,2,5,1,4,4])
  useById(s,102,6,49)
  assert.deepEqual(quantities(s),[1,1,2,5,1,2])
  change(s,101,-2)
  unchanged(s,()=>change(s,101,-1))
  assert.equal(count(s,101),2)
})

test('拆分保留元数据、部分合并、满堆失败和整堆转移', () => {
  const s = fresh()
  const attrs = {boundTo:'hero',expiresAt:44}
  grant(s,101,12,attrs)
  const id = split(s,'i1',3)
  assert.deepEqual(s.items[2],{...attrs,id:101,qty:3,uid:id})
  unchanged(s,()=>merge(s,'i1','i1'))
  unchanged(s,()=>merge(s,id,'i2',4))
  merge(s,id,'i2',2)
  assert.deepEqual(quantities(s),[7,4,1])
  unchanged(s,()=>merge(s,'i2','i1'))
  merge(s,id,'i1')
  assert.deepEqual(quantities(s),[8,4])
  assert.equal(count(s,101),12)
  grant(s,101,1,{...attrs,expiresAt:45})
  grant(s,101,1,{...attrs,boundTo:'other'})
  grant(s,101,1,{expiresAt:44})
  grant(s,102,1,attrs)
  for (const x of s.items.slice(2)) unchanged(s,()=>merge(s,x.uid,'i2'))
  unchanged(s,()=>split(s,'i2',4))
  unchanged(s,()=>split(s,id,1))
})

test('批量使用或出售任一行非法时全状态不变，拒绝重复实例', () => {
  const s = load(legacy)
  grant(s,102,2,{expiresAt:100})
  grant(s,101,3,{boundTo:'other'})
  grant(s,102,1,{boundTo:'hero'})
  for (const invalid of [[],null,[null],[row('i1'),row('i1')],[row('i1'),row('i4',3)],
    [row('i1'),row('missing')],[row('i1'),row('i5')],[row('i1'),{uid:'i4'}]]) {
    unchanged(s,()=>useBatch(s,invalid,99))
    unchanged(s,()=>sellBatch(s,invalid))
  }
  unchanged(s,()=>useBatch(s,[row('i1'),row('i2')],99))
  unchanged(s,()=>useBatch(s,[row('i1'),row('i4')],100))
  unchanged(s,()=>sellBatch(s,[row('i1'),row('i6')]))
  assert.equal(useBatch(s,[row('i1',2),row('i4'),row('i6')],99),4)
  assert.equal(sellBatch(s,[row('i4'),row('i2'),row('i1')]),15)
  assert.equal(s.gold,115)
  assert.deepEqual(s.items.map(x=>x.uid),['i3','i5'])
  unchanged(s,()=>sell(s,101))
})

test('过期边界、角色检查、默认穿戴和出售跳过不合格实例', () => {
  const s=fresh()
  grant(s,201,1,{boundTo:'other'})
  grant(s,201,1,{expiresAt:0})
  grant(s,201,1,{boundTo:'hero',expiresAt:500})
  grant(s,101)
  unchanged(s,()=>equip(s,'i1',0))
  unchanged(s,()=>equip(s,'i2',0))
  unchanged(s,()=>equip(s,'i3',500))
  unchanged(s,()=>equip(s,'i4',499))
  unchanged(s,()=>equip(s))
  equip(s,undefined,499)
  assert.equal(s.weapon.uid,'i3')
  remove(s)
  unchanged(s,()=>sell(s,201,2))
  sell(s,201)
  assert.deepEqual(s.items.map(x=>x.uid),['i1','i4','i3'])
  unchanged(s,()=>sell(s,201))
})

test('数量、配置、属性、余额和安全整数边界校验', () => {
  const s=load(legacy)
  for (const n of [0,-1,0.5,NaN,Infinity,2**53,'1',null]) {
    for (const fn of [()=>buy(s,101,n),()=>sell(s,101,n),()=>grant(s,101,n),
      ()=>useBatch(s,[row('i1',n)]),()=>split(s,'i1',n)]) unchanged(s,fn)
  }
  for (const attrs of [{boundTo:''},{expiresAt:-1},{expiresAt:'0'},{uid:'i1'},{affixes:[]}]) {
    unchanged(s,()=>buy(s,201,1,attrs))
  }
  unchanged(s,()=>buy(s,999))
  unchanged(s,()=>buy(s,101,11))
  unchanged(s,()=>change(s,101,-4))
  unchanged(s,()=>grant(s,201,Number.MAX_SAFE_INTEGER))
  s.gold=Number.MAX_SAFE_INTEGER
  unchanged(s,()=>sell(s,101))
  s.nextUid=Number.MAX_SAFE_INTEGER-1
  unchanged(s,()=>buy(s,201,2))
})

test('损坏或未来版本不猜测修复，不重抽缺失词条', () => {
  for (const obj of [{version:3},{version:1,items:{201:-1},gold:10},
    {version:1,items:{999:2},gold:0},{version:1,items:{},gold:0,weapon:101}]) {
    assert.throws(()=>load(JSON.stringify(obj)))
  }
  for (const corrupt of [
    s=>s.weapon=s.items[1],s=>s.nextUid=3,s=>s.items[1].qty=2,
    s=>s.items[0].qty=11,s=>delete s.items[1].affixes,s=>s.items[1].affixes[0].value=0,
    s=>s.items[1].uid='i3',s=>s.items[1].boundTo=false,s=>s.items[0].extra=3
  ]) {
    const s=load(legacy)
    corrupt(s)
    assert.throws(()=>save(s))
    assert.throws(()=>load(JSON.stringify(s)))
  }
})

test('备份写入优先，失败可重试，旧页不能覆盖新版，坏档不降级', () => {
  const slots = new Map([['bag',legacy]])
  let fail='bag.v1.backup'
  const storage = {
    getItem:k=>slots.get(k) ?? null,
    setItem(k,v){ if(k===fail) throw Error('quota'); slots.set(k,v) }
  }
  assert.throws(()=>openSlot(storage),/quota/)
  assert.equal(slots.size,1)
  fail='bag.v2'
  assert.throws(()=>openSlot(storage),/quota/)
  assert.equal(slots.get('bag.v1.backup'),legacy)
  fail=null
  const a=openSlot(storage), b=openSlot(storage)
  use(a.state)
  a.persist()
  assert.throws(()=>b.persist())
  assert.equal(count(openSlot(storage).state,101),2)
  assert.equal(slots.get('bag'),legacy)
  for (const bad of ['bad','',legacy]) {
    slots.set('bag.v2',bad)
    assert.throws(()=>openSlot(storage))
    assert.equal(slots.get('bag.v2'),bad)
  }
})


test('连续混合操作，每步核对独立账本、实例属性与序列化往返', () => {
  let s = fresh({gold:10000})
  let seed = 909
  const pick = n => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
    return Math.floor(seed / 4294967296 * n)
  }
  let gold = s.gold
  const potions = {101:0,102:0}
  const weapons = new Map()
  const seen = new Set()
  for (let i=0; i<400; i++) {
    const action = pick(8)
    const x = s.items[pick(s.items.length)]
    const n = x ? pick(x.qty)+1 : 1
    if (!x || action < 3) {
      const id = [101,102,201][pick(3)]
      const qty = id === 201 ? 1 : 1+pick(12)
      const added = buy(s,id,qty)
      gold -= qty*10
      if (id === 201) {
        const uid = added[0].uid
        assert(!seen.has(uid))
        seen.add(uid)
        weapons.set(uid,structuredClone(s.items.find(a=>a.uid===uid)))
      } else potions[id]+=qty
    } else if (action === 3) {
      sellBatch(s,[row(x.uid,n)])
      gold += n*5
      if (x.id === 201) weapons.delete(x.uid)
      else potions[x.id]-=n
    } else if (action === 4 && x.id !== 201) {
      useBatch(s,[row(x.uid,n)])
      potions[x.id]-=n
    } else if (action === 5 && x.qty > n) {
      split(s,x.uid,n)
    } else if (action === 6 && x.id !== 201) {
      const target = s.items.find(y=>y.id===x.id && y!==x && y.qty+n <= (x.id===101 ? 10 : 5))
      if (target) merge(s,x.uid,target.uid,n)
    } else if (s.weapon) remove(s)
    else if (s.items.some(y=>y.id===201)) equip(s)
    const restored = load(save(s))
    assert.deepEqual(restored,s)
    s=restored
    assert.equal(s.gold,gold)
    for (const id of [101,102]) assert.equal(count(s,id),potions[id])
    const all = s.items.filter(y=>y.id===201)
    if (s.weapon) all.push(s.weapon)
    assert.deepEqual(new Map(all.map(w=>[w.uid,w])),weapons)
  }
})
