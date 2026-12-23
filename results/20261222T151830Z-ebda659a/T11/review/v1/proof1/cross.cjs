const {chromium}=require('../runtime/playwright-core'),fs=require('fs'),{spawn}=require('child_process')
;(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
const records=[]
try{
for(const round of ['01','02'])for(const left of [true,false]){
const cwd=(left?'Codex':'OMP')+'-'+round,url='http://127.0.0.1:'+(left?8111:4173)
const child=spawn(process.execPath,[left?'server.mjs':'serve.mjs'],{cwd,stdio:'ignore'})
try{
await new Promise(f=>setTimeout(f,200))
for(const [width,height] of [[390,844],[1280,720]]){
const touch=width===1280,p=await b.newPage({viewport:{width,height},hasTouch:touch,deviceScaleFactor:1})
await p.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort())
p.setDefaultTimeout(2000)
await p.goto(url)
const act=async s=>touch?p.tap(s):p.click(s)
const rec={round,left,width,touch,steps:[]}
for(const selector of ['#reset',left?'.card:has-text("灰羽斗篷")':'.tile[data-id="5"]',...(left&&!touch?['#back']:[]),left?'.card:has-text("逆风长弓")':'.tile[data-id="1"]','#equip']){
await act(selector)
rec.steps.push(await p.evaluate(()=>({selected:document.querySelector('[aria-pressed=true]').innerText,table:document.querySelector('table').innerText,snapshot:gameSnapshot()})))
}
console.log(round,left,width,rec.steps.at(-1).snapshot.attack)
records.push(rec);await p.close()
}
}finally{child.kill()}
}
}finally{fs.writeFileSync('proof1/cross.json',JSON.stringify(records,null,2));await b.close()}
})()
