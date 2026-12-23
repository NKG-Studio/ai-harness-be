import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'

const types = {html: 'text/html', css: 'text/css', mjs: 'text/javascript', svg: 'image/svg+xml', png: 'image/png', webm: 'video/webm'}
const server = createServer(async (req, res) => {
  const path = req.url.split('?')[0].replace(/^\/$/, '/index.html')
  if (/^\/(?:index\.html|ui\.css|ui\.mjs|game\.mjs|art\.mjs|[a-z-]+\.svg|proof\/[\w-]+\.(?:html|png|webm))$/.test(path)) {
    try {
      const data = await readFile(new URL('.' + path, import.meta.url))
      res.writeHead(200, {'Content-Type': types[path.split('.').pop()], 'Cache-Control': 'no-store'})
      res.end(data)
      return
    } catch {}
  }
  res.writeHead(404).end()
})
server.listen(4173, '127.0.0.1', () => console.log('http://127.0.0.1:4173/'))
