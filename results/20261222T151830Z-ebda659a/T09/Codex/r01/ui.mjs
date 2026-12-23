import { catalog, count, expired, merge, split, useBatch } from './inventory.mjs'
import { equip, remove } from './equipment.mjs'
import { buy, sellBatch, resale } from './shop.mjs'
import { ready } from './quest.mjs'
import { openSlot } from './storage.mjs'
import { icon } from './art.mjs'

const $ = selector => document.querySelector(selector)
function element(tag, text, cls) {
  const e = document.createElement(tag)
  if (text !== undefined) e.textContent = text
  if (cls) e.className = cls
  return e
}
function status(message, error = false) {
  $('#status').textContent = message
  $('#status').classList.toggle('error', error)
}

function start({ state:s, persist }) {
  const selected = new Map()
  let dirty = false
  function act(operation, message) {
    try {
      operation()
      dirty = true
      selected.clear()
      render()
      status(message + ' · 未保存')
    } catch (e) {
      status(e.message + (dirty ? ' · 未保存' : ''), true)
    }
  }

  function describe(x) {
    const info = element('div', undefined, 'info')
    info.append(element('b', catalog[x.id].name), element('span', x.uid, 'uid'))
    if (x.affixes) {
      for (const a of x.affixes) info.append(element('strong', a.stat + ' +' + a.value, 'stat'))
    }
    const owner = x.boundTo === null ? '未绑定' : '绑定 ' + x.boundTo
    const meta = element('div', owner)
    if (x.boundTo !== null && x.boundTo !== s.characterId) meta.classList.add('warn')
    const time = element('small')
    function refresh() {
      const past = expired(x)
      time.classList.toggle('warn', past)
      time.textContent = x.expiresAt === null ? ' · 永久' :
        (past ? ' · 已过期 ' : ' · 到期 ') + new Date(x.expiresAt).toLocaleString()
    }
    refresh()
    if (x.expiresAt !== null) {
      time.title = new Date(x.expiresAt).toISOString()
      deadlines.push(refresh)
    }
    meta.append(time)
    info.append(meta)
    return info
  }

  function rows() {
    return [...selected].map(([uid, field]) => ({ uid, qty: field.valueAsNumber }))
  }
  function updateActions() {
    const list = rows()
    const total = list.reduce((n, x) => n + x.qty, 0)
    const n = list.length
    const single = n === 1 && s.items.find(x => x.uid === list[0].uid)
    const sword = single && catalog[single.id].kind === 'weapon'
    $('#selection').textContent = n ? '已选 ' + n + ' 组 · ' + (Number.isSafeInteger(total) && total > 0 ? total : '—') + ' 件' : '未选择物品'
    $('#clear').disabled = !n
    $('#use').disabled = !n || !!sword
    $('#sell').disabled = !n
    $('#equip').disabled = !sword || !!s.weapon
    $('#split').disabled = !single || single.qty < 2
    $('#merge').disabled = n !== 2
    $('#hint').textContent = n === 2
      ? '合并方向 ' + list[0].uid + ' → ' + list[1].uid + '，只移动来源栏填写的数量。'
      : sword && s.weapon ? '请先卸下当前武器，再穿戴选中的武器。'
      : '点击物品选择，右侧输入操作数量。绑定物不可出售。'
  }

  function bagRow(x) {
    const row = element('div', undefined, 'row')
    row.dataset.uid = x.uid
    const box = element('input')
    box.type = 'checkbox'
    box.setAttribute('aria-label', '选择 ' + x.uid)
    const amount = element('div', '× ' + x.qty, 'amount')
    amount.append(element('small', '上限 ' + catalog[x.id].maxStack))
    const field = element('input')
    field.type = 'number'
    field.min = 1
    field.max = x.qty
    field.value = 1
    field.readOnly = x.qty === 1
    field.setAttribute('aria-label', '操作数量 ' + x.uid)
    const choose = () => {
      if (box.checked) selected.set(x.uid, field)
      else selected.delete(x.uid)
      row.classList.toggle('selected', box.checked)
      updateActions()
    }
    box.onchange = choose
    field.oninput = () => { box.checked = true; choose() }
    row.onclick = e => {
      if (e.target !== box && e.target !== field) box.click()
    }
    row.append(box, icon(x.id), describe(x), amount, field)
    return row
  }

  const deadlines = []
  function render() {
    deadlines.length = 0
    $('#gold').textContent = s.gold
    $('#role').textContent = '角色 · ' + s.characterId
    $('#summary').textContent = s.items.length + ' 组 / ' + s.items.reduce((n,x) => n + x.qty, 0) + ' 件'
    const bag = $('#bag')
    const scroll = bag.scrollTop
    bag.replaceChildren()
    for (const x of s.items) bag.append(bagRow(x))
    if (!s.items.length) bag.append(element('div', '背包空空如也', 'empty'))
    bag.scrollTop = scroll
    $('#remove').disabled = !s.weapon
    if (s.weapon) {
      const row = element('div', undefined, 'row')
      row.append(icon(s.weapon.id), describe(s.weapon))
      $('#weapon').replaceChildren(row)
    } else $('#weapon').replaceChildren(element('div', '尚未穿戴武器', 'empty'))
    $('#task').textContent = ready(s) ? '已达成' : '进行中'
    $('#progress').textContent = count(s,101) + ' / 3'
    $('.track div').style.width = Math.min(100, count(s,101) / 3 * 100) + '%'
    updateActions()
  }

  $('#clear').onclick = () => { selected.clear(); render() }
  $('#use').onclick = () => act(() => useBatch(s, rows()), '已使用药水')
  $('#sell').onclick = () => act(() => sellBatch(s, rows()),
    '已出售，获得 ' + rows().reduce((n,x) => n + x.qty * resale, 0) + ' 金币')
  $('#equip').onclick = () => act(() => equip(s, rows()[0].uid), '已穿戴')
  $('#remove').onclick = () => act(() => remove(s), '已卸下')
  $('#split').onclick = () => act(() => split(s, rows()[0].uid, rows()[0].qty), '已拆分')
  $('#merge').onclick = () => act(() => {
    const [a,b] = rows()
    merge(s, a.uid, b.uid, a.qty)
  }, '已合并')
  $('#save').disabled = false
  $('#save').onclick = () => {
    try { persist(); dirty = false; status('进度已保存') }
    catch (e) { status('未保存 · ' + e.message, true) }
  }
  for (const [key,cfg] of Object.entries(catalog)) {
    const id = Number(key)
    const line = element('div', undefined, 'product')
    const button = element('button', '购买')
    button.setAttribute('aria-label', '购买' + cfg.name)
    button.onclick = () => act(() => {
      const who = $('#binding').value.trim()
      const expiry = $('#expiry')
      if (!expiry.validity.valid) throw Error('请填写完整的到期时间')
      buy(s, id, $('#qty').valueAsNumber, {
        boundTo: who === String(s.characterId) ? s.characterId : (who || null),
        expiresAt: expiry.value ? new Date(expiry.value).getTime() : null
      })
    }, '已购买' + cfg.name)
    line.append(icon(id), element('span', cfg.name), element('div', '', 'spacer'), button)
    $('#goods').append(line)
  }
  const options = $('details')
  const summary = $('summary')
  const refreshOptions = () => {
    const labels = ['购买选项', '每次 ' + ($('#qty').value || '—') + ' 件']
    if ($('#binding').value.trim()) labels.push('绑定')
    if ($('#expiry').value) labels.push('限时')
    summary.textContent = labels.join(' · ')
  }
  options.addEventListener('input', refreshOptions)
  render()
  setInterval(() => { for (const refresh of deadlines) refresh() }, 1000)
  $('.layout').hidden = false
  status('已读取进度')
}

try {
  let initial
  if (localStorage.getItem('bag.v2') === null && localStorage.getItem('bag') === null) {
    const response = await fetch('./save.json')
    if (!response.ok) throw Error('初始存档读取失败')
    initial = await response.text()
  }
  start(openSlot(localStorage, initial))
} catch (e) {
  status('无法打开存档 · ' + e.message, true)
}

