const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process')
const {chromium}=require('../runtime/playwright-core')
const priv=JSON.parse(fs.readFileSync('private/replay.json'))
const work=path.resolve('trial1'), out='proof1/'
const ids={L:'Codex',R:'OMP'}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const route=(moves,hz=1000)=>{let t=0;return moves.flatMap(([d,n])=>[[Math.floor(t*1000/hz),'Arrow'+d,true],[Math.floor((t+=n)*1000/hz),'Arrow'+d,false]])}
const square=n=>['Right','Down','Left','Up'].map(d=>[d,n])
const tutorial=L=>L?[['Down',600]]:[['Right',850],['Down',600],['Left',800],['Up',700]]
const filename=process.argv[2]||'rounds'
const log=obj=>fs.appendFileSync(out+filename+'.jsonl',JSON.stringify(obj)+'\n')
async function run(b,r,s,dense=false,live=false){
 const L=s==='L',id=ids[s],sub='r0'+r,tag=s+r+(dense?'dense':'')+(live?'live':'')
 const cwd=path.join(work,id,sub)
  const launch=fs.readFileSync(path.join(cwd,'serve.mjs'),'utf8').replace("8071,'127.0.0.1'","0,'127.0.0.1',function(){console.log(this.address().port)}")
 const srv=spawn(process.execPath,['--input-type=module','-e',launch],{cwd,stdio:['ignore','pipe','ignore']})
 let p
 try{
  const port=await new Promise((resolve,reject)=>{srv.stdout.once('data',x=>resolve(Number(x.toString().trim())));srv.on('exit',()=>reject(Error('serve')))})
 const url='http://127.0.0.1:'+port+'/'
 if(!Buffer.from(await (await fetch(url)).arrayBuffer()).equals(fs.readFileSync(path.join(cwd,'index.html'))))throw Error('index mismatch')
 log({tag,id,sub,indexMatchesCopy:true})
 p=await b.newPage()
 await p.route('**/*',rt=>rt.request().url().startsWith(url)?rt.continue():rt.abort())
 p.on('pageerror',e=>log({tag,error:e.name}))
 if(!live) await p.addInitScript(()=>{
 let t=0,q=[]
 performance.now=()=>t
 window.requestAnimationFrame=cb=>q.push(cb)
 window.advance=ms=>{while(ms>0){let dt=Math.min(50,ms);ms-=dt;t+=dt;let c=q;q=[];c.forEach(f=>f(t))}}
 })
 await p.goto(url+(dense?(L?'#swarm':'#3000'):''))
 await p.waitForFunction(()=>typeof window.replay==='function',null,{polling:50,timeout:2500})
 const go=ms=>live?wait(ms):p.evaluate(n=>advance(n),ms)
 const play=(keys=[],seed=priv.seed)=>p.evaluate(([seed,keys])=>window.replay(seed,keys),[seed,keys])
 const press=k=>p.keyboard.press(k)
 const move=async moves=>{for(let [d,n] of moves){await p.keyboard.down('Arrow'+d);await go(n);await p.keyboard.up('Arrow'+d)}}
 const snap=async(label,save=true)=>{
 const hud=await p.evaluate(()=>document.body.innerText.replace(/\s+/g,' '))
 const file=tag+'-'+label+'.png'
 if(save)await p.screenshot({path:out+file})
 log({tag,id,sub,label,hud,...save?{file}:{}})
 }
 await go(50)
 if(filename==='repeat'){
 for(const seed of [472,42,1,2,3,4,5,6]){
 for(const size of [700,1000]){
 const keys=route(Array(14).fill(square(size)).flat())
 await play(keys,seed);await go(4*size*14+500)
 await snap('repeat'+seed+'-'+size,seed===472)
 }
 }
 return
 }
 if(live){
 await play();await go(150);await snap('start')
 await move(tutorial(L));await go(90);await snap('guided')
 await press('p');await go(180);await snap('pause');await press('p')
 await press(L?'3':'2');await move([['Left',450],['Down',600],['Right',500],['Up',700]]);await snap('mirror')
 await press('r');await go(180);await snap('restart')
 const box=await p.locator('canvas').first().boundingBox()
 await p.mouse.move(box.x+box.width*.5,box.y+box.height*.5);await p.mouse.down()
 await p.mouse.move(box.x+box.width*.8,box.y+box.height*.5,{steps:6});await go(530);await p.mouse.up();await snap('drag')
 return
 }
 if(r===1||r===6)await snap('start')
 if(!dense){
 await play(priv.loop)
 await go(2830);await snap('loop1')
 await go(8440);await snap('loop4')
 if(r===1||r===6){
 await play([[0,'ArrowRight',true],[50,'ArrowRight',false]])
 await go(21000);await snap('idle');await press('r');await go(100);await snap('restart')
 }
 if(r===2||r===6){
 await play(priv.edge);await go(4100);await snap('edge');await go(3400);await snap('corner')
 const edge=[['Right',4800],['Down',2800],['Left',4800],['Up',2800]]
 await play(route([...edge,...edge]));await go(24500);await snap('perimeter')
 }
 if(r===3||r>=5){
 for(let i=1;i<=(r===3||L?3:2);i++){
 await play(route(tutorial(L)),42);await go(3000*(+!L)+650*(+L))
 if(r===3){await press(L?'g':'u');await go(50);if(i===1)await snap('menu')}
 await press(String(i));await go(50)
 if(r===3&&L)await press('g')
 if(r===3&&(L||i!==2))await press(['','q','e','f'][i])
 if(r>=5&&(L||i===1))await press(L?'Space':'q')
 await move([['Right',600],['Down',520]])
 if(L&&i===2)await press(r===3?'e':'Space')
 await go(90);await snap('skill'+i)
 if(L&&i===2)await go(1100)
 else await move([['Left',600],['Up',640]])
 await go(50);await snap('close'+i)
 }
 }
 if(r===6){
 const shift=[['Right',30],...square(65),['Left',30],...square(65)]
 const keys=L?route([['Down',120],...Array(4).fill([['Left',280],['Up',160],['Right',280],['Down',160]]).flat()],120):route(Array(6).fill(shift).flat(),60).concat([[5000,'Digit2',true]])
 await play(keys,42);await go(37000);await snap('win')
 }
 }else{
 await play(priv.loop);await go(1000);await snap('crowd');await go(1850);await snap('first');await go(8400);await snap('four')
 await press('r');await go(100);await snap('restart')
 if(r===6){await play(route(Array(5).fill(square(60)).flat(),60),42);await go(4080);await snap('square');await go(16100);await snap('finish')}
 }
 }finally{if(p)await p.close();srv.kill();await wait(100)}
}
;(async()=>{
const b=await chromium.launchPersistentContext(path.join(work,'profile1'),{channel:'chrome',headless:true,viewport:{width:1920,height:1080},deviceScaleFactor:1,env:{...process.env,TEMP:work,TMP:work},args:['--disable-background-networking','--disable-sync','--no-first-run','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
try{
 fs.writeFileSync(out+filename+'.jsonl','')
 for(const r of (filename==='rounds'?[1,2,3,4,5,6]:[6]))for(const s of ['L','R']){
 console.log(s,r)
 await run(b,r,s,false,filename==='live')
 if(r>=4&&filename==='rounds')await run(b,r,s,true)
 }
}finally{await b.close()}
})().catch(e=>{console.log(e.name,e.message.split('\n')[0].replace(/.*[\\/]/,'').slice(0,90));process.exitCode=1})


