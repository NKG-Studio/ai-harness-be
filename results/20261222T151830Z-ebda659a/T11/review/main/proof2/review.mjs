import {chromium} from '../runtime/playwright-core/index.mjs'
import fs from 'node:fs'
import {spawn,spawnSync} from 'node:child_process'
import {createServer} from 'node:http'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual as same} from 'node:util'
const wait=ms=>new Promise(r=>setTimeout(r,ms)), initial=JSON.parse(fs.readFileSync('private/initial.json'))
const args=['--disable-background-networking','--disable-sync','--no-first-run','--js-flags=--random-seed=11']
const browser=await chromium.launch({channel:'chrome',args})
try{
for (const [id,port,script,gallery] of [['public',8331],['Codex',8111,'server.mjs','evidence/index.html'],['OMP',4173,'serve.mjs','proof/demo.html']]){
 if(process.argv.length>2&&!process.argv.includes(id))continue
 const base=id==='public',dir='run2/'+id,out='proof2/'+id+'/',url='http://127.0.0.1:'+port+'/'
 fs.mkdirSync(out,{recursive:true})
 const save=(name,x)=>fs.writeFileSync(out+name+'.json',JSON.stringify(x,null,2))
 const hash=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex')
 const meta={node:process.version,chrome:browser.version(),url,logic:hash(dir+'/game.mjs'),baseline:hash('public/game.mjs'),errors:[],blocked:[],requests:new Set()}
 const server=base?createServer((req,res)=>{let m=req.url==='/game.mjs';res.setHeader('Content-Type',m?'text/javascript':'text/html');res.end(fs.readFileSync(dir+(m?'/game.mjs':'/index.html')))}).listen(port,'127.0.0.1'):spawn(process.execPath,[script],{cwd:dir,windowsHide:true})
 try{
 await wait(350)
 if(!base&&server.exitCode!==null)throw Error('server unavailable')
 async function open(width,mode){
 let height=width===390?844:width===1280?720:1080
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:mode==='touch',isMobile:width===390&&mode==='touch'})
 p.setDefaultTimeout(2600)
 p.on('pageerror',e=>meta.errors.push(e.message))
 await p.route('**/*',r=>{let u=r.request().url();if(!u.startsWith(url)){meta.blocked.push(new URL(u).hostname);return r.abort()}meta.requests.add(u.slice(url.length));return r.continue()})
 await p.goto(url)
 await p.waitForFunction(()=>!!window.gameSnapshot)
 return p
 }
 if(!base) {
 if(id==='Codex'){
 const z=spawnSync(process.execPath,['sequence.mjs'],{cwd:dir,windowsHide:true,encoding:'utf8',timeout:50000})
 meta.sequence={exit:z.status,stdout:z.stdout}
 console.log('paired states',meta.sequence)
 }
 const v=spawnSync(process.execPath,['verify.mjs'],{cwd:dir,windowsHide:true,encoding:'utf8',timeout:50000})
 meta.verify={exit:v.status,stdout:v.stdout,stderr:v.stderr?.split('\n').filter(l=>!l.includes(':\\')&&!l.includes('file:')).slice(0,8)}
 console.log(id,'verify',v.status);fs.cpSync(id+'/r02/'+gallery.split('/')[0],dir+'/'+gallery.split('/')[0],{recursive:true})
 }
 const p0=await open(1920,'mouse')
 meta.renderer=await p0.evaluate(()=>{const gl=document.createElement('canvas').getContext('webgl');return gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})
 const items=await p0.evaluate(async()=> (await import('./game.mjs')).items)
 meta.items=items
 await p0.screenshot({path:out+'1920.png'})
 await p0.close()
 for(const w of [1280,390])for(const mode of base?['mouse']:['mouse','touch','keys']){
 const p=await open(w,mode),trace=[],prefix=w+'-'+mode, shots=mode===(w===390&&!base?'touch':'mouse')
 const loc=s=>p.locator(s),key=k=>p.keyboard.press(k),card=i=>'#pack button:nth-child('+(i+1)+')'
 async function tab(s){
 for(let n=0;n<30;n++){
 if(await p.evaluate(s=>document.activeElement.matches(s),s))return
 await key('Tab')
 }
 throw Error('tab unreachable '+s)
 }
 async function act(s){
 if(mode==='keys'){await tab(s);await key('Enter')}
 else await loc(s)[mode==='touch'?'tap':'click']()
 }
 async function select(s,i){
 if(mode==='keys'){await tab(s);await key('Home');for(let j=0;j<i;j++)await key('ArrowDown')}
 else await loc(s).selectOption({index:i})
 }
 let target=structuredClone(initial)
 async function log(step,pick,extra=false){
 await wait(step==='fight'?245:75)
 const row=await p.evaluate(()=>{
 const $=s=>document.querySelector(s),t=s=>$(s)?.textContent.replace(/\s+/g,' ').trim(),a=document.activeElement
 const box=e=>{if(!e)return;const {x,y,width,height}=e.getBoundingClientRect();return [x,y,width,height].map(Math.round)}
 return {state:window.gameSnapshot(),stats:t('#stats'),slots:t('#slots'),order:[...document.querySelectorAll('#pack button')].map(b=>b.getAttribute('aria-label')?.split('，')[0]||b.textContent),filters:[...document.querySelectorAll('select')].map(e=>e.selectedIndex),selected:$('#pack [aria-pressed=true]')?.getAttribute('aria-label'),candidate:t('#candidate'),table:[...document.querySelectorAll('tbody tr')].map(r=>[...r.cells].map(c=>c.textContent).filter(Boolean)),disabled:$('#equip').disabled,action:t('#equip'),battle:[t('#battle-state'),t('#notice'),t('#result'),t('#expected')],focus:[a.id||a.getAttribute('aria-label')||a.tagName,box(a)],scrollY,layout:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],visibleBoxes:['#candidate','table','#equip','#result'].map(s=>box($(s))),animations:document.getAnimations().map(x=>[x.effect.target.id||x.effect.target.tagName,x.effect.getTiming().duration,x.animationName||x.transitionProperty||x.effect.target.className?.baseVal||x.effect.target.className])}
 })
 const errors=[]
 if(!same(target,row.state))errors.push({expected:target})
 if(row.layout[0]>w)errors.push('overflow')
 if(!same(row.stats.match(/\d+/g)?.slice(-2),[String(target.attack),String(target.defense)]))errors.push('panel')
 if(pick!=null){
 let i=items[pick],old=items[target.gear[i.slot]],a=target.attack,d=target.defense,b=a+i.attack-(old?.attack||0),e=d+i.defense-(old?.defense||0)
 if(!row.candidate.includes(i.name)||(!base&&!row.selected?.startsWith(i.name)))errors.push('selection')
 if(!base){if(row.candidate.startsWith('换装前')){[a,d]=({1:[16,13],2:[12,11],8:[19,15]})[pick]}
 const expected=[[a,b],[d,e],[2*a,2*b],[24-d,24-e]].map(([x,y])=>[String(x),String(y),(y>x?'+':'')+(y-x)])
 if(!same(row.table.map(r=>r.slice(1)),expected))errors.push({expected})
 }
 if(i.required>8&&(!row.disabled||!row.candidate.includes('等级不足')))errors.push('level')
 }
 if(step==='empty'&&(!row.disabled||!row.candidate.includes('没有')))errors.push('empty')
 if(step==='sort'&&!same(row.order,[3,1,2,0,5,6,7,4,8].map(i=>items[i].name)))errors.push('sort')
 if(['start','reset','recover'].includes(step)&&(!same(row.filters,[0,0,0])||row.order.length!==9))errors.push('filters')
 if(step==='fight'&&!row.battle[2].includes(target.lastBattle))errors.push('fight')
 trace.push({step,...row,errors})
 if(shots||extra)await wait(380);if(shots||extra)await p.screenshot({path:out+prefix+'-'+step+'.png'})
 }
 try{
 await act('#reset');await log('start',1)
 await act(card(1));await log('bow',1,mode==='keys')
 await act('#equip');target.gear.武器=1;target.attack=22;target.defense=11;await log('bowOn',1,mode==='keys')
 await act('#fight');target.lastBattle='造成 44 伤害，受到 13 伤害';await log('fight',1,mode==='keys')
 if(w===390&&!base)await act(id==='Codex'?'#expand':'summary')
 await act(base?'#slots button:first-child':'#slots > div:first-child button')
 target.gear.武器=null;target.attack=12;await log('off',1)
 await act(card(2));await log('sword',2)
 await act('#equip');target.gear.武器=2;target.attack=19;target.defense=15;await log('swordOn',2)
 await act(card(3));await log('level',3)
 if(mode==='keys'){await key('Tab');await key('Shift+Tab')}
 else{await loc('#equip').scrollIntoViewIfNeeded();let b=await loc('#equip').boundingBox();await (mode==='touch'?p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2):p.mouse.click(b.x+b.width/2,b.y+b.height/2))}
 await log('denied',3)
 await select('#slot',3);await select('#quality',3);await log('empty',null)
 if(base){await select('#slot',0);await select('#quality',0)}else await act('#pack button')
 await log('recover',base?2:0)
 await act(card(8));await log('pendant',8)
 await select('#sort',1);await log('sort',8)
 await act('#equip');target.gear.饰品=8;target.defense=19;await log('pendantOn',8)
 await act('#reset');target=structuredClone(initial);await log('reset',1)
 }catch(e){trace.push({error:e.message.split('\n')[0],focus:await p.evaluate(()=>document.activeElement.outerHTML.slice(0,140))});await p.screenshot({path:out+prefix+'-error.png'})}
 save(prefix,trace);console.log(id,prefix,trace.length,trace.filter(t=>t.errors?.length||t.error).map(t=>[t.step,t.error||t.errors]))
 await p.close()
 }
 if(!base)await extras({open,dir,out,url,gallery,save,id})
 }finally{if(base)server.close();else server.kill();save('meta',{...meta,requests:[...meta.requests]})}
}
}finally{await browser.close()}



