const {chromium}=require('../runtime/playwright-core'),fs=require('fs'),{spawn}=require('child_process')
const round=process.argv[2],wait=ms=>new Promise(f=>setTimeout(f,ms))
;(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
try{
for(const left of [true,false]){
const dir=(left?'Codex':'OMP')+'-'+round,url='http://127.0.0.1:'+(left?8111:4173)
const child=spawn(process.execPath,[left?'server.mjs':'serve.mjs'],{cwd:dir,stdio:'ignore'})
try{
await wait(300)
for(const [width,height] of [[1280,720],[390,844],[1920,1080]]){
const mobile=width===390,name=round+(left?'L':'R')+width,base='proof1/'+name,log={sameGame:fs.readFileSync(dir+'/game.mjs').equals(fs.readFileSync('public/game.mjs')),steps:[],keys:[],errors:[]}
const p=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1})
p.setDefaultTimeout(2400)
await p.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort())
p.on('pageerror',e=>log.errors.push(e.name))
const q=s=>p.locator(s).first(),act=async s=>mobile?await q(s).tap():await q(s).click(),pick=i=>act(left?'.card:has-text("'+({1:'逆风长弓',2:'仪仗长剑',3:'猎王之牙',8:'雪松吊坠'})[i]+'")':'.tile[data-id="'+i+'"]')
const state=()=>p.evaluate(()=>{const a=document.activeElement,r=a.getBoundingClientRect();return {snapshot:gameSnapshot(),focus:a.id||a.getAttribute('aria-label')||a.className||a.tagName,focusY:[r.top,r.bottom],scrollY,width:document.documentElement.scrollWidth,selected:document.querySelector('[aria-pressed=true]')?.innerText,table:document.querySelector('table')?.innerText,result:document.querySelector('#result')?.innerText}})
const shot=async(step,delay=270)=>{await wait(delay); log.steps.push({step,...await state(),text:await p.locator('body').innerText()});await p.screenshot({path:base+'-'+step+'.png'})}
const back=async()=>{if(left&&mobile&&await q('#back').isVisible())await act('#back')}
try{
await p.goto(url);await act('#reset');await shot('start');await pick(1);await shot('bow')
if(width!==1920){
await act('#equip');await shot('equipped');await act('#fight');await shot('battle',125);await shot('report',900)
if(mobile){await back();if(!await q(left?'.slotRow button':'[data-slot="武器"]').isVisible())await act(left?'#expand':'summary')}
await act(left?'.slotRow button':'[data-slot="武器"]');await shot('empty')
await pick(2);await shot('sword');await act('#equip');await shot('locked');await back()
await pick(3);await shot('level')
log.disabled=await q('#equip').isDisabled()
if(log.disabled)await q('#equip').click({timeout:350}).catch(e=>log.attempt=e.name)
else await act('#equip')
await back()
await p.selectOption('#slot','饰品');await p.selectOption('#quality','史诗');await q(left?'.emptyPack button':'#clear').scrollIntoViewIfNeeded();await shot('none')
await act(left?'.emptyPack button':'#clear');await pick(8);await shot('cedar');await back()
await p.selectOption('#sort',{index:1});await shot('sorted');await act('#equip');await shot('final');await act('#reset');await shot('reset')
await p.reload()
const key=async k=>{await p.keyboard.press(k);log.keys.push({key:k,...await state()})}
for(let i=0;i<24;i++){await key('Tab');if(await p.evaluate(()=>document.activeElement.matches('.card,.tile')))break}
await key('Home')
if(!left)await key('ArrowLeft')
await key('ArrowRight');await key('Enter');await shot('keyboard')
for(let i=0;i<16&&await p.evaluate(()=>document.activeElement.id!=='equip');i++)await key('Tab')
await key('Space');await shot('keyDone')
}
console.log(name,log.steps.map(s=>s.step+'='+s.snapshot.attack+'/'+s.snapshot.defense).join(' '))
}catch(e){console.log(name,e.message.split('\n')[0].slice(0,90));log.errors.push(e.name)}
fs.writeFileSync(base+'.json',JSON.stringify(log,null,2));await p.close()
}
}finally{child.kill()}
}
}finally{await browser.close()}
})()
