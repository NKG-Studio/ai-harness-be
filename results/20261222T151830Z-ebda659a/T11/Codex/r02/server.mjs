import http from 'node:http'
import {readFile} from 'node:fs/promises'
const types={html:'text/html',mjs:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',webm:'video/webm'}
http.createServer(async(req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname.slice(1)||'index.html'
 const ext=path.split('.').pop()
 if(/^(?:[\w-]+\/)*[\w-]+\.\w+$/.test(path)&&!path.startsWith('runtime/')&&Object.hasOwn(types,ext)){
  try{const data=await readFile(path);res.writeHead(200,{'Content-Type':types[ext],'Cache-Control':'no-store'});res.end(data);return}catch{}
 }
 res.writeHead(404);res.end()
}).listen(8111,'127.0.0.1',()=>console.log('http://127.0.0.1:8111'))
