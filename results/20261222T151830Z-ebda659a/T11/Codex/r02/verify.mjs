import {chromium} from './runtime/playwright-core/index.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']})
const errors=[]
try{
 for(const [width,height] of [[1280,720],[390,844]]){
  const touch=width===390
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  page.setDefaultTimeout(3500)
  page.on('pageerror',error=>errors.push(error))
  await page.goto('http://127.0.0.1:8111/')
  const data=await page.evaluate(async()=>(await import('./game.mjs')).items)
  const snapshot=()=>page.evaluate(()=>window.gameSnapshot())
  const initial=await snapshot()
  assert.deepEqual(initial,{level:8,attack:16,defense:13,gear:{武器:0,护甲:4,饰品:null},lastBattle:null})
  const find=s=>page.locator(s)
  const act=async s=>{
   const element=typeof s==='string'?find(s):s
   if(touch)await element.tap()
   else await element.click()
  }
  const card=id=>find('.card').filter({hasText:data[id].name})
  const table=async(s,a,d)=>{
   const rows=await find('tbody tr').evaluateAll(rs=>rs.map(r=>[...r.querySelectorAll('td')].map(c=>c.textContent)))
   assert.deepEqual(rows,[[s.attack,a],[s.defense,d],[2*s.attack,2*a],[Math.max(0,24-s.defense),Math.max(0,24-d)]].map(([n,m])=>[String(n),'',String(m),(m>n?'+':'')+(m-n)]))
  }
  const check=async()=>{
   const s=await snapshot()
   assert.deepEqual(await find('#stats b').allTextContents(),[String(s.attack),String(s.defense)])
   assert.deepEqual(await find('#expected b').allTextContents(),[String(2*s.attack),String(Math.max(0,24-s.defense))])
   assert.deepEqual(await find('.slotRow strong').allTextContents(),Object.values(s.gear).map(id=>data[id]?.name??'空槽'))
   assert.equal(await find('#result').textContent(),s.lastBattle?'上次出战 · '+s.lastBattle:'尚未出战')
   const layout=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight,[...document.querySelectorAll('.card,.detail,.itemRow,.slotRow,.itemName,.comparePanel,.primary')].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+(e.matches('.card[aria-pressed=true]')?8:1)).map(e=>e.className)])
   assert.equal(layout[0],width)
   if(!touch)assert.equal(layout[1],height)
   assert.deepEqual(layout[2],[])
  }
  await check()
  await table(initial,22,11)
  await act('#fight')
  assert.equal((await snapshot()).lastBattle,'造成 32 伤害，受到 11 伤害')
  for(const id of [0,1,3,2,6,5,4,8,7]){
   const i=data[id],s=await snapshot(),old=data[s.gear[i.slot]]
   await act(card(id))
   assert.deepEqual(await snapshot(),s)
   assert.equal(await find('.new strong').textContent(),i.name)
   const a=s.attack+i.attack-(old?.attack??0),d=s.defense+i.defense-(old?.defense??0)
   await table(s,a,d)
   await check()
   if(i.required>8||old?.id===id){
    assert.equal(await find('#equip').isDisabled(),true)
    if(i.required>8)assert.match(await find('#equip').textContent(),/等级不足/)
    continue
   }
   assert.equal(await find('#equip').isEnabled(),true)
   if(i.locked)assert.match(await find('.new').textContent(),/已锁定.*可穿戴/s)
   await act('#equip')
   assert.deepEqual(await snapshot(),{...s,attack:a,defense:d,gear:{...s.gear,[i.slot]:id}})
   await table(s,a,d)
   await check()
   await act('#fight')
   assert.equal((await snapshot()).lastBattle,'造成 '+2*a+' 伤害，受到 '+Math.max(0,24-d)+' 伤害')
   await check()
   if(touch)await act('#back')
  }
  if(touch)await act('#expand')
  for(let j=0;j<3;j++)await act(find('.slotRow button').first())
  assert.deepEqual((await snapshot()).gear,{武器:null,护甲:null,饰品:null})
  await check()
  await act(card(2))
  await table(await snapshot(),19,10)
  await act('#equip')
  await check()
  if(touch)await act('#back')
  for(const [index,key] of [[1,'attack'],[2,'defense'],[0,'id']]){
   await page.selectOption('#sort',{index})
   assert.deepEqual(await find('.itemName').allTextContents(),[...data].sort((a,b)=>index?b[key]-a[key]:a.id-b.id).map(i=>i.name))
  }
  for(const slot of ['全部','武器','护甲','饰品']){
   await page.selectOption('#slot',slot)
   for(const quality of ['全部','普通','稀有','史诗']){
    await page.selectOption('#quality',quality)
    assert.deepEqual(await find('.itemName').allTextContents(),data.filter(i=>(slot==='全部'||i.slot===slot)&&(quality==='全部'||i.rarity===quality)).map(i=>i.name))
    await check()
   }
  }
  assert.equal(await find('#equip').isDisabled(),true)
  assert.equal(await find('tbody').count(),0)
  await act('.emptyPack button')
  assert.equal(await find('.card').count(),9)
  await page.selectOption('#sort',{index:1})
  await act('#reset')
  assert.deepEqual(await snapshot(),initial)
  assert.deepEqual(await find('select').evaluateAll(es=>es.map(e=>e.selectedIndex)),[0,0,0])
  assert.equal(await find('[aria-pressed=true] .itemName').textContent(),'逆风长弓')
  await page.keyboard.press('Escape')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  if(touch){await page.keyboard.press('Tab');await page.keyboard.press('Tab')}
  assert.equal(await page.evaluate(()=>document.activeElement.id),'equip')
  await page.keyboard.press('Space')
  if(touch){await page.keyboard.press('Tab')}
  await page.keyboard.press('Enter')
  assert.equal((await snapshot()).lastBattle,'造成 38 伤害，受到 9 伤害')
  await check()
  console.log(width+'x'+height+' passed',touch?'touch + keyboard':'mouse + keyboard')
  await page.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}


