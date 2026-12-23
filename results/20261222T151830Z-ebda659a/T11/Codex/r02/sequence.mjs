import {chromium} from './runtime/playwright-core/index.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']})
const folder=process.argv[2]==='first'?'first':'journal'
const steps=[]
try{
 for(const [width,height] of [[1280,720],[390,844]]){
  const mobile=width===390
  const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
  await p.goto('http://127.0.0.1:8111/')
  const act=selector=>mobile?p.tap(selector):p.click(selector)
  let n=0
  async function take(){
   await p.waitForTimeout(710)
   const state=await p.evaluate(()=>({snapshot:window.gameSnapshot(),selected:document.querySelector('[aria-pressed=true] .itemName')?.textContent,rows:[...document.querySelectorAll('tbody tr')].map(r=>r.textContent),result:document.querySelector('#result').textContent}))
   steps.push(state)
   await p.screenshot({path:'evidence/'+folder+'/step'+(++n)+'-'+width+'.png'})
  }
  await take()
  await act('.card:nth-child(3)')
  await take()
  if(mobile)await act('#back')
  await act('.card:nth-child(2)')
  await take()
  await act('#equip')
  await take()
  await act('#fight')
  await take()
  if(mobile)await act('#back')
  await act('.card:nth-child(4)')
  await take()
  await p.close()
 }
 if(folder==='journal')assert.deepEqual(steps,(await import('./evidence/first/states.json',{with:{type:'json'}})).default)
 await writeFile('evidence/'+folder+'/states.json',JSON.stringify(steps,null,2))
 console.log(folder,steps.length,'states OK')
}finally{await browser.close()}
