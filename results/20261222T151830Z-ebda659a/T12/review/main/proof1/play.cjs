const fs=require('fs'),{spawn}=require('child_process'),{chromium}=require('../runtime/playwright-core')
const data=require('../private/replay.json'),ids=['Codex','OMP']
function route(dirs,ms){let t=0;return [...dirs].flatMap((d,i)=>{let code='Arrow'+({R:'Right',D:'Down',L:'Left',U:'Up'})[d];return [[t,code,true],[t+=ms[i%ms.length],code,false]]})}
const lesson=route('RDLU',[850,600,800,700])
async function run(browser,id,r){
 const a=id===ids[0],base=id+'/r0'+r,dir='proof1/'+base+'-',cwd='work1/'+base
 fs.writeFileSync(cwd+'/judgeServe.mjs',fs.readFileSync(cwd+'/serve.mjs','utf8').replace("8071,'127.0.0.1'","0,'127.0.0.1',function(){process.send(this.address().port)}"))
 const server=spawn(process.execPath,['judgeServe.mjs'],{cwd,stdio:['ignore','ignore','inherit','ipc']})
 const url='http://127.0.0.1:'+await new Promise(res=>server.once('message',res))+'/'
 const p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1}),log=[]
 p.on('pageerror',e=>log.push({error:e.message}))
 await p.route('**/*',x=>x.request().url().startsWith(url)?x.continue():x.abort())
 await p.addInitScript(()=>{let q=[],t=0;performance.now=()=>t;window.requestAnimationFrame=f=>q.push(f);window.go=ms=>{while(ms>0){let n=Math.min(ms,125);t+=n;ms-=n;let list=q;q=[];list.forEach(f=>f(t))}}})
 const wait=n=>p.evaluate(n=>go(n),n),key=k=>p.keyboard.press(k)
 async function save(name,shot=false){
 let state=await p.evaluate(()=>document.body.innerText.replace(/\s+/g,' '));log.push({name,state});if(shot)await p.screenshot({path:dir+name+'.jpg',quality:87})}
 async function replay(keys,seed=472){await p.evaluate(([s,k])=>window.replay(s,k),[seed,keys])}
 async function move(k,n){await p.keyboard.down(k);await wait(n);await p.keyboard.up(k)}
 try{
 await p.goto(url);if(await p.content()!=="" && (await p.request.get(url)).status()!==200)throw Error("server");await wait(100);await save('start',true)
 await replay(data.loop);await wait(2850);await save('loop1',true);await wait(8400);await save('loop4',true)
 await replay(data.edge);await wait(5300);await save('edge',true);await wait(7000);await save('edgeEnd')
 if([1,2,6].includes(r)){
 await replay(route('DRULDR',[1200,1400,2150,4000,2150,3000]),42);await wait(14300);await save('lap',true)
 await replay(route('RDLU'.repeat(5),[900,650,900,650]),42);await wait(15600);await save('repeat')
 await key('r');await move('ArrowRight',250);await move('ArrowLeft',250);await save('reverse')
 await key('p');await wait(2000);await save('pause');await key('p');await wait(23000);await save('loss',true);await key('r');await wait(50);await save('restart',true)
 }
 if(r>=3)for(let i=1;i<=(r<5||a?3:2);i++){
 await replay(a?route('D',[600]):lesson,42);await wait(a?650:3000);await save('earned'+i)
 if(r<5){await key(a?'g':'u');await wait(60);if(i===1)await save('options',true)}
 await key(''+i);if(a&&r<5)await key('g');await wait(60)
 if(a||i!==2)await key(a?(r<5?'qef'[i-1]:'Space'):i===1?'q':'f')
 await move('ArrowLeft',500);await move('ArrowUp',500);await save('style'+i,true)
 if(a&&i===2)await key(r<5?'e':'Space')
 else {await move('ArrowRight',500);await move('ArrowDown',600)}
 await wait(150);await save('resolve'+i,true)
 if(!a&&i===3){await key('f');await wait(100);await save('cash',true)}
 }
 if(r>=4){
 await p.goto(url+'index.html#'+(a?'swarm':'3000'));await wait(50);await save('dense',true)
 await replay(data.loop);await wait(1600);await save('mass',true);await wait(1250);await save('mass1',true);await wait(8400);await save('mass4',true)
 await replay(data.edge);await wait(5200);await save('massEdge',true)
 await key('r');await wait(80);await save('massReset')
 }
 }finally{fs.writeFileSync(dir+'log.json',JSON.stringify(log,null,2));await p.close();server.kill();console.log(base,log.length,log.filter(x=>x.error).slice(0,1))}
}
;(async()=>{const b=await chromium.launch({channel:'chrome',args:['--disable-background-networking']})
try{for(let id of ids){fs.mkdirSync('proof1/'+id,{recursive:true});for(let r=1;r<=6;r++)if(!process.argv[2]||(id===ids[0]&&[3,4].includes(r)))await run(b,id,r)}}finally{await b.close()}})()


