const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const files = new Map([['/', 'index.html'], ['/index.html', 'index.html'], ['/effect.js','effect.js']]);
const server=http.createServer((req,res)=>{
  const name=files.get(req.url.split('?')[0]);
  if (!name) return res.writeHead(404).end();
  res.writeHead(200, {'Content-Type': (name.endsWith('.js')?'text/javascript':'text/html')+'; charset=utf-8','Cache-Control':'no-store'});
  res.end(fs.readFileSync(path.join(__dirname,name)));
});
module.exports=server;
if(require.main===module) server.listen(8080,'127.0.0.1',()=>console.log('http://127.0.0.1:8080/'));
