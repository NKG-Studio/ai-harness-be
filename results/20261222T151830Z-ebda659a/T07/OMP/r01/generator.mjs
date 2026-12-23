function makeTerrain(index) {
  const surface = document.createElement('canvas')
  surface.width = 960
  surface.height = 540
  const ctx = surface.getContext('2d')
  ctx.fillStyle = '#163733'
  ctx.fillRect(0, 0, 960, 540)
  let seed = 8021 + index
  function next() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const palette = ['#335948', '#4b7454', '#1f4836', '#6a7c49']
  for (let i = 0; i < 80000; ++i) {
    const x = next() * 960, y = next() * 540
    const height = next() * 7 + 2
    ctx.fillStyle = palette[Math.floor(next() * palette.length)]
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x - 1, y - height)
    ctx.lineTo(x + 2, y)
    ctx.fill()
  }
  const stones = Array.from({length: 70 + index * 40}, () => [next() * 960, next() * 540])
  return {surface, stones}
}
const areas = new Map()
export function cached(id) {
  return areas.has(id)
}
export function area(id) {
  if (!areas.has(id)) areas.set(id, makeTerrain(id))
  return areas.get(id)
}
