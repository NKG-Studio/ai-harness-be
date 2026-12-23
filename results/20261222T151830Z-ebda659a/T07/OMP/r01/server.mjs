import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {once} from 'node:events'

export async function serve(port = 0, mode = 'game') {
  const files = new Map()
  const scripts = ['index.html', 'scene.mjs', 'terrain.mjs', 'recorder.mjs']
  if (mode !== 'game') scripts.push('generator.mjs')
  for (const file of scripts) {
    files.set('/' + file, await readFile(new URL(file, import.meta.url), 'utf8'))
  }
  files.set('/', files.get('/index.html'))
  if (mode !== 'game') files.set('/blank', '<!doctype html><title>Terrain tools</title>')
  if (mode === 'bench') {
    const baseline = files.get('/').replace("import {area, cached, prepare} from './terrain.mjs'",
      "import {area, cached} from './generator.mjs'").replace('await prepare(route)', '')
    const control = baseline.replace('draw(ctx, terrain, tick, y)', '')
    if (baseline.includes('prepare') || control === baseline) throw new Error('Experiment variants out of sync')
    files.set('/baseline', baseline)
    files.set('/no-draw', control)
  }
  if (mode !== 'bake') {
    for (const file of ['stones.json', '0.png', '1.png', '2.png', '3.png']) {
      files.set('/assets/' + file, await readFile(new URL('assets/' + file, import.meta.url)))
    }
  }
  const types = {mjs: 'text/javascript', png: 'image/png', json: 'application/json'}
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://127.0.0.1').pathname
    if (path === '/favicon.ico') return res.writeHead(204).end()
    if (!files.has(path)) return res.writeHead(404).end()
    res.writeHead(200, {'Content-Type': types[path.split('.').pop()] || 'text/html; charset=utf-8', 'Cache-Control': 'no-store'})
    res.end(files.get(path))
  })
  server.listen(port, '127.0.0.1')
  await once(server, 'listening')
  return server
}

if (import.meta.main) {
  const server = await serve(Number(process.argv[2] || 8080))
  console.log(`http://127.0.0.1:${server.address().port}/`)
}