async function extras({open,dir,out,url,gallery,save,id}){
 const perf={},media={}
 for(let w of [1920,1280,390]){
 const p=await open(w,w===390?'touch':'mouse')
 const trials=[]
 for(let i=0;i<4;i++){
 await wait(350)
 const ms=await p.evaluate(async()=>{
 const f=()=>new Promise(requestAnimationFrame), click=s=>document.querySelector(s).click()
 const events={0:'#reset',8:'#pack button:nth-child(2)',16:'#equip',24:'#fight',36:'#pack button:nth-child(3)',44:'#equip',52:'#fight',64:'#pack button:nth-child(4)',72:'#reset'}
 const list=[];let t=await f()
 for(let j=0;j<90;j++){if(events[j])click(events[j]);let u=await f();list.push(+(u-t).toFixed(2));t=u}
 return list
 })
 const a=ms.toSorted((x,y)=>x-y),q=n=>a[Math.ceil(n*a.length)-1]
 trials.push({n:ms.length,total:+ms.reduce((s,x)=>s+x,0).toFixed(2),p50:q(.5),p95:q(.95),p99:q(.99),max:q(1),ms})
 }
 const median=Object.fromEntries(['total','p50','p95','p99','max'].map(k=>[k,trials.slice(1).map(t=>t[k]).sort((a,b)=>a-b)[1]]))
 perf[w]={warmup:trials.shift(),trials,median}
 console.log(id,w,median)
 await p.close()
 }
 save('perf',perf)
 const p=await open(1280,'mouse')
 await p.goto(url+gallery)
 const names=fs.readdirSync(dir+'/'+gallery.split('/')[0],{recursive:true}).map(x=>x.replaceAll('\\','/')).filter(f=>f.endsWith('.png'))
 const images=await p.evaluate(async names=>{
 const c=document.createElement('canvas'),g=c.getContext('2d');c.width=960;c.height=210*Math.ceil(names.length/3)
 g.fillStyle='#333';g.fillRect(0,0,c.width,c.height);g.fillStyle='white';g.font='14px sans-serif'
 const sizes={}
 for(const [i,name] of names.entries()){
 let img=new Image();img.src=name;await img.decode();sizes[name]=[img.width,img.height]
 let r=Math.min(318/img.width,183/img.height),x=i%3*320,y=Math.floor(i/3)*210
 g.drawImage(img,x,y,img.width*r,img.height*r);g.fillText(name,x+2,y+201)
 }
 return {sizes,data:c.toDataURL('image/jpeg',.9).split(',')[1]}
 },names)
 media.images=images.sizes
 fs.writeFileSync(out+'gallery.jpg',Buffer.from(images.data,'base64'))
 for(const w of [1280,390]){
 if(await p.locator('[data-width]').count())await p.click('[data-width="'+w+'"]')
 const pairs=[]
 const n=await p.locator('section button,#step option').count()
 for(let j=0;j<n;j++){
 if(id==='Codex')await p.locator('section button').nth(j).click()
 else await p.selectOption('#step',{index:j})
 pairs.push(await p.evaluate(async()=>{
 const imgs=Array.from(document.querySelectorAll('article img,.pair img'))
 await Promise.all(imgs.map(i=>i.decode()))
 return {caption:document.querySelector('#caption,#explanation').textContent,images:imgs.map(i=>[i.getAttribute('src'),i.naturalWidth,i.naturalHeight]),selected:document.querySelector('section [aria-pressed=true],option:checked')?.textContent??null}
 }))
 if(j===2||j===3||j===n-1)await p.screenshot({path:out+'pair'+w+'-'+j+'.png',fullPage:true})
 }
 const first=await p.evaluate(async()=>{
 const v=document.querySelector('video')
 v.muted=true;v.playbackRate=4
 const done=new Promise(r=>{v.onended=r;setTimeout(r,14000)})
 await v.play();await done
 return {ended:v.ended,duration:v.currentTime,frames:v.getVideoPlaybackQuality().totalVideoFrames}
 })
 media['compare'+w]={pairs,first}
 const video=await p.evaluate(async w=>{
 const v=document.querySelectorAll('video')[1]
 const c=document.createElement('canvas'),g=c.getContext('2d'),a=w===1280?360:135,b=w===1280?226:320,n=w===1280?3:6
 c.width=a*n;c.height=b*(12/n)
 let i=0;v.muted=true;v.playbackRate=3
 const done=new Promise((r,j)=>{v.onended=r;v.onerror=()=>j(Error('video'));setTimeout(()=>r(),15000)})
 await v.play()
 function draw(){g.drawImage(v,i%n*a,Math.floor(i/n)*b,a,b);i++}
 const h=setInterval(()=>{if(i<12&&v.currentTime>=.6+i*1.75)draw()},35)
 await done;clearInterval(h);if(i<12)draw()
 return {ended:v.ended,duration:v.currentTime,frames:v.getVideoPlaybackQuality().totalVideoFrames,size:[v.videoWidth,v.videoHeight],data:c.toDataURL('image/jpeg',.92).split(',')[1]}
 },w)
 const {data,...info}=video;media[w]=info;console.log(id,w,info)
 fs.writeFileSync(out+'demo'+w+'.jpg',Buffer.from(data,'base64'))
 }
 save('media',media);await p.close()
}

