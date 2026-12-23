const {chromium}=require('../runtime/playwright-core'),fs=require('fs'),{spawn}=require('child_process')
;(async()=>{const b=await chromium.launch({channel:'chrome',args:['--disable-background-networking']})
try{for(const id of ['Codex','OMP']){
const s=spawn(process.execPath,['judgeServe.mjs'],{cwd:'work1/'+id+'/r06',stdio:['ignore','ignore','ignore','ipc']})
const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
try{
await p.addInitScript(()=>{let q=[],t=0;performance.now=()=>t;window.requestAnimationFrame=f=>q.push(f);window.go=()=>{for(let j=0;j<90;j++){t+=125;let list=q;q=[];list.forEach(f=>f(t))}}})
await p.goto('http://127.0.0.1:'+await new Promise(r=>s.once('message',r))+'/'+(id==='Codex'?'#swarm':'#3000'))
let scores=[]
for(let seed of [472,42,472])scores.push(await p.evaluate(([seed,loop])=>{replay(seed,loop);go();return {seed,score:document.querySelector('#score,#caught').textContent,time:document.querySelector('#timer').textContent}},[seed,require('../private/replay.json').loop]))
console.log(id,scores);fs.writeFileSync('proof1/'+id+'/repeat.json',JSON.stringify(scores))
}finally{s.kill();await p.close()}
}}finally{await b.close()}})()
