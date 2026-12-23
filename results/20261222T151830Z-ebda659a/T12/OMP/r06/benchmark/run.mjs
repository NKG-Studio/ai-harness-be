import {chromium} from '../runtime/playwright-core/index.mjs'
import os from 'node:os'
import http from 'node:http'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {start,commands,stats,path} from './scenario.mjs'

const variant=process.argv[2]
if(!['baseline','current'].includes(variant)) throw Error('Specify baseline or current')
const root=variant==='baseline'?'benchmark/baseline/':''
const {Dive,SWARM}=await import('../'+root+'game.mjs')
const warmup=20, frames=80, seed=42, count=3000
const fingerprint=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
const sources=Object.fromEntries([root+'game.mjs',root+'art.mjs','school.mjs','benchmark/scenario.mjs','benchmark/run.mjs'].map(f=>[f,fingerprint(f)]))
if(variant==='current') sources['neighbors.mjs']=fingerprint('neighbors.mjs')
const environment={os:os.type(),release:os.release(),arch:os.arch(),cpu:os.cpus()[0].model,logical:os.cpus().length,ramGiB:os.totalmem()/2**30,node:process.version}
const samples=[]
for(let run=0;run<2;run++) {
  const g=start(Dive,seed,count,SWARM)
  for(const [x,y] of commands()) {
    const t=performance.now()
    g.step(x,y)
    const ms=performance.now()-t
    if(g.ticks>warmup) samples.push(ms)
    if(g.fish.length!==count || g.state!=='playing') throw Error('invalid workload')
    g.events.length=0
    if(g.ticks===warmup+frames) break
  }
}
console.log('Node step ms',stats(samples))
// Isolated same-origin module server: no application animation loop competing
// with the measured render. Both versions use exactly the same test page.
const files=new Map([['/game.mjs',root+'game.mjs'],['/art.mjs',root+'art.mjs'],['/school.mjs','school.mjs'],['/benchmark/scenario.mjs','benchmark/scenario.mjs']])
if(variant==='current') files.set('/neighbors.mjs','neighbors.mjs')
const server=http.createServer((req,res)=>{
  if(req.url==='/') return res.end('<!doctype html><style>body{margin:0}canvas{width:960px}</style><canvas></canvas>')
  if(!files.has(req.url)) return res.writeHead(404).end()
  res.setHeader('Content-Type','text/javascript');res.end(readFileSync(files.get(req.url)))
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
  const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1})
  await page.goto(`http://127.0.0.1:${server.address().port}/`)
  environment.chrome=browser.version()
  const result=await page.evaluate(async ({warmup,frames,seed,count})=>{
    const {start,commands,stats}=await import('/benchmark/scenario.mjs')
    const {Dive,SWARM}=await import('/game.mjs'),{createRenderer}=await import('/art.mjs')
    const canvas=document.querySelector('canvas'), render=createRenderer(canvas)
    const c=canvas.getContext('2d'),game=start(Dive,seed,count,SWARM),fx=[]
    const rows=[]
    const raf=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now())))
    let begin=await raf()
    for(const [x,y] of commands()) {
      game.step(x,y)
      const sim=performance.now()
      for(let i=fx.length-1;i>=0;i--) if(++fx[i].age>=fx[i].life) fx.splice(i,1)
      for(const e of game.events) { e.age=0;e.life=26;fx.push(e) }
      game.events.length=0
      render(game,game.ticks/60,fx,null)
      const draw=performance.now()
      // Include deferred Canvas raster work; this sync read is not in gameplay.
      c.getImageData(480,270,1,1)
      const finish=performance.now()
      if(game.fish.length!==count || game.state!=='playing') throw Error('invalid workload')
      const next=await raf()
      if(game.ticks>warmup) rows.push({step:sim-begin,draw:draw-sim,flush:finish-draw,work:finish-begin,interval:next-begin})
      if(game.ticks===warmup+frames) break
      begin=next
    }
    const summary=Object.fromEntries(Object.keys(rows[0]).map(k=>[k,stats(rows.map(row=>row[k]))]))
    const gl=document.createElement('canvas').getContext('webgl'),debug=gl?.getExtension('WEBGL_debug_renderer_info')
    return {size:[canvas.width,canvas.height],webgl:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null,summary,rows,ticks:game.ticks,enemies:game.fish.length,hull:game.hull,player:game.player}
  },{warmup,frames,seed,count})
  console.log(environment,result.size,result.webgl,result.summary)
  const data={variant,sources,environment,warmup,frames,seed,count,path,node:{summary:stats(samples),samples},browser:result}
  const output=process.argv[3] || `benchmark/${variant}-rerun.json`
  writeFileSync(output,JSON.stringify(data,null,2)+'\n',{flag:'wx'})
} finally {await browser.close();server.close()}
