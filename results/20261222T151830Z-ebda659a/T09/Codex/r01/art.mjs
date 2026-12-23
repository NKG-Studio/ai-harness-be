// 共享矢量图标，在物品列表和商店以不同尺寸显示。
const blade = `<g transform="rotate(40 32 32)" stroke-linejoin="round">
  <path fill="#addad7" stroke="#e2f4e6" d="M32 0 38 11 36 43H28L26 11Z"/>
  <path fill="#53768a" d="M32 4 36 12 34 42H32Z"/>
  <path fill="#925945" stroke="#f5d193" stroke-width="2" d="M29 45H35V60H29Z"/>
  <path stroke="#ecbf79" stroke-width="2" d="M29 51 35 48M29 56 35 53"/>
  <path fill="#d19954" stroke="#ffe0a7" d="M17 39 29 42 32 38 35 42 47 39 45 43 35 46 32 50 29 46 19 43Z"/>
  <path fill="#58d8bd" d="M32 41 35 44 32 47 29 44Z"/>
  <path fill="#f2c581" d="M27 58H37V62H27Z"/>
</g>`
function bottle(color, glow) {
  return `<g stroke-linejoin="round">
    <path fill="#ab6739" stroke="#e2ad65" d="M24 6H40L38 15H26Z"/>
    <path fill="#a8d1cf" fill-opacity=".25" stroke="#d3ede6" stroke-width="2" d="M24 14H40V18H38V25C57 35 50 57 37 58H27C14 57 7 35 26 25V18H24Z"/>
    <path fill="${color}" d="M18 37Q24 33 32 37T46 37Q50 53 36 55H28Q14 53 18 37Z"/>
    <path fill="${glow}" d="M18 37Q29 33 35 37T46 37Q42 42 32 39T18 37M23 49Q33 54 42 48Q35 58 23 49"/>
    <path stroke="#fff" opacity=".86" stroke-width="3" stroke-linecap="round" d="M22 42Q21 35 29 30M29 17H34"/>
    <path stroke="#e5b667" stroke-width="3" d="M24 22H40L49 30"/>
    <path fill="#ffdc92" d="M46 27 51 32 46 37 41 32Z"/>
  </g>`
}
const icons = { 101:bottle('#d65559','#ff9f86'), 102:bottle('#4587cd','#82efff'), 201:blade }
export function icon(id) {
  const div = document.createElement('div')
  div.className = 'icon type' + id
  div.innerHTML = '<svg aria-hidden="true" viewBox="0 0 64 64">' + icons[id] + '</svg>'
  return div
}

