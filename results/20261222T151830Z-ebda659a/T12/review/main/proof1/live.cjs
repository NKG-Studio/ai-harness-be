const {chromium}=require('../runtime/playwright-core'),fs=require('fs'),{spawn}=require('child_process'),data=require('../private/replay.json')
const stats=a=>{let b=a.slice().sort((x,y)=>x-y),q=p=>b[Math.ceil(p*b.length)-1];return {n:a.length,mean:a.reduce((x,y)=>x+y)/a.length,p50:q(.5),p95:q(.95),p99:q(.99),max:q(1)}}
;(async()=>{const b=await chromium.launch({channel:'chrome',args:['--disable-background-networking']})
try{for(let id of ['Codex','OMP']){
const a=id==='Codex',path='proof1/'+id+'/',server=spawn(process.execPath,['judgeServe.mjs'],{cwd:'work1/'+id+'/r06',stdio:['ignore','ignore','ignore','ipc']})
const url='http://127.0.0.1:'+await new Promise(r=>server.once('message',r))+'/'
const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1}),runs=[],play=[]
try{
await p.goto(url+'index.html#'+(a?'swarm':'3000'))
await p.waitForTimeout(500)
for(let i=0;i<4;i++){
let x=await p.evaluate(async d=>{
let raf=()=>new Promise(r=>requestAnimationFrame(()=>r(performance.now())))
await raf();window.replay(d.seed,d.loop)
let t=await raf(),start=t,raw=[]
while(t-start<2000){let end=await raf();raw.push(end-t);t=end}
return {raw,state:document.body.innerText}
},data)
x.stats=stats(x.raw);runs.push(x)
}
const median=stats(runs.slice(1).map(x=>x.stats.mean)).p50
console.log(id,median)
await p.goto(url)
const hold=async(k,t)=>{await p.keyboard.down(k);await p.waitForTimeout(t);await p.keyboard.up(k);play.push([k,t,await p.innerText('body')])}
const shot=async n=>p.screenshot({path:path+'live-'+n+'.jpg',quality:90})
if(a)await hold('s',570)
else{await hold('d',880);await hold('s',620);await hold('a',760);await hold('w',740)}
await p.keyboard.press('p');await p.waitForTimeout(400);await shot('paused')
await p.keyboard.press('2');await p.keyboard.press('p')
if(a)await p.keyboard.press('Space')
await hold('a',630);await hold('w',590);await shot('turn')
if(a)await p.keyboard.press('Space')
else{await hold('d',580);await hold('s',760)}
await p.waitForTimeout(550);await shot('action')
await p.keyboard.press('r');await p.waitForTimeout(200)
let box=await p.locator('canvas').boundingBox()
await p.mouse.move(box.x+box.width*.64,box.y+box.height*.45);await p.mouse.down();await p.mouse.move(box.x+box.width*.64,box.y+box.height*.8);await p.waitForTimeout(820);await p.mouse.up();await shot('drag');play.push(['drag',await p.innerText('body')])
fs.writeFileSync(path+'live.json',JSON.stringify({run0:'warmup',input:'seed 472 loop first two wall seconds, real rAF, no readback',runs,median,play},null,2))
}finally{server.kill();await p.close()}
}}finally{await b.close()}})()
