export function draw(ctx, terrain, tick, y) {
  ctx.drawImage(terrain.surface, 0, 0)
  ctx.fillStyle = '#385347'
  for (const [sx, sy] of terrain.stones) {
    ctx.fillRect(sx, sy, 9, 7)
  }
  const x = 32 + 896 * (tick % 120) / 120
  ctx.fillStyle = '#ffe6a2'
  ctx.beginPath()
  ctx.arc(x, y, 13, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#e47952'
  for (let i = 0; i < 16; ++i) {
    ctx.fillRect((i * 161 + 960 - (tick * 3) % 960) % 960, 265 + 170 * Math.sin(i + tick / 55), 12, 12)
  }
}
