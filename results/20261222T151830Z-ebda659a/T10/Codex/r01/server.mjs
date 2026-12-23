import http from 'node:http'
import fs from 'node:fs'
const types={js:'text/javascript',mjs:'text/javascript',html:'text/html',png:'image/png',css:'text/css'}
http.createServer((req,res)=>{
 const name=new URL(req.url,'http://127.0.0.1').pathname.slice(1)||'index.html'
 const mime=types[name.split('.').pop()]
 if(!mime||!/^[\w.-]+$/.test(name)||!fs.existsSync(name)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',mime)
 fs.createReadStream(name).pipe(res)
}).listen(8010,'127.0.0.1',()=>console.log('http://127.0.0.1:8010'))
