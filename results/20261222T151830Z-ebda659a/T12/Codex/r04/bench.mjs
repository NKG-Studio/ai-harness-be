import fs from 'node:fs'
import os from 'node:os'
import http from 'node:http'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {scenario,suites,stats,seed} from './workload.mjs'

const [side,task='all',prefix=side]=process.argv.slice(2)
if(!['before','after'].includes(side)||!['node','chrome','all','profile'].includes(task)||!/^[\w-]+$/.test(prefix))
  throw Error('node bench.mjs before|after [node|chrome|all|profile] [output-prefix]')
const base=side==='before'?'./baseline/':'./'
const api=await import(base+'game.mjs')
const sha=v=>createHash('sha256').update(v).digest('hex')
const files=['game.mjs','draw.mjs','main.mjs','workload.mjs','swarm.mjs','bench.mjs']
const hashes=Object.fromEntries(files.map((f,i)=>[f,sha(fs.readFileSync((i<3?base:'./')+f))]))
const info={side,seed,hashes,os:os.version()+' '+os.release(),arch:os.arch(),node:process.version,
  cpu:os.cpus()[0].model.trim(),logical:os.cpus().length,ramGiB:os.totalmem()/2**30,at:new Date().toISOString()}
fs.mkdirSync('measurements',{recursive:true})
function save(type,report){
  fs.writeFileSync('measurements/'+prefix+'-'+type+'.json',JSON.stringify({info,...report},null,2)+'\n')
}
function summarize(raw){
  return Object.fromEntries(Object.entries(raw).map(([k,a])=>[k,stats(a)]))
}

if(task==='node'||task==='all'){
  const cases={}
  for(const [name,{warm,samples}] of Object.entries(suites)){
    const {g,tick}=scenario(api,name)
    const raw={step:[]},states=[]
    for(let i=0;i<warm+samples;i++){
      const t=performance.now()
      tick()
      const ms=performance.now()-t
      if(i>=warm)raw.step.push(ms)
      // Hash after stopping the timer. Includes all enemy records in order.
      states.push(sha(JSON.stringify(g)))
    }
    const summary=summarize(raw)
    cases[name]={warm,samples,summary,states,raw,final:{ticks:g.ticks,count:g.enemies.length,hp:g.hp}}
    console.log(name,summary)
  }
  save('node',{cases})
}

if(task==='profile'){
  // Counters run separately, never as part of the timed trials.
  const {g,tick}=scenario(api,'field')
  const old=Math.hypot
  let calls=0,short=0
  Math.hypot=(x,y)=>{calls++;const d=old(x,y);if(d<36)short++;return d}
  try{tick()}finally{Math.hypot=old}
  const report={calls,short,count:g.enemies.length}
  console.log(report)
  save('profile',report)
}

if(task==='chrome'||task==='all'){
  const {chromium}=createRequire(import.meta.url)('./runtime/playwright-core')
  const server=http.createServer((req,res)=>{
    const file=req.url.slice(1)
    if(!file){
      res.setHeader('Content-Type','text/html')
      return res.end('<!doctype html><style>canvas{width:960px;height:540px}</style><canvas width=960 height=540></canvas>')
    }
    if(!['game.mjs','draw.mjs','workload.mjs','swarm.mjs'].includes(file))return res.writeHead(404).end()
    res.setHeader('Content-Type','text/javascript')
    res.end(fs.readFileSync((file==='game.mjs'||file==='draw.mjs'?base:'./')+file))
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  let browser
  try{
    browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']})
    const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1})
    await page.goto('http://127.0.0.1:'+server.address().port)
    info.chrome=browser.version()
    info.browser=await page.evaluate(()=>{
      const gl=document.createElement('canvas').getContext('webgl')
      const ext=gl?.getExtension('WEBGL_debug_renderer_info')
      return {ua:navigator.userAgent,width:innerWidth,height:innerHeight,dpr:devicePixelRatio,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'}
    })
    const cases={}
    for(const [name,{warm,samples}] of Object.entries(suites)){
      const result=await page.evaluate(async({name,warm,samples})=>{
        const api=await import('./game.mjs')
        const {draw}=await import('./draw.mjs')
        const {scenario}=await import('./workload.mjs')
        const {g,tick}=scenario(api,name)
        const raf=()=>new Promise(r=>requestAnimationFrame(()=>r(performance.now())))
        const raw={sim2:[],draw:[],work:[],interval:[]}
        await raf()
        let start=await raf()
        for(let i=0;i<(warm+samples)/2;i++){
          tick();tick()
          const sim=performance.now()
          draw(g,g.time)
          const end=performance.now()
          const next=await raf()
          if(i>=warm/2){
            raw.sim2.push(sim-start)
            raw.draw.push(end-sim)
            raw.work.push(end-start)
            raw.interval.push(next-start)
          }
          start=next
        }
        const canvas=document.querySelector('canvas')
        // Separate single frame, count Canvas calls without affecting timings.
        const c=canvas.getContext('2d')
        const calls={}
        for(const op of ['fill','stroke','drawImage','createRadialGradient','fillRect']){
          const original=c[op]
          calls[op]=0
          c[op]=function(...args){calls[op]++;return original.apply(this,args)}
          c[op].original=original
        }
        draw(g,g.time)
        for(const op in calls)c[op]=c[op].original
        return {raw,canvas:[canvas.width,canvas.height],calls,final:{count:g.enemies.length,ticks:g.ticks,hp:g.hp},state:JSON.stringify(g)}
      },{name,warm,samples})
      result.state=sha(result.state)
      const summary=summarize(result.raw)
      cases[name]={warm,samples,summary,...result}
      console.log(name,summary,result.calls)
      save('chrome',{cases})
    }
  }finally{
    if(browser)await browser.close()
    server.close()
  }
}