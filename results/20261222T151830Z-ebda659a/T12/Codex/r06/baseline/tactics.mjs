import {MILESTONES,points} from './game.mjs'

const skills=[
  {
    name:'诱敌信标', key:'Q', color:'#ffb96e', summary:'放置信标，聚敌围猎',
    icon:'<circle cx="12" cy="12" r="3"/><path d="M7 6Q1 12 7 18M17 6Q23 12 17 18M4 3Q-4 12 4 21M20 3Q28 12 20 21"/>',
    levels:['原地放置信标，吸引附近敌人 5 秒。绕到敌群外侧画圈。冷却 8 秒。','信标生效时再按 Q，收起信标，定住内圈敌人 2.5 秒。仍需闭环围击。']
  },
  {
    name:'折线返航', key:'E', color:'#68e4ff', summary:'设锚返航，斜切闭环',
    icon:'<path d="M5 6V20H20L8 8M13 8H8v5"/><circle cx="5" cy="5" r="3"/>',
    levels:['原地设锚。绕过敌人再按 E 直线飞回，穿过光轨闭环。锚点随光轨回收，途中再按可取消。','返航途中可以安全穿过敌群。主动切入密集区域，完成最后一边。']
  },
  {
    name:'镜像光轨', key:'F', color:'#c2a1ff', summary:'两地画圈，同步围击',
    icon:'<path d="M12 2v4m0 4v4m0 4v4M8 6 2 16h6ZM16 6l6 10h-6Z"/>',
    levels:['周长不超过 1100 的闭环在镜像区同步生效。按 F 切换左右或上下镜像。','新增中心对称。穿过金环后，本次闭环也可镜像超过 1100 的大圈。']
  }
]

const $=selector=>document.querySelector(selector)
const buttons=[], cards=[]
const numeral=['','Ⅰ','Ⅱ']
export function initDock(open,buy,use){
  $('#build').onclick=$('#back').onclick=open
  skills.forEach(({color,key,name,icon,levels},i)=>{
    const symbol='<svg viewBox="0 0 24 24" aria-hidden="true">'+icon+'</svg>'
    const btn=document.createElement('button')
    btn.style.setProperty('--skill',color)
    btn.innerHTML=symbol+'<span><strong>'+name+' <b></b></strong><small></small></span><kbd>'+key+'</kbd>'
    btn.onclick=()=>use(i)
    $('#dock').append(btn)
    buttons.push(btn)
    const card=document.createElement('article')
    card.style.setProperty('--skill',color)
    card.innerHTML='<div>'+symbol+name+'<kbd>'+key+'</kbd></div>'+
      levels.map((text,j)=>'<p><b>'+numeral[j+1]+'</b>'+text+'</p>').join('')+
      '<button><kbd>'+(i+1)+'</kbd><span></span></button>'
    card.querySelector('button').onclick=()=>buy(i)
    $('#choices').append(card)
    cards.push(card)
  })
}

function hint(g,i){
  if(!g.ranks[i])return skills[i].summary
  if(i===0){
    if(g.beacon)return (g.ranks[0]===2?'再按定身 ':'诱敌中 ')+(g.beacon.until-g.time).toFixed(1)+' s'
    return g.readyAt>g.time?'冷却 '+(g.readyAt-g.time).toFixed(1)+' s':'放置信标'
  }
  if(i===1)return g.returning?'返航中 · 再按取消':g.anchor?'再按返回锚点':'设置锚点'
  return ['左右','上下','中心'][g.axis]+(g.ranks[2]===2 && g.boosted?' · 大圈同步':' · 短圈同步')
}

export function updateDock(g){
  const n=points(g), planning=g.phase==='planning'
  const done=g.phase==='won'||g.phase==='lost'
  const next=MILESTONES.find(m=>m>g.score)
  const desc=n?'可用 '+n+' 点':next?'清除 '+next+' 个得新点':'点数已用完'
  const build=$('#build')
  build.disabled=done
  build.classList.toggle('available',n>0)
  build.querySelector('small').textContent=desc
  $('#planner').hidden=!planning
  $('#budget').textContent='可用 '+n+' 点　·　战斗已暂停'
  for(const [i,btn] of buttons.entries()){
    const rank=g.ranks[i]
    btn.disabled=done || planning || g.phase==='paused'
    btn.classList.toggle('owned',rank>0)
    btn.classList.toggle('active',!!rank && !![g.beacon,g.anchor,true][i])
    btn.querySelector('b').textContent=numeral[rank]
    btn.querySelector('small').textContent=hint(g,i)
    const card=cards[i]
    card.querySelectorAll('p').forEach((p,j)=>p.classList.toggle('known',rank>j))
    const buy=card.querySelector('button')
    buy.disabled=!n || rank===2
    buy.querySelector('span').textContent=rank===2?'已精通':rank?'进阶 Ⅱ':'解锁 Ⅰ'
  }
}
export function tickDock(g){
  if(g.phase!=='running')return
  for(const [i,btn] of buttons.entries()){
    if(!g.ranks[i])continue
    const small=btn.querySelector('small')
    const label=hint(g,i)
    if(small.textContent!==label)small.textContent=label
    const active=[g.beacon,g.anchor,true][i]
    btn.classList.toggle('active',!!active)
  }
}