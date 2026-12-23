import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',mjs:'text/javascript',png:'image/png'}
const port=Number(process.argv[2]||8080)
createServer(async(req,res)=>{
  const name=req.url.split('?')[0].slice(1)||'index.html',type=types[name.split('.').pop()]
  if(!type||!/^[\w-]+(?:\.[\w-]+)*\.[a-z]+$/.test(name)){res.writeHead(404).end();return}
  try {
    const bytes=await readFile(new URL(name,import.meta.url))
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'}).end(bytes)
  } catch {res.writeHead(404).end()}
}).listen(port,'127.0.0.1',()=>console.log(`http://127.0.0.1:${port}/`))
