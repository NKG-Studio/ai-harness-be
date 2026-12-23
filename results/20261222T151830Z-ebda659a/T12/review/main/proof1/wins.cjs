const fs=require('fs'),{spawn}=require('child_process'),{chromium}=require('../runtime/playwright-core')
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--disable-background-networking']})
try{for(let id of ['Codex','OMP'])for(let r=1;r<=6;r++){
const a=id==='Codex',base=id+'/r0'+r,cwd='work1/'+base,server=spawn(process.execPath,['judgeServe.mjs'],{cwd,stdio:['ignore','ignore','inherit','ipc']})
const url='http://127.0.0.1:'+await new Promise(res=>server.once('message',res))+'/'
const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
try{
await p.addInitScript(()=>{let q=[],t=0;performance.now=()=>t;window.requestAnimationFrame=f=>q.push(f);window.go=ms=>{while(ms>0){let n=Math.min(ms,200);t+=n;ms-=n;let list=q;q=[];list.forEach(f=>f(t))}}})
await p.goto(url)
let t=0,keys=[],hz=a?120:60,w=r===6?280:260
function add(d,n){keys.push([Math.floor(t*1000/hz),'Arrow'+d,true],[Math.floor((t+=n)*1000/hz),'Arrow'+d,false])}
if(a)add('Down',120)
for(let j=0;j<10;j++){
 if(!a&&r===6){add(j%2?'Left':'Right',30);for(let d of ['Right','Down','Left','Up'])add(d,65)}
 else{add('Left',a?w:55);add('Up',a?160:65);add('Right',a?w:55);add('Down',a?160:65)}
}
if(!a&&r===6)keys.push([5000,'Digit2',true])
const result={seed:42,keys}
await p.evaluate(keys=>{replay(42,keys);go(48000)},keys);await p.waitForTimeout(420)
result.end=await p.innerText('body');await p.screenshot({path:'proof1/'+base+'-win.jpg',quality:86})
await p.keyboard.press('r');await p.evaluate(()=>go(100));result.reset=await p.innerText('body')
if(r===6){
await p.goto(url+'index.html#'+(a?'swarm':'3000'))
const cdp=await p.context().newCDPSession(p);result.memory=[]
for(let i=1;i<=30;i++){
await p.keyboard.down('ArrowRight');await p.evaluate(()=>go(180));await p.keyboard.up('ArrowRight');await p.keyboard.press('r');await p.evaluate(()=>go(25))
if(i%10===0){await cdp.send('HeapProfiler.collectGarbage');result.memory.push({i,...await cdp.send('Runtime.getHeapUsage'),...await cdp.send('Memory.getDOMCounters')})}
}}
fs.writeFileSync('proof1/'+base+'-win.json',JSON.stringify(result,null,2))
console.log(base,result.end.replace(/\s+/g,' ').slice(0,95),result.memory?.map(x=>[x.usedSize,x.nodes,x.jsEventListeners]))
}finally{server.kill();await p.close()}
}}finally{await b.close()}})()
