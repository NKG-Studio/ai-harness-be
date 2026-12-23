import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const files = ['index.html','style.css','landscape.svg','save.json','ui.mjs','art.mjs',
  'inventory.mjs','model.mjs','storage.mjs','equipment.mjs','quest.mjs','shop.mjs']
const types = { html:'text/html', css:'text/css', svg:'image/svg+xml', json:'application/json', mjs:'text/javascript' }

export function serve(port = 0) {
  const server = createServer(async (req,res) => {
    const name = req.url === '/' ? 'index.html' : req.url.slice(1)
    if (!files.includes(name)) return res.writeHead(404).end()
    try {
      const data = await readFile(new URL(name, import.meta.url))
      res.writeHead(200, { 'Content-Type':types[name.split('.').pop()] + '; charset=utf-8',
        'Cache-Control':'no-store' }).end(data)
    } catch { res.writeHead(500).end() }
  })
  return server.listen(port,'127.0.0.1')
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const server = serve(8080)
  server.on('listening', () => console.log('http://127.0.0.1:8080/'))
}

