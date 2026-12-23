const {chromium}=require('../runtime/playwright-core'),fs=require('fs'),{spawn}=require('child_process'),path=require('path'),assert=require('assert')
const delay=n=>new Promise(r=>setTimeout(r,n)), round=process.argv[2],root='proof1/'
const initial=JSON.parse(fs.readFileSync('private/initial.json'))
async function run(id){
 const left=id[0]=='L',cwd='work1/'+id,port=left?4173:8111,url='http://127.0.0.1:'+port+'/'
 const server=spawn(process.execPath,[left?'serve.mjs':'server.mjs'],{cwd,windowsHide:true})
 let ctx
 try{
 await new Promise((res,rej)=>{server.stdout.once('data',res);server.once('exit',()=>rej(Error('startup')))})
 assert(fs.readFileSync('public/game.mjs').equals(fs.readFileSync(cwd+'/game.mjs')))
 for(let [width,height,mode] of [[1280,720,'mouse'],[390,844,'touch'],[1920,1080,'mouse'],[1280,720,'key'],[390,844,'key'],[1280,720,'touch'],[390,844,'mouse']]){
 const name=id+'-'+width+'-'+mode,logs=[],errors=[],full=width===1280&&mode==='mouse'||width===390&&mode==='touch',key=mode==='key'
 ctx=await chromium.launchPersistentContext(path.resolve('work1/profile'+name),{channel:'chrome',viewport:{width,height},hasTouch:mode==='touch',deviceScaleFactor:1,headless:true,args:['--disable-background-networking','--disable-sync','--no-first-run']})
 await ctx.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort())
 const p=ctx.pages()[0];p.setDefaultTimeout(3000)
 p.on('pageerror',e=>errors.push(e.message.split('\n')[0]))
 const shot=s=>p.screenshot({path:root+name+'-'+s+'.png'})
 let tabs=0
 async function record(step){
 await delay(full?300:120)
 const row=await p.evaluate(()=>{
 const a=document.activeElement,desc=x=>x&&(x.id||x.getAttribute('aria-label')||x.tagName),rect=a.getBoundingClientRect()
 return {state:gameSnapshot(),selected:desc(document.querySelector('[aria-pressed=true]')),focus:desc(a),focusY:[rect.top,rect.bottom],scroll:scrollY,overflow:document.documentElement.scrollWidth-innerWidth,button:document.querySelector('#equip').innerText,disabled:document.querySelector('#equip').disabled,preview:document.querySelector('table')?.innerText,result:document.querySelector('#result').innerText}
 })
 logs.push({step,tabs,...row});tabs=0
 if(full||width===1920||key&&['bow','wear'].includes(step))await shot(step)
 if(step==='reset'||step==='end')assert.deepStrictEqual(row.state,initial)
 if(step==='fight')assert.equal(row.state.lastBattle,'造成 44 伤害，受到 13 伤害')
 if(step==='low')assert(row.disabled)
 if(step==='sorted')assert(row.selected.includes('雪松吊坠'))
 if(step==='final')assert(row.state.attack===19&&row.state.defense===19)
 }
 const item=s=>'#pack button[aria-label*="'+s+'"]'
 async function act(sel,opt){
 const b=p.locator(sel).first()
 if(key){
 for(let j=0;!(await b.evaluate(e=>document.activeElement===e));j++){
 if(j>=32)throw Error('tab '+sel)
 await p.keyboard.press('Tab');tabs++
 }
 await p.keyboard.press('Enter')
 }else if(opt!==undefined)await b.selectOption({index:opt})
 else if(mode==='touch')await b.tap()
 else await b.click()
 await delay(70)
 }
 try{
 await p.goto(url);await p.waitForSelector('#pack button')
 if(full||width===1920)await shot('start')
 await act('#reset');await record('reset')
 await act(item('逆风长弓'));await record('bow')
 await act('#equip');await record('wear')
 await act('#fight');await record('fight')
 if(full||width===1920){
 await delay(750);await shot('report')
 if(width===390)await act(left?'summary':'#expand')
 await act('button[aria-label*="卸下"][aria-label*="武器"]');await record('off')
 await act(item('银纹'));await record('sword')
 await act('#equip');await record('locked')
 await act(item('猎王'));await record('low')
 const btn=p.locator('#equip'),box=await btn.boundingBox()
 if(box&&box.y>0&&box.y+box.height<height)await (mode==='touch'?p.touchscreen:p.mouse)[mode==='touch'?'tap':'click'](box.x+box.width/2,box.y+box.height/2)
 await record('denied')
 await act('#slot',3);await act('#quality',3);await record('empty')
 await act('#pack button');await record('clear')
 await act(item('雪松'));await record('pendant')
 await act('#sort',1);await record('sorted')
 await act('#equip');await record('final')
 await act('#reset');await record('end')
 }
 }catch(e){errors.push(e.message.split('\n')[0].replaceAll(process.cwd(),'.'));await shot('error')}
 fs.writeFileSync(root+name+'.json',JSON.stringify({name,gameMatches:true,logs,errors},null,2))
 console.log(name,logs.length,errors)
 await ctx.close();ctx=null
 }
 }finally{server.kill();await ctx?.close()}
}
(async()=>{for(const side of process.argv[3]||'LR')await run(side+round)})().catch(e=>console.log(e.message.split('\n')[0].replaceAll(process.cwd(),'.')))
