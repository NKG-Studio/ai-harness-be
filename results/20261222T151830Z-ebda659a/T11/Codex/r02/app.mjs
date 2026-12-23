import {items,snapshot,preview,equip,unequip,fight,reset} from './game.mjs'
import {defs,icon,picture} from './art.mjs'
document.body.insertAdjacentHTML('afterbegin',defs)
const $=id=>document.getElementById(id)
for(const e of document.querySelectorAll('[data-icon]')) e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon))
for(const e of document.querySelectorAll('label')) e.insertAdjacentHTML('beforeend',icon('down'))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function ink(element,frames,duration=330){
 if(reduced.matches||!element)return
 element.getAnimations().forEach(a=>a.cancel())
 element.animate(frames,{duration,easing:'cubic-bezier(.2,.7,.2,1)'})
}
const mobile=matchMedia('(max-width: 760px)')
let selected=1, notice='战斗记录', receipt=null
const sign=n=>n>0?'+'+n:String(n)
const tier=i=>['普通','稀有','史诗'].indexOf(i.rarity)
const hit=a=>2*a, hurt=d=>Math.max(0,24-d)
const equipped=i=>snapshot().gear[i.slot]===i.id
const delta=(n,inverse=false)=>`<b class="${n===0?'flat':(inverse?-n:n)>0?'up':'loss'}">${sign(n)}</b>`
const lock=i=>i.locked?icon('lock'):''
const long=i=>i.name.length>8?'long':''
const art=i=>`<div class="art q${tier(i)}">${picture(i.id)}</div>`
const stats=i=>`<span class="numbers">${icon('attack')}攻击 ${i.attack} ${icon('defense')}防御 ${i.defense}</span>`
const label=i=>[i.name,i.slot,i.rarity,'需要等级 '+i.required,i.locked?'已锁定，防误丢':'未锁定',equipped(i)?'已装备':preview(i.id).allowed?'可穿戴':'等级不足','攻击 '+i.attack,'防御 '+i.defense].join('，')
function focusItem(){
 const b=$('pack').querySelector('[aria-pressed=true]')||$('slot')
 b.focus({preventScroll:true})
 if(mobile.matches)document.querySelector('.inventory').scrollIntoView()
}
$('back').onclick=focusItem
$('expand').onclick=()=>{
 $('expand').setAttribute('aria-expanded',$('expand').getAttribute('aria-expanded')!=='true')
}
function row(i,candidate,title=candidate?'候选':'当前'){
 if(!i)return `<div class="itemRow"><div class="art empty">${icon('empty')}</div><div><span class="tag">${title}</span> 空槽<div class="meta">未装备 · 攻击 0　防御 0</div></div></div>`
 const state=title==='换装前'?'':equipped(i)?'已装备':preview(i.id).allowed?'可穿戴':'等级不足'
 return `<div class="itemRow q${tier(i)} ${long(i)} ${candidate?'new':''}">
 ${art(i)}<div class="detail"><div class="meta"><span class="tag">${title}</span><span class="rarity">${i.rarity}</span><span class="${state==='等级不足'?'loss':''}">需 Lv.${i.required}</span><span class="lockInfo">${lock(i)}${i.locked?'已锁定 · 防误丢':'未锁定'}</span></div>
 <strong>${i.name}</strong>
 <div class="meta">${stats(i)}<span class="${state==='等级不足'?'loss':state==='可穿戴'?'up':''}">${state}</span></div></div></div>`
}
function compare(){
 const i=items[selected],s=snapshot(),btn=$('equip')
 const applied=receipt&&receipt.id===selected
 $('compareTitle').querySelector('span').innerHTML=icon(applied?'check':'compare')+(applied?'换装结果':'装备对比')
 $('type').textContent=i?.slot||''
 if(!i){
  $('candidate').innerHTML='<p>没有可选物品</p>'
  $('changes').innerHTML=''
  btn.textContent='无可用装备'
  btn.disabled=true
  $('announce').textContent='没有可选物品'
  return
 }
 const change=preview(i.id),on=equipped(i),a=s.attack+change.attack,d=s.defense+change.defense
 const before=applied?receipt.prev:s
 $('candidate').innerHTML=applied
  ?row(items[before.gear[i.slot]],false,'换装前')+row(i,true,'当前')
  :row(items[s.gear[i.slot]],false)+row(i,true)
 const cells=[
 ['角色攻击',before.attack,a,'attack'],['角色防御',before.defense,d,'defense'],
 ['造成伤害',hit(before.attack),hit(a)],['受到伤害',hurt(before.defense),hurt(d)]
 ]
 $('changes').innerHTML=`<table aria-label="角色总属性与战斗预测"><thead><tr><th>角色总览</th><th>${applied?'换装前':'当前'}</th><th></th><th>${applied?'当前':change.allowed?'装备后':'假设装备'}</th><th>变化</th></tr></thead><tbody>${cells.map(([name,v,w,k],j)=>`<tr><th>${k?icon(k):''}${name}</th><td>${v}</td><td>${icon('arrow')}</td><td>${w}</td><td>${delta(w-v,j===3)}</td></tr>`).join('')}</tbody></table>`
 btn.disabled=on||!change.allowed
 btn.innerHTML=on?icon('check')+'已装备':change.allowed?icon('check')+(s.gear[i.slot]===null?'装备':'更换')+i.slot:'等级不足 · 需要 Lv.'+i.required
 $('announce').textContent=applied?'已装备'+i.name:label(i)+'。角色攻击变化 '+sign(change.attack)+'，防御变化 '+sign(change.defense)
}
function refreshPack(){
 const visible=items.filter(i=>($('slot').value==='全部'||i.slot===$('slot').value)&&($('quality').value==='全部'||i.rarity===$('quality').value))
 const key=['','attack','defense'][$('sort').selectedIndex]
 if(key)visible.sort((a,b)=>b[key]-a[key])
 if(!visible.some(i=>i.id===selected))selected=visible[0]?.id
 $('count').textContent=visible.length+' / '+items.length
 $('pack').replaceChildren(...visible.map(i=>{
  const b=document.createElement('button')
  b.className='card q'+tier(i)+' '+long(i)
  b.setAttribute('aria-label',label(i))
  b.setAttribute('aria-pressed',i.id===selected)
  b.innerHTML=`<span class="level ${preview(i.id).allowed?'':'loss'}">Lv.${i.required}</span>${lock(i)}
  <span class="specimen">${picture(i.id)}</span><span class="itemName">${i.name}</span><span class="badge">${equipped(i)?icon('check')+'已装备':preview(i.id).allowed?'': '等级不足'}</span>`
  b.onclick=event=>{
   receipt=null
   selected=i.id
   for(const card of $('pack').children) card.setAttribute('aria-pressed',card===b)
   b.classList.add('drawing')
   b.onanimationend=()=>b.classList.remove('drawing')
   compare()
   ink(document.querySelector('.new'),[{opacity:.5,transform:'translateY(-4px)'},{opacity:1,transform:'none'}])
   ink($('changes'),[{opacity:.45},{opacity:1}])
   if(mobile.matches){
    $('compareTitle').focus({preventScroll:true})
    document.querySelector('.comparePanel').scrollIntoView()
   }else if(event.detail===0&&!document.getElementById('equip').disabled)document.getElementById('equip').focus()
  }
  return b
 }))
 if(!visible.length){
  $('pack').innerHTML='<div class="emptyPack">没有符合条件的装备<button>清除筛选</button></div>'
  $('pack').querySelector('button').onclick=()=>{
   $('slot').selectedIndex=$('quality').selectedIndex=0
   refreshPack()
   $('slot').focus()
  }
 }
 compare()
}
function render(){
 const s=snapshot()
 $('stats').innerHTML=`<span>${icon('attack')}攻击 <b>${s.attack}</b></span><span>${icon('defense')}防御 <b>${s.defense}</b></span>`
 $('slots').innerHTML=Object.entries(s.gear).map(([slot,id])=>{
  const i=items[id]
  return `<div class="slotRow ${i?'q'+tier(i)+' '+long(i):''}">${i?art(i):'<div class="art empty">'+icon('empty')+'</div>'}
  <div class="detail"><div class="meta">${slot} ${i?'<span class="rarity">'+i.rarity+'</span>'+lock(i):''}</div>
  <strong>${i?.name||'空槽'}</strong>${i?stats(i):''}</div>
  ${i?'<button aria-label="卸下'+slot+' '+i.name+'">卸下</button>':''}</div>`
 }).join('')
 for(const [index,r] of [...$('slots').children].entries()){
  const slot=Object.keys(s.gear)[index],b=r.querySelector('button')
  if(b)b.onclick=()=>{
   receipt=null
   unequip(slot)
   update('已卸下'+slot,s)
   const target=mobile.matches?$('expand'):$('slots').querySelector('button')||$('slot')
   target.focus({preventScroll:true})
  }
 }
 $('expand').innerHTML='当前装备 '+Object.values(s.gear).filter(x=>x!==null).length+'/3'+icon('down')
 $('notice').innerHTML=notice
 $('result').textContent=s.lastBattle?'上次出战 · '+s.lastBattle:'尚未出战'
 $('expected').innerHTML=`当前预计 <span>造成 <b>${hit(s.attack)}</b></span><span>受到 <b>${hurt(s.defense)}</b></span>`
 refreshPack()
}
function update(action,prev){
 const s=snapshot()
 notice=action+'　攻击 '+delta(s.attack-prev.attack)+'　防御 '+delta(s.defense-prev.defense)
 render()
}
for(const e of document.querySelectorAll('select'))e.onchange=()=>{receipt=null;refreshPack()}
$('equip').onclick=()=>{
 if(selected===undefined||!preview(selected).allowed||equipped(items[selected]))return
 const prev=snapshot()
 equip(selected)
 receipt={id:selected,prev}
 update('已装备'+items[selected].slot,prev)
 ink(document.querySelector('.new .tag'),[{opacity:.4,transform:'rotate(-9deg) scale(1.4)'},{opacity:1,transform:'rotate(-2deg) scale(1)'}])
 ink($('stats'),[{backgroundColor:'#b9c7ae'},{backgroundColor:'transparent'}],480)
 if(mobile.matches)$('back').focus({preventScroll:true})
 else $('fight').focus({preventScroll:true})
}
$('fight').onclick=()=>{
 fight()
 notice='出战完成'
 $('notice').textContent=notice
 $('result').textContent='上次出战 · '+snapshot().lastBattle
 ink(document.querySelector('.battleIcon'),[{transform:'scale(1.24) rotate(-10deg)',opacity:.4},{transform:'none',opacity:1}])
 ink($('report'),[{opacity:.4,transform:'translateX(-5px)'},{opacity:1,transform:'none'}],450)
}
$('reset').onclick=()=>{
 reset()
 receipt=null
 selected=1
 for(const e of document.querySelectorAll('select'))e.selectedIndex=0
 notice='已重置'
 $('expand').setAttribute('aria-expanded','false')
 render()
}
render()
// Grid navigation keeps selection explicit. Focus alone never changes gear.
$('pack').addEventListener('keydown',event=>{
 const cards=[...$('pack').querySelectorAll('.card')]
 const index=cards.indexOf(event.target)
 if(index<0)return
 const next={ArrowLeft:index-1,ArrowRight:index+1,ArrowUp:index-3,ArrowDown:index+3,Home:0,End:cards.length-1}[event.key]
 if(next!==undefined){
  event.preventDefault()
  cards[next]?.focus()
 }
})
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&!event.target.matches('select'))focusItem()
})

