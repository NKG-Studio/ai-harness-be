import { catalog, requireValid } from './catalog.mjs'
import { available, count, merge, split, usableCount, useBatch } from './inventory.mjs'
import { equip, remove } from './equipment.mjs'
import { buy, sellBatch } from './shop.mjs'
import { ready } from './quest.mjs'
import { openProfile } from './profile.mjs'
import { save } from './storage.mjs'

const $ = selector => document.querySelector(selector)
const locked = fn => navigator.locks.request('bag.v2', fn)

function element(tag, text, cls) {
  const el = document.createElement(tag)
  if (text !== undefined) el.textContent = text
  if (cls) el.className = cls
  return el
}

function icon(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const use = document.createElementNS(svg.namespaceURI, 'use')
  use.setAttribute('href', catalog[id].kind === 'weapon' ? '#sword' : '#potion')
  svg.setAttribute('class', `icon i${id}`)
  svg.setAttribute('aria-hidden', 'true')
  svg.append(use)
  return svg
}

function status(text, error = false) {
  $('#status').textContent = text
  $('#status').classList.toggle('error', error)
}

function start({ state: s, persist }) {
  const selected = new Map()
  let expiryTimer
  function act(fn, message) {
    try {
      fn()
      selected.clear()
      render()
      status(`${message} · 进度未保存`)
    } catch (e) {
      status(e.message === 'gold' ? '金币不足' : e.message, true)
    }
  }

  function lines() {
    return Array.from(selected, ([uid, input]) => ({ uid, qty: input.valueAsNumber }))
  }

  function summary() {
    const total = lines().reduce((sum, line) => sum + line.qty, 0)
    $('#selection').textContent = `已选 ${selected.size} 堆 · ${Number.isSafeInteger(total) && total > 0 ? total : 0} 件`
    $('#merge').disabled = selected.size !== 2
    $('#sell').disabled = $('#use').disabled = !selected.size
  }

  function row(item, worn, now) {
    const { id, uid, boundTo, expiresAt, qty, affixes } = item
    const { name, limit } = catalog[id]
    const box = element('div', undefined, 'row')
    const detail = element('div', undefined, 'detail')
    detail.append(element('b', name), element('small', `#${uid}`))
    if (affixes) detail.append(element('div', affixes.map(a => `${a.stat} +${a.value}`).join(' / '), 'affix'))
    const meta = element('div', undefined, 'meta')
    meta.append(element('span', boundTo ? `绑定 ${boundTo}` : '未绑定', boundTo ? 'bound' : ''))
    const time = element('span')
    meta.append(' · ', time)
    detail.append(meta)
    box.append(icon(id), detail)
    const action = element('button')
    function refresh(t) {
      const expired = expiresAt !== null && expiresAt <= t
      time.textContent = expiresAt === null ? '永久' : `${expired ? '已过期' : '到期'} ${new Date(expiresAt).toLocaleString('zh-CN')}`
      time.classList.toggle('expired', expired)
      if (affixes && !worn) action.disabled = !available(s, item, t)
    }
    refresh(now)
    box.refresh = refresh
    if (worn) {
      action.textContent = '卸下'
      action.onclick = () => act(() => remove(s), `已卸下 #${uid}`)
    } else {
      const check = element('input')
      check.type = 'checkbox'
      check.setAttribute('aria-label', `选择 ${uid}`)
      const input = element('input', undefined, 'qty')
      input.type = 'number'
      input.min = 1
      input.max = qty
      input.value = 1
      input.disabled = limit === 1
      input.setAttribute('aria-label', `${uid} 数量`)
      input.oninput = summary
      check.onchange = () => {
        if (check.checked) selected.set(uid, input)
        else selected.delete(uid)
        summary()
      }
      box.prepend(check)
      box.append(element('span', `${qty} / ${limit}`, 'stack'), input)
      if (affixes) {
        action.textContent = s.weapon ? '换装' : '穿戴'
        action.onclick = () => act(() => equip(s, uid), `已穿戴 #${uid}`)
      } else {
        action.textContent = '拆分'
        action.disabled = qty < 2
        action.onclick = () => act(() => split(s, uid, input.valueAsNumber), `已拆分 #${uid}`)
      }
    }
    box.append(action)
    return box
  }

  function updateTime(now) {
    clearTimeout(expiryTimer)
    const n = usableCount(s, 101, now)
    $('#task').textContent = `${n} / 3 · ${ready(s, now) ? '已达成' : '未达成'}`
    $('progress').value = n
    let next = Infinity
    for (const item of s.items) if (item.expiresAt > now) next = Math.min(next, item.expiresAt)
    if (s.weapon?.expiresAt > now) next = Math.min(next, s.weapon.expiresAt)
    if (next < Infinity) expiryTimer = setTimeout(() => {
      const t = Date.now()
      document.querySelectorAll('.row').forEach(el => el.refresh(t))
      updateTime(t)
    }, Math.min(next - now, 2147483647))
  }

  function render() {
    const now = Date.now()
    $('#hero').textContent = s.characterId
    $('#gold').textContent = `${s.gold} 金`
    $('#weapon').replaceChildren(s.weapon ? row(s.weapon, true, now) : element('p', '尚未穿戴武器'))
    $('#summary').textContent = `治疗 ${count(s, 101)} · 解毒 ${count(s, 102)} · 武器 ${count(s, 201)}`
    const rows = $('#rows')
    rows.replaceChildren()
    for (const item of s.items) rows.append(row(item, false, now))
    if (!s.items.length) rows.append(element('p', '背包为空，可从商店补充物资。'))
    updateTime(now)
    summary()
  }

  for (const [key, cfg] of Object.entries(catalog)) {
    const id = Number(key)
    const goods = element('div', undefined, 'goods')
    const button = element('button', '购买')
    button.setAttribute('aria-label', `购买${cfg.name}`)
    button.onclick = () => act(() => {
      const term = Number($('#term').value)
      buy(s, id, 1, { boundTo: $('#bind').checked ? s.characterId : null, expiresAt: term ? Date.now() + term * 1000 : null })
    }, `已购买${cfg.name}`)
    goods.append(icon(id), cfg.name, button)
    $('#goods').append(goods)
  }
  $('#use').onclick = () => act(() => useBatch(s, lines()), '已使用所选药水')
  $('#sell').onclick = () => act(() => sellBatch(s, lines()), '已出售所选物品')
  $('#merge').onclick = () => act(() => {
    const [a, b] = lines()
    merge(s, a.uid, b.uid, a.qty)
  }, '已合并所选药水')
  $('#save').onclick = async () => {
    try {
      await locked(persist)
      status('进度已保存')
    } catch (e) { status(`保存失败：${e.message}`, true) }
  }
  $('#backup').onclick = () => {
    const a = element('a')
    a.href = URL.createObjectURL(new Blob([save(s)], { type: 'application/json' }))
    a.download = `bag-v2-${Date.now()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  render()
  $('main').hidden = $('#backup').hidden = $('#save').disabled = false
  status('已读取进度 · 未绑定物品每件可售 5 金')
}

try {
  start(await locked(() => openProfile(localStorage, async () => {
    const result = await fetch('save.json')
    requireValid(result.ok, '初始存档读取失败')
    return result.text()
  })))
} catch (e) { status(`读取失败，已停止操作。请保留原档：${e.message}`, true) }
