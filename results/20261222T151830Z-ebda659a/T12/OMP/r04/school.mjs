// Use the same spawn API and seeded stream for the game and both benchmarks.
export function populate(game, count=3000) {
  while (game.fish.length < count) {
    const x = 17 + 926*game.random(), y = 17 + 506*game.random()
    if (Math.hypot(x-game.player.x,y-game.player.y) < 48) continue
    game.addFish(x,y,game.spawned%5===0)
  }
}
