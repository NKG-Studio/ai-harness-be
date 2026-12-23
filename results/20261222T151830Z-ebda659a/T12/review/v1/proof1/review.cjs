const fs=require('node:fs'), {spawn}=require('node:child_process'), path=require('node:path'), {chromium}=require('../runtime/playwright-core')
const input=require('../private/replay.json'), wait=ms=>new Promise(r=>setTimeout(r,ms))
const prep=()=>{for(let [side,folder] of [['L','OMP'],['R','Codex']])if(!fs.existsSync('work1/'+side))fs.cpSync(folder,'work1/'+side,{recursive:true})}
async function main(){
prep()
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking','--disable-sync']})
try{for(let n of [1,2,3,4,5,6])for(let side of ['L','R']){
const left=side==='L', id=side+n, cwd='work1/'+side+'/r0'+n
const src=fs.readFileSync(cwd+'/serve.mjs','utf8')
fs.writeFileSync(cwd+'/review-server.mjs',src.replace(".listen(8071,'127.0.0.1')",".listen(0,'127.0.0.1',function(){console.log(this.address().port)})"))
const server=spawn(process.execPath,['review-server.mjs'],{cwd,stdio:['ignore','pipe','ignore']})
const url='http://127.0.0.1:'+await new Promise((res,rej)=>{server.stdout.once('data',b=>res(String(b).trim()));server.once('exit',()=>rej(Error('server failed')))})+'/'
let log=[],t=0,p
try{
for(let i=0;i<50;i++){await wait(50);if(server.exitCode!=null)throw Error('server failed');if(await fetch(url).then(r=>r.ok).catch(()=>false))break}
p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort())
p.on('pageerror',e=>log.push({error:e.message}))
await p.addInitScript(()=>{
let time=1000,queue=[]
window.requestAnimationFrame=f=>queue.push(f)
performance.now=()=>time
window.advanceReview=ms=>{while(ms>0){let v=Math.min(ms,50);ms-=v;time+=v;let q=queue;queue=[];q.forEach(f=>f(time))}}
})
const tick=async ms=>{await p.evaluate(ms=>advanceReview(ms),ms);t+=ms}
const snap=async(label,photo=true)=>{
let data=await p.evaluate(()=>({ui:document.body.innerText.replace(/\s+/g,' '),health:document.querySelector('#hearts')?.ariaLabel||document.querySelector('#hull')?.dataset.hp}))
if(photo)await p.screenshot({path:'proof1/'+id+'-'+label+'.jpg',quality:91})
log.push({t,label,...data})}
const play=async (keys,seed=input.seed)=>{await p.evaluate(([s,k])=>window.replay(s,k),[seed,keys]);log.push({seed,keys});t=0}
const key=async k=>{await p.keyboard.press(k);log.push({t,key:k})}
const move=async (k,ms)=>{log.push({t,hold:k,ms});await p.keyboard.down(k);await tick(ms);await p.keyboard.up(k)}
const load=async (suffix='')=>{if(suffix)await p.goto("about:blank");await p.goto(url+suffix);t=0;log.push({page:suffix||'index'});await tick(100)}
await load()
if(n===6)await snap('start')
await play(input.loop);await tick(2600);if(n==6)await snap('turn');await tick(350);await snap('loop');await tick(8350);await snap('repeat',n===6)
if([1,2,6].includes(n)){
await play(input.edge);await tick(3500);await snap('edge',n!==1);await tick(2500);await snap('corner',n!==1);await tick(18000);await snap('end');await key('r');await tick(100);await snap('restart',n===6)
}
const teach=async()=>{
await play([],42)
if(left){for(let [d,dur] of [['Right',850],['Down',600],['Left',800],['Up',700]])await move('Arrow'+d,dur)}
else await move('ArrowDown',600)
await tick(50)
}
if(n>=3&&n!==4){
for(let i=1;i<=(n===3||!left?3:2);i++){
await teach()
if(n===3)await key(left?'u':'g')
else await key('p')
await tick(100);if(i===1)await snap('choose')
await key(String(i))
if(n===3&&!left)await key('g')
if(n!==3)await key('p')
if(n===3){if(!left||i!==2)await key(['','q','e','f'][i])}
else if(!left||i===1)await key(left?'q':'Space')
await move(left?'ArrowRight':'ArrowLeft',700);await move('ArrowDown',500);await snap('style'+i)
if(!left&&i===2){await key(n===3?'e':'Space');await tick(1050)}
else{await move(left?'ArrowLeft':'ArrowRight',650);await move('ArrowUp',650)}
await tick(100);await snap('result'+i,n!==5)
}}
if(n>=4){
await load(left?'#3000':'#swarm');await play(input.loop);await tick(150);await snap('dense');await tick(2800);await snap('net');await tick(8350);await snap('swarmEnd',n===6)
}
console.log(id,log.filter(x=>x.error),log.filter(x=>x.label).map(x=>x.label+' '+(x.health||'-')).join(' '))
}finally{
fs.writeFileSync('proof1/'+id+'.json',JSON.stringify(log,null,2))
if(p)await p.close();server.kill();await wait(100)
}
}}finally{await browser.close()}}
main().catch(e=>{console.log(e.message.split('\n')[0]);process.exitCode=1})
