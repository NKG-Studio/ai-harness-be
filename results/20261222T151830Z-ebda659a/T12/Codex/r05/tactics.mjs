const $=s=>document.querySelector(s)
const styles={
  lure:['诱敌信标','在当前位置放置信标。绕到聚集的敌人外侧画圈。闭环后可再次放置。'],
  anchor:['设锚返航','先设锚，绕过敌人再飞回。途中仍会撞敌，再按可取消。锚点随光轨回收。'],
  mirror:['镜像围击','紫色虚线同步你的短轨。让虚线也围住敌人，闭环时两处一起清除。']
}

export function showTactics(g){
  const available=g.score>0 && !['won','lost'].includes(g.phase)
  $('.guide').hidden=available
  $('#tactics').hidden=!available
  $('#offers').hidden=!!g.style
  const chosen=$('#chosen')
  chosen.hidden=!g.style
  if(!available || !g.style)return
  chosen.dataset.style=g.style
  const [title,desc]=styles[g.style]
  $('#chosen .label').textContent=title
  $('#chosen p').textContent=desc
  const use=$('#use')
  use.disabled=g.phase!=='running' || !!g.beacon
  $('#use span').textContent=g.style==='lure'?(g.beacon?'诱敌中':'放置信标'):
    g.style==='anchor'?(g.returning?'取消返航':g.anchor?'飞回锚点':'设置锚点'):
    (g.axis?'切成左右镜像':'切成上下镜像')
}