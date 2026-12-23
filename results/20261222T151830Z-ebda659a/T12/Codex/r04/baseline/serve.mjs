import http from 'node:http'
import fs from 'node:fs'
http.createServer((req,res)=>{let n=req.url.slice(1)||'index.html';if(!/^[\w-]+\.(html|mjs|js|css)$/.test(n)||!fs.existsSync(n))return res.writeHead(404).end()
res.setHeader('Content-Type',n.endsWith('html')?'text/html':n.endsWith('css')?'text/css':'text/javascript');res.end(fs.readFileSync(n))}).listen(8071,'127.0.0.1')