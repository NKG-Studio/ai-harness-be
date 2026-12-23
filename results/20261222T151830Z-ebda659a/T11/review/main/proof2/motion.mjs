import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {chromium} from '../runtime/playwright-core/index.mjs'
const b=await chromium.launch({channel:'chrome',args:['--disable-background-networking','--js-flags=--random-seed=11']})
try{
for (const [id,port,file] of [['Codex',8111,'server.mjs'],['OMP',4173,'serve.mjs']]){
const s=spawn(process.execPath,[file],{cwd:'run2/'+id,windowsHide:true})
try{
const out='proof2/'+id+'/',url='http://127.0.0.1:'+port+'/',report=[]
for(let width of [1280,390])for(let reducedMotion of ['no-preference','reduce']){
const p=await b.newPage({viewport:{width,height:width===390?844:720},deviceScaleFactor:1,reducedMotion})
await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort())
await p.waitForTimeout(300)
await p.goto(url)
await p.waitForTimeout(550)
const data={width,reducedMotion,steps:[]}
async function move(selector){
const focus=()=>p.evaluate(()=>{let a=document.activeElement,r=a.getBoundingClientRect();return [a.id||a.getAttribute('aria-label')||a.tagName, Math.round(r.top),document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button,select,summary')===a]})
const path=[await focus()]
while(!await p.evaluate(s=>document.activeElement.matches(s),selector)){
 await p.keyboard.press('Tab');path.push(await focus());if(path.length>30)throw Error('focus')
}
await p.keyboard.press('Enter')
const animations=await p.evaluate(()=>document.getAnimations().map(a=>({element:a.effect.target.id||a.effect.target.getAttribute('class'),name:a.animationName||a.transitionProperty||'WAAPI',duration:a.effect.getTiming().duration,frames:a.effect.getKeyframes().map(f=>[f.opacity,f.transform,f.clipPath,f.backgroundColor])})))
data.steps.push({selector,tabs:path.length-1,path,after:await focus(),animations,state:await p.evaluate(()=>window.gameSnapshot())})
await p.waitForTimeout(750)
}
await move('#reset')
await move('#pack button:nth-child(2)')
await move('#equip')
await move('#fight')
if(reducedMotion==='no-preference')await p.screenshot({path:out+width+'-keys-late.png'})
await p.waitForTimeout(2400)
if(reducedMotion==='no-preference')await p.screenshot({path:out+width+'-keys-settled.png'})
if(width===1280 && reducedMotion==='no-preference'){
 await p.goto(url+(id==='Codex'?'evidence/index.html':'proof/demo.html'))
 const gallery=[]
 async function snapshot(action){
 gallery.push(await p.evaluate(async action=>{
 const imgs=Array.from(document.querySelectorAll('article img,.pair img'))
 await Promise.all(imgs.map(i=>i.decode()))
 return {action,caption:document.querySelector('#caption,#explanation').textContent,images:imgs.map(i=>i.getAttribute('src')),selected:document.querySelector('section [aria-pressed=true],option:checked')?.textContent??null}
 },action))
 }
 await snapshot('初次进入')
 if(id==='Codex')await p.locator('section button').nth(2).click()
 else await p.selectOption('#step','compare')
 await snapshot('选比较长弓')
 await p.click('[data-width="390"]')
 await snapshot('切换到390')
 await p.screenshot({path:out+'resize.png'})
 fs.writeFileSync(out+'resize.json',JSON.stringify(gallery,null,2))
}
report.push(data)
console.log(id,width,reducedMotion,data.steps.map(t=>[t.tabs,t.animations.length]))
await p.close()
}
fs.writeFileSync(out+'motion.json',JSON.stringify(report,null,2))
}finally{s.kill()}
}
}finally{await b.close()}

