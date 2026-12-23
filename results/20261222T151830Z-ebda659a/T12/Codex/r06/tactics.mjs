import {returnHint,MIRROR,LURE_TIME} from './game.mjs'
const $=s=>document.querySelector(s)
const styles={
  lure:['诱敌信标','每圈可放一次信标。趁敌人聚拢，绕到外侧闭环。'],
  anchor:['设锚返航','设锚后绕到敌人身后，再按直线飞回。返航仍会撞敌，途中可取消。'],
  mirror:['镜像围击','紫色虚线会同步围击。只有周长不超过 '+MIRROR+' 的小圈生效，重叠只算一次。']
}

const action=$('#use'),label=$('#use span')
export function refreshAction(g){
  if(!g.style)return
  let text
  if(g.style==='lure'){
    text=g.beacon?'诱敌中 '+(g.beacon.until-g.time).toFixed(1)+' s':g.lureSpent?'闭环后可用':'放置信标'
  }else if(g.style==='anchor')text=returnHint(g)
  else text=g.axis?'切成左右镜像':'切成上下镜像'
  if(label.textContent!==text)label.textContent=text
}
export function showTactics(g){
  const available=g.score>0 && !['won','lost'].includes(g.phase)
  $('.guide').hidden=available
  $('#tactics').hidden=!available
  $('#offers').hidden=!!g.style
  const chosen=$('#chosen')
  chosen.hidden=!g.style
  $('#rule').textContent='单圈 '+g.healAt+' 个回 1 心'
  if(!available || !g.style)return
  chosen.dataset.style=g.style
  const [title,desc]=styles[g.style]
  $('#chosen .label').textContent=title
  $('#chosen p').textContent=desc
  $('#reminder').textContent={
    lure:'信标持续 '+LURE_TIME+' 秒，闭环时提前收回。',
    anchor:'离锚点太近会撤锚。光轨回收经过锚点时也会撤锚。',
    mirror:'只有飞船本体会受伤。按空格切换对称方向。'
  }[g.style]
  action.disabled=g.phase!=='running' || g.lureSpent
  refreshAction(g)
}