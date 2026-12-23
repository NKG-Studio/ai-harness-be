import {chromium} from '../runtime/playwright-core/index.mjs'
import fs from 'node:fs'
import http from 'node:http'
import {serve as left} from '../work1/OMP/server.mjs'
import {serve as right} from '../work1/Codex/local.mjs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const root=process.cwd(),out=(name,d)=>fs.writeFileSync(root+'/proof1/'+name,JSON.stringify(d))
const pub=http.createServer((req,res)=>{
 let f=req.url==='/'?'index.html':req.url.slice(1)
 if(!['index.html','scene.mjs','terrain.mjs'].includes(f))return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':f.endsWith('html')?'text/html;charset=utf-8':'text/javascript','Cache-Control':'no-store'}).end(fs.readFileSync(root+'/work1/public/'+f))
})
pub.listen(0,'127.0.0.1');await once(pub,'listening')
const addr=s=>'http://127.0.0.1:'+s.address().port
const L=await left(0,'bench')
process.chdir(root+'/work1/Codex')
const {url:R,server:S}=await right()
const shift=fs.readFileSync('bench.mjs','utf8').split("replace('// experiment hook',\u0060")[1].split('\u0060')[0]
const html=fs.readFileSync('measured.html','utf8').replace('// experiment hook',shift)
const b=await chromium.launch({channel:'chrome',args:['--disable-background-networking'],headless:true})
const vp={viewport:{width:1920,height:1080},deviceScaleFactor:1}
const info=await (await b.newBrowserCDPSession()).send('SystemInfo.getInfo')
out('env.json',{node:process.version,channel:'chrome',chrome:b.version(),...vp,renderer:info.gpu.auxAttributes.glRenderer,features:info.gpu.featureStatus,order:'per group 0 warmup then 1,2,3 new context, cold then replay. Default thread limits. Common clock hook times first RAF callback including game work.'})
const modes={public:addr(pub)+'/',OMP_base:addr(L)+'/baseline?trace=25',OMP_control:addr(L)+'/no-draw?trace=25',OMP_fixed:addr(L)+'/',OMP_trace:addr(L)+'/?trace=25',Codex_base:R+'/measured.html?diag',Codex_control:R+'/shift.html?diag',Codex_fixed:R+'/',Codex_trace:R+'/?diag'}
try{
for(const [mode,url] of Object.entries(modes)){
for(let i=0;i<=3;i++){
 const p=await b.newPage(vp),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',r=>r.request().url()===R+'/shift.html?diag'?r.fulfill({contentType:'text/html;charset=utf-8',body:html}):r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort())
 await p.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=cb=>{
   if(cb.name!=='frame'||window.samples?.length)return raf(cb)
   window.requestAt=performance.now()
   return raf(t=>{window.startAt=performance.now();cb(t);window.drawAt=performance.now()})
  }
 })
 await p.goto(url)
 for(const phase of ['cold','warm']){
 if(phase==='warm')await p.locator('button').click()
 await p.waitForFunction(()=>!document.querySelector('button').disabled,null,{polling:200,timeout:90000})
 const d=await p.evaluate(()=>({samples:window.samples,windows:window.trace?.windows(),dropped:window.trace?.dropped,diag:window.diag,requestAt:window.requestAt,startAt:window.startAt,drawAt:window.drawAt,visible:document.visibilityState,status:document.querySelector('output').textContent}))
 out(mode+'-'+i+'-'+phase+'.json',{...d,errors})
 assert.equal(d.samples.length,840);assert.equal(d.visible,'visible');assert.deepEqual(errors,[])
 for(const [t,s] of d.samples.entries())assert(s.tick===t&&s.zone===3-Math.abs(3-Math.floor(t/120))&&s.stones===70+40*s.zone&&Number.isFinite(s.ms)&&s.ms>=0)
 console.log(mode,i,phase,Math.max(...d.samples.map(s=>s.ms)).toFixed(1),d.drawAt?.toFixed(1))
 if(i===1&&mode.endsWith('fixed')||i===1&&mode==='public')await p.screenshot({path:root+'/proof1/'+mode+'-'+phase+'.png'})
 }
 await p.close()
}
}
}finally{await b.close();pub.close();L.close();S.close()}