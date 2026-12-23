import stones from './assets/stones.mjs'

const areas = new Map()
export const hasArea = id => areas.has(id)

// Decode once before requesting the first playable frame. Never rebuild on replay.
export async function prepare(route) {
  await Promise.all([...new Set(route)].map(async id => {
    if (hasArea(id)) return
    const surface = new Image()
    surface.src = new URL('./assets/' + id + '.png', import.meta.url)
    await surface.decode()
    if (surface.naturalWidth !== 960 || surface.naturalHeight !== 540 || !stones[id])
      throw new Error('Invalid terrain ' + id)
    areas.set(id, {surface, stones: stones[id]})
  }))
}
export function area(id) {
  return areas.get(id)
}
