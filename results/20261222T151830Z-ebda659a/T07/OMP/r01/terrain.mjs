// The route is fixed. Decode the baked surfaces once, before accepting frame 0.
const areas = new Map()

async function asset(name) {
  const response = await fetch(new URL(`./assets/${name}`, import.meta.url))
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`)
  return response
}

export async function prepare(route) {
  const missing = [...new Set(route)].filter(id => !areas.has(id))
  if (!missing.length) return
  const [stones, ...surfaces] = await Promise.all([
    asset('stones.json').then(response => response.json()),
    ...missing.map(async id => {
      const response = await asset(`${id}.png`)
      return createImageBitmap(await response.blob())
    })
  ])
  missing.forEach((id, i) => areas.set(id, {surface: surfaces[i], stones: stones[id]}))
}

export function cached(id) {
  return areas.has(id)
}

export function area(id) {
  return areas.get(id)
}
