import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {chromium} from './runtime/playwright-core/index.mjs'
export async function serve(port=0) {
  const server=http.createServer(async(req,res)=>{
    const path = new URL(req.url,'http://127.0.0.1').pathname
    const file=path==='/'?'index.html':path.slice(1)
    const type={'html':'text/html; charset=utf-8',mjs:'text/javascript',png:'image/png'}[file.split('.').pop()]
    if (!type || !/^(baseline\/|assets\/)?[a-z0-9.-]+$/.test(file)) return res.writeHead(404).end()
    try {
      const data=await readFile(file)
      res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'}).end(data)
    } catch {res.writeHead(404).end()}
  })
  await new Promise(resolve=>server.listen(port,'127.0.0.1',resolve))
  return {url:'http://127.0.0.1:'+server.address().port,server}
}
export async function run(fn) {
 const {server,url}=await serve()
 let browser
 try {
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking','--no-first-run']})
  const page=await browser.newPage({viewport:{width:1200,height:820}})
  page.on('pageerror',e=>console.error(e))
  await page.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort())
  await fn(page,url,browser.version())
 } finally {await browser?.close(); server.close()}
}
if(process.argv[1]?.endsWith('local.mjs')) console.log((await serve(8080)).url)
