const fs=require('fs'),http=require('http'),os=require('os'),{chromium}=require('../runtime/playwright-core')
const stats=a=>{let b=a.slice().sort((x,y)=>x-y),q=p=>b[Math.ceil(p*b.length)-1];return {n:a.length,mean:a.reduce((x,y)=>x+y)/a.length,p50:q(.5),p95:q(.95),p99:q(.99),max:q(1)}}
;(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--disable-background-networking']})
try{for(let id of ['Codex','OMP'])for(let stage of ['base','optimized','release']){
const a=id==='Codex',dir='work1/'+id+(stage==='release'?'/r06/':'/r04/'),prefix=stage==='base'?(a?'baseline/':'benchmark/baseline/'):''
const server=http.createServer((req,res)=>{
if(req.url==='/')return res.end('<!doctype html><canvas width="960" height="540"></canvas>')
let f=req.url.slice(1);if(!/^[a-z]+\.mjs$/.test(f))return res.writeHead(404).end()
res.setHeader('Content-Type','text/javascript');res.end(fs.readFileSync(dir+(['game.mjs','art.mjs','draw.mjs'].includes(f)?prefix:'')+f))})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
try{
await p.goto('http://127.0.0.1:'+server.address().port)
const result=await p.evaluate(async a=>{
let api=await import('./game.mjs'),{populate}=await import(a?'./swarm.mjs':'./school.mjs')
let c=document.querySelector('canvas'),draw=a?(await import('./draw.mjs')).draw:(await import('./art.mjs')).createRenderer(c),ctx=c.getContext('2d')
let gl=document.createElement('canvas').getContext('webgl'),e=gl?.getExtension('WEBGL_debug_renderer_info')
let runs=[],raf=()=>new Promise(r=>requestAnimationFrame(()=>r(performance.now())))
for(let rep=0;rep<4;rep++){
 let seed=472,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let g=a?populate(api.initial(),rand):new api.Dive(rand,api.SWARM);if(!a)populate(g,3000)
 const rows=[],n=30;await raf();let t=await raf()
 for(let j=0;j<n;j++){
 if(a){api.step(g,1,0,rand);api.step(g,1,0,rand)}else g.step(1,0)
 let u=performance.now()
 if(a)draw(g,g.time);else {let fx=g.events.splice(0).map(x=>({...x,age:0,life:26}));draw(g,g.ticks/60,fx,null)}
 let v=performance.now();ctx.getImageData(480,270,1,1);let w=performance.now()
 let next=await raf()
 rows.push({logic:u-t,submit:v-u,work:w-t,interval:next-t,count:(a?g.enemies:g.fish).length});t=next
 }
 let obj=JSON.stringify(a?g.enemies:g.fish)
 let hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(obj))),i=>i.toString(16).padStart(2,'0')).join('')
 runs.push({rows,hash,ticks:g.ticks,hp:g.hp??g.hull,phase:g.phase??g.state})
}
return {size:[c.width,c.height],gpu:e&&gl.getParameter(e.UNMASKED_RENDERER_WEBGL),runs}
},a)
for(let run of result.runs)run.summary=Object.fromEntries(['logic','submit','work','interval'].map(k=>[k,stats(run.rows.map(v=>v[k]))]))
let median={};for(let metric of ['logic','submit','work','interval']){let ms=result.runs.slice(1).map(r=>r.summary[metric].mean);median[metric]={ms,median:stats(ms).p50}}
fs.writeFileSync('proof1/'+id+'/'+stage+'.json',JSON.stringify({stage,id,os:os.release(),cpu:os.cpus()[0].model,logical:os.cpus().length,node:process.version,chrome:b.version(),viewport:[1920,1080,1],seed:472,input:'ArrowRight 500ms; 60 Hz frames; run 0 warmup; work includes sync readback',median,...result},null,2))
console.log(id,stage,median.work,median.interval,result.runs[1].hash.slice(0,10))
}finally{server.close();await p.close()}
}}finally{await b.close()}})()
