const fs=require('node:fs'), {spawn}=require('node:child_process'), path=require('node:path'), {chromium}=require('../runtime/playwright-core')
const input=require('../private/replay.json'), wait=ms=>new Promise(r=>setTimeout(r,ms))
const prep=()=>{for(let [side,folder] of [['L','OMP'],['R','Codex']])if(!fs.existsSync('work1/'+side))fs.cpSync(folder,'work1/'+side,{recursive:true})}
async function main(){
prep()
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking','--disable-sync']})
try{for(let n of [6])for(let side of ['L','R']){
const left=side==='L', id=side+"-live", cwd='work1/'+side+'/r0'+n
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
const tick=async ms=>{await wait(ms);t+=ms}
const snap=async(label,photo=true)=>{
let data=await p.evaluate(()=>({ui:document.body.innerText.replace(/\s+/g,' '),health:document.querySelector('#hearts')?.ariaLabel||document.querySelector('#hull')?.dataset.hp}))
if(photo)await p.screenshot({path:'proof1/'+id+'-'+label+'.jpg',quality:91})
log.push({t,label,...data})}
const play=async (keys,seed=input.seed)=>{await p.evaluate(([s,k])=>window.replay(s,k),[seed,keys]);log.push({seed,keys});t=0}
const key=async k=>{await p.keyboard.press(k);log.push({t,key:k})}
const move=async (k,ms)=>{log.push({t,hold:k,ms});await p.keyboard.down(k);await tick(ms);await p.keyboard.up(k)}
const load=async (suffix='')=>{if(suffix)await p.goto("about:blank");await p.goto(url+suffix);t=0;log.push({page:suffix||'index'});await tick(100)}
await load()
await play([])
const box=async (dirs,times)=>{for(let i=0;i<4;i++)await move('Arrow'+dirs[i],times[i])}
await box(['Right','Down','Left','Up'],[850,600,775,720])
await key('p');await tick(350);await snap('pause')
await key(left?'2':'3');await key('p')
await box(['Left','Up','Right','Down'],[920,710,860,860])
await snap('mirror')
const rect=await p.locator('canvas').first().boundingBox()
let x=rect.x+rect.width/2,y=rect.y+rect.height/2
await p.mouse.move(x,y);await p.mouse.down()
for(let [dx,dy] of [[-100,0],[0,100],[100,0],[0,-100]]){log.push({drag:[dx,dy]});await p.mouse.move(x+dx,y+dy);await tick(620)}
await p.mouse.up();await snap('drag')
await key('r');await tick(250);await snap('reset')
await load(left?'#3000':'#swarm')
await play(input.loop);await tick(3200);await snap('swarm');await tick(9700);await snap('finish')
console.log(id,log.filter(x=>x.error),log.filter(x=>x.label).map(x=>x.label+' '+(x.health||'-')).join(' '))
}finally{
fs.writeFileSync('proof1/'+id+'.json',JSON.stringify(log,null,2))
if(p)await p.close();server.kill();await wait(100)
}
}}finally{await browser.close()}}
main().catch(e=>{console.log(e.message.split('\n')[0]);process.exitCode=1})
