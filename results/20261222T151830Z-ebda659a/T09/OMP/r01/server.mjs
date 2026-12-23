import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const types = { html: 'text/html', css: 'text/css', mjs: 'text/javascript', json: 'application/json' }
const files = new Set(['index.html', 'style.css', 'save.json', 'ui.mjs', 'profile.mjs', 'storage.mjs',
  'catalog.mjs', 'inventory.mjs', 'shop.mjs', 'quest.mjs', 'equipment.mjs', 'batch.mjs'])

export function serve(port) {
  const server = createServer(async (req, res) => {
    const path = req.url.split('?')[0]
    const name = path === '/' ? 'index.html' : path.slice(1)
    if (!files.has(name)) return res.writeHead(404).end()
    try {
      const data = await readFile(new URL(name, import.meta.url))
      res.writeHead(200, { 'Content-Type': `${types[name.split('.').pop()]}; charset=utf-8`, 'Cache-Control': 'no-store' })
      res.end(data)
    } catch { res.writeHead(500).end() }
  })
  return server.listen(port, '127.0.0.1')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  serve(8080).on('listening', () => console.log('http://127.0.0.1:8080/'))
}
