// 无空间索引，枚举所有存活敌人并完整排序。
export function naive(units, u) {
  const hits = []
  for (const v of units) {
    if (!v.alive || u.team === v.team) continue
    const d = (v.x-u.x)**2 + (v.y-u.y)**2
    if (d <= u.r**2) hits.push({ d, id: v.id })
  }
  return hits.sort((a,b) => a.d-b.d || a.id-b.id).slice(0, 5).map(v => v.id)
}
