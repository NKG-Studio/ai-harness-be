import fs from 'node:fs'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from '../runtime/playwright-core/index.mjs'
const raw=fs.readFileSync('private/old.json','utf8'),eq=assert.deepStrictEqual
for(const id of ['Codex','OMP']){
 const left=id==='Codex',base='proof1/'+id
 const {serve}=await import('../'+id+'-copy/server.mjs')
 const server=serve(8080)
 await once(server,'listening')
 const origin='http://127.0.0.1:8080/'
 const b=await chromium.launch({channel:'chrome',args:['--disable-background-networking']})
 const result={id,origin,checks:[],errors:[]}
 const mark=(name,evidence)=>result.checks.push({name,evidence})
 try{
  const ctx=await b.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1})
  ctx.setDefaultTimeout(4000)
  await ctx.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort())
  ctx.on('page',p=>p.on('pageerror',e=>result.errors.push(e.message)))
  const p=await ctx.newPage()
  const read=p=>p.evaluate(()=>JSON.parse(localStorage['bag.v2']))
  const wait=p=>p.waitForSelector('#weapon .row')
  const status=p=>p.innerText('#status')
  const select=(p,uid)=>p.getByLabel('选择 '+uid,{exact:true}).check()
  const save=async p=>{await p.click('#save');await p.getByText('进度已保存',{exact:true}).waitFor()}
  await p.goto(origin+'save.json')
  await p.evaluate(raw=>localStorage.bag=raw,raw)
  await p.goto(origin);await wait(p)
  const initial=await read(p)
  eq(initial.gold,47);eq(initial.items.length,17);eq(initial.weapon.uid,'i18')
  const keys=await p.evaluate(()=>Object.keys(localStorage))
  eq(await p.evaluate(()=>localStorage.bag),raw)
  if(left)eq(await p.evaluate(()=>localStorage['bag.v1.backup']),raw)
  mark('3b migration retains original bytes',{keys,oldUnchanged:true,backupMatches:left?true:'manual per README'})
  const q=await ctx.newPage();await q.goto(origin);await wait(q)
  await select(p,'i13');await p.click('#sell');await save(p)
  const sold=await read(p)
  eq(sold.gold,52);eq(sold.weapon,initial.weapon);eq(sold.items,initial.items.filter(i=>i.uid!=='i13'))
  mark('1d UI private sale',{summary:await p.innerText('#summary'),task:await p.innerText('#task'),gold:await p.innerText('#gold'),weapon:await p.innerText('#weapon')})
  if(left){
   await p.click('summary');await p.fill('#binding','hero');await p.fill('#expiry','2099-12-12T12:00')
   await p.getByLabel('购买远行长剑').click()
  }else{
   await p.check('#bind');await p.selectOption('#term','60');await p.getByLabel('购买铁剑').click()
  }
  await select(p,'i14');await select(p,'i19');await p.click('#sell')
  const message=await status(p)
  await p.waitForSelector('#status.error');await p.screenshot({path:base+'-private.png'})
  await save(p)
  const newer=await read(p)
  eq(newer.gold,42);eq(newer.items.slice(0,-1),sold.items);eq(newer.weapon,initial.weapon)
  const item=newer.items.at(-1);eq(item.boundTo,'hero');eq(item.uid,'i19');assert(item.expiresAt&&item.affixes.length)
  mark('2f UI illegal sale after bound purchase',{message,item,gold:newer.gold,unchangedInventory:true})
  if(!left){
   const event=p.waitForEvent('download');await p.click('#backup');const download=await event
   eq(JSON.parse(fs.readFileSync(await download.path(),'utf8')),newer);mark('export','exact v2')
  }
  await select(q,'i15');await q.click('#sell');await q.click('#save');await q.waitForSelector('#status.error')
  eq(await read(q),newer);mark('3c stale page write rejected',await status(q))
  await p.evaluate(()=>localStorage.bag=JSON.stringify({version:1,gold:999,items:{101:1}}))
  await p.reload();await wait(p);eq(await read(p),newer);eq(await p.innerText('#gold'),left?'42':'42 金')
  mark('3d v2 wins over edited v1',{restoredItem:(await read(p)).items.at(-1),equalFullState:true})
  await p.evaluate(()=>localStorage['bag.v2']='{');await p.reload();await p.waitForSelector('#status.error')
  eq(await p.evaluate(()=>localStorage['bag.v2']),'{');assert(await p.locator('#save').isDisabled())
  mark('3e broken v2 not overwritten',await status(p));eq(result.errors,[])
  result.pass=true
 }catch(e){result.pass=false;result.failure=e.message}
 finally{await b.close();server.close();fs.writeFileSync(base+'-chrome.json',JSON.stringify(result,null,2))}
 console.log(id,result.pass,result.failure||result.checks.map(x=>x.name))
}
