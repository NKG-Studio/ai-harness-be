import {items, snapshot, preview, equip, unequip, fight, reset} from './game.mjs'
import {crest, icon, picture, sheet} from './art.mjs'

const el = id => document.getElementById(id)
const slots = {武器:'sword', 护甲:'shield', 饰品:'gem'}
const ranks = {普通:'common', 稀有:'rare', 史诗:'epic'}
const mobile = matchMedia('(max-width: 760px)')
const controls = [...document.querySelectorAll('select')]
let selected = 1
let battleGear, previousBattle
let noticeTimer

document.body.insertAdjacentHTML('afterbegin', sheet)
el('crest').innerHTML = crest
document.querySelectorAll('[data-icon]').forEach(node => node.insertAdjacentHTML('afterbegin', icon(node.dataset.icon)))
for (const control of controls) control.after(document.createRange().createContextualFragment(icon('down')))
function arrange() { el('worn').open = !mobile.matches }
mobile.addEventListener('change', arrange)
arrange()

function notify(text) {
  clearTimeout(noticeTimer)
  el('notice').textContent = text
  el('notice').classList.add('show')
  noticeTimer = setTimeout(() => el('notice').classList.remove('show'), 3000)
}
function statPair(item) {
  return `<span class="pair"><span aria-label="攻击 ${item.attack}">${icon('sword')}${item.attack}</span><span aria-label="防御 ${item.defense}">${icon('shield')}${item.defense}</span></span>`
}
function renderCharacter(state) {
  el('level').textContent = 'Lv. ' + state.level
  el('stats').innerHTML = `<span>${icon('sword')}攻击 <strong>${state.attack}</strong></span><span>${icon('shield')}防御 <strong>${state.defense}</strong></span>`
  el('filled').textContent = `${Object.values(state.gear).filter(id => id !== null).length} / ${Object.keys(slots).length}`
  el('slots').innerHTML = Object.entries(state.gear).map(([slot,id]) => {
    const item = items[id]
    return `<div class="slot ${item ? ranks[item.rarity] : 'vacant'}">
      <div class="thumb">${item ? picture(item) : icon(slots[slot])}</div>
      <div><div class="slot-meta">${slot} ${item ? `<span>${item.rarity}</span>${item.locked ? icon('lock') : ''}` : ''}</div>
      <b>${item?.name ?? '空槽'}</b>${item ? statPair(item) : ''}</div>
      <button data-slot="${slot}" aria-label="${slot} ${item?.name ?? '空'} / 卸下" ${item ? '' : 'disabled'}>卸下</button>
    </div>`
  }).join('')
}
function visibleItems() {
  const [slot,quality,sort] = controls
  const list = items.filter(i => (slot.value === '全部' || i.slot === slot.value) &&
    (quality.value === '全部' || i.rarity === quality.value))
  const key = ['', 'attack', 'defense'][sort.selectedIndex]
  if (key) list.sort((a,b) => b[key] - a[key])
  return list
}
function renderPack(state) {
  const list = visibleItems()
  if (!list.some(i => i.id === selected)) selected = list[0]?.id
  el('count').textContent = `${list.length} / ${items.length}`
  el('pack').innerHTML = list.length ? list.map(i => {
    const worn = state.gear[i.slot] === i.id
    const low = i.required > state.level
    const info = `${i.name}，${i.slot}，${i.rarity}，需要等级 ${i.required}，${low ? '等级不足' : '可穿戴'}${i.locked ? '，锁定防丢' : ''}${worn ? '，已装备' : ''}`
    return `<button class="tile ${ranks[i.rarity]} ${low ? 'low' : ''} ${i.name.length > 9 ? 'long' : ''}" data-id="${i.id}" aria-pressed="${selected === i.id}" aria-label="${info}" title="${info}">
      <span class="tile-meta"><span>${low ? icon('alert') : ''}Lv.${i.required}</span>${i.locked ? icon('lock') : ''}</span>
      <span class="illustration">${picture(i)}</span><b>${i.name}</b>
      <span class="tile-foot"><span>${i.rarity}</span>${worn ? `<span class="tick">${icon('check')}<span>已装备</span></span>` : ''}</span>
    </button>`
  }).join('') : `<div class="empty">${icon('pack')}<strong>没有符合条件的物品</strong><button id="clear">清除筛选</button></div>`
  renderPreview(state)
}
function choose(button) {
  el('pack').querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed', 'false')
  selected = Number(button.dataset.id)
  button.setAttribute('aria-pressed', 'true')
  renderPreview(snapshot())
  if (mobile.matches && el('equip').getBoundingClientRect().bottom > innerHeight) {
    el('equip').scrollIntoView({block:'end'})
  }
}
function itemCard(item, label, slot) {
  return `<div class="item-card ${item ? ranks[item.rarity] : 'vacant'}">
    <div class="which">${label}</div>
    <div class="item-head"><span class="thumb">${item ? picture(item) : icon(slots[slot])}</span>
      <div>${item ? `<span class="meta">${item.rarity} · Lv.${item.required}${item.locked ? icon('lock') : ''}</span>${statPair(item)}` : '无属性加成'}</div>
    </div><strong>${item?.name ?? '空槽'}</strong></div>`
}
function delta(n, inverted = false) {
  if (!n) return '<span class="flat">0</span>'
  return `<span class="${(n > 0) !== inverted ? 'gain' : 'loss'}">${icon(n > 0 ? 'up' : 'loss')}${n > 0 ? '+' : ''}${n}</span>`
}
// Display only. Actual combat results always come from snapshot().lastBattle.
function forecast({attack, defense}) { return [attack * 2, Math.max(0, 24 - defense)] }
function row(key, label, value, next, inverted = false) {
  return `<tr><th scope="row">${icon(key)}${label}</th><td>${value}</td><td>${next}</td><td>${delta(next - value, inverted)}</td></tr>`
}
function renderPreview(state) {
  const item = items[selected]
  const action = el('equip')
  if (!item) {
    el('category').textContent = ''
    el('candidate').innerHTML = `<div class="empty">${icon('compare')}没有可选物品</div>`
    action.disabled = true
    action.textContent = '请选择装备'
    return
  }
  const current = items[state.gear[item.slot]]
  const change = preview(item.id)
  const worn = item === current
  const next = {attack:state.attack + change.attack, defense:state.defense + change.defense}
  const [hit, hurt] = forecast(state)
  const [newHit, newHurt] = forecast(next)
  el('category').innerHTML = `${icon(slots[item.slot])}${item.slot}`
  const status = !change.allowed ? `${icon('alert')}等级不足 · 需要 Lv.${item.required}，当前 Lv.${state.level}` :
    item.locked ? `${icon('lock')}已锁定 · 只防误丢，${worn ? '仍可卸下' : '可正常穿戴'}` :
    worn ? `${icon('check')}已穿戴 · 可在当前装备中卸下` : `${icon('check')}可穿戴 · 需要 Lv.${item.required}`
  el('candidate').innerHTML = `<div class="duel">${itemCard(current,'当前装备',item.slot)}${icon('arrow')}${itemCard(item,'候选装备',item.slot)}</div>
    <table><thead><tr><th>角色总属性</th><th>当前</th><th>${change.allowed ? '换装后' : '假设穿戴'}</th><th>变化</th></tr></thead>
    <tbody>${row('sword','攻击',state.attack,next.attack)}${row('shield','防御',state.defense,next.defense)}</tbody>
    <tbody>${row('fight','造成伤害',hit,newHit)}${row('shield','受到伤害',hurt,newHurt,true)}</tbody></table>
    <div class="status ${!change.allowed ? 'low' : item.locked ? 'locked' : ''}">${status}</div>`
  action.disabled = worn || !change.allowed
  action.innerHTML = !change.allowed ? '等级不足' : worn ? `${icon('check')}已装备` : `${icon('helmet')}装备${item.slot}`
}
function renderBattle(state) {
  const stale = battleGear && Object.keys(slots).some(slot => state.gear[slot] !== battleGear.gear[slot])
  el('battle-state').textContent = stale ? '上次出战 · 装备已变更' : state.lastBattle ? '当前装备' : ''
  el('battle-state').classList.toggle('locked', !!stale)
  if (!state.lastBattle) {
    el('result').innerHTML = '<strong>尚未出战</strong><span>出战使用当前装备，候选装备不生效</span>'
    return
  }
  let detail = `出战属性 · 攻击 ${battleGear.attack}　防御 ${battleGear.defense}`
  if (previousBattle && !stale) {
    const [hit, hurt] = forecast(battleGear)
    const [oldHit, oldHurt] = forecast(previousBattle)
    detail = `较上场　造成 ${delta(hit-oldHit)}　受到 ${delta(hurt-oldHurt,true)}`
  }
  el('result').innerHTML = `<strong class="entry">${state.lastBattle}</strong><span>${detail}</span>`
}
function render() {
  const state = snapshot()
  renderCharacter(state)
  renderPack(state)
  renderBattle(state)
}
function changeNotice(action, before) {
  const after = snapshot()
  const signed = n => n > 0 ? '+' + n : n
  notify(`${action}　攻击 ${signed(after.attack-before.attack)}　防御 ${signed(after.defense-before.defense)}`)
}
function dismiss() {
  clearTimeout(noticeTimer)
  el('notice').classList.remove('show')
}
document.addEventListener('pointerdown', dismiss)
document.addEventListener('keydown', dismiss)
for (const control of controls) control.onchange = () => renderPack(snapshot())
el('pack').onclick = event => {
  const button = event.target.closest('button')
  if (!button) return
  if (button.id === 'clear') {
    el('quality').selectedIndex = el('slot').selectedIndex = 0
    renderPack(snapshot())
    el('pack').querySelector('button').focus()
  } else choose(button)
}
el('pack').onkeydown = event => {
  const step = {ArrowRight:1,ArrowLeft:-1,ArrowDown:3,ArrowUp:-3}[event.key]
  if (!step || !event.target.matches('.tile')) return
  event.preventDefault()
  const tiles = [...el('pack').querySelectorAll('.tile')]
  tiles[tiles.indexOf(event.target) + step]?.focus()
}
el('slots').onclick = event => {
  const button = event.target.closest('button')
  if (!button) return
  const before = snapshot()
  unequip(button.dataset.slot)
  render()
  changeNotice('已卸下' + button.dataset.slot, before)
  if (event.detail === 0) el('worn').querySelector('summary').focus({preventScroll:true})
}
el('equip').onclick = event => {
  const before = snapshot()
  equip(selected)
  render()
  changeNotice('已装备' + items[selected].slot, before)
  el('slots').querySelector(`[data-slot="${items[selected].slot}"]`).closest('.slot').classList.add('inscribed')
  if (event.detail === 0) el('pack').querySelector('[aria-pressed=true]').focus()
}
el('fight').onclick = () => {
  previousBattle = battleGear
  fight()
  battleGear = snapshot()
  renderBattle(battleGear)
  if (mobile.matches) el('result').scrollIntoView({block:'end'})
  notify(battleGear.lastBattle)
}
el('reset').onclick = () => {
  reset()
  selected = 1
  battleGear = previousBattle = null
  for (const control of controls) control.selectedIndex = 0
  arrange()
  render()
  if (mobile.matches) window.scrollTo(0,0)
  notify('已重置装备、背包筛选和战斗记录')
}
render()
