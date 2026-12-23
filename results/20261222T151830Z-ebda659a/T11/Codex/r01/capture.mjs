import {chromium} from './runtime/playwright-core/index.mjs'
const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']})
try{
 for(const [width,height] of [[1280,720],[390,844]]){
  const phone=width===390
  const page=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone})
  const act=selector=>phone?page.tap(selector):page.click(selector)
  async function shot(name,fullPage=false){
   await page.waitForTimeout(680)
   await page.screenshot({path:'evidence/'+name+width+'.png',fullPage})
  }
  await page.goto('http://127.0.0.1:8111')
  await page.waitForFunction(()=>window.gameSnapshot)
  await shot('after')
  if(phone){
   await shot('full',true)
   await act('.card:nth-child(2)')
   await shot('compare')
   await act('#back')
  }
  await act('.card:nth-child(3)')
  await act('#equip')
  await act('#fight')
  if(!phone)await shot('locked')
  else{
   await act('#back')
   await act('.card:nth-child(9)')
   await shot('locked')
   await act('#equip')
   await act('#fight')
   await shot('win')
  }
  await page.close()
 }
}finally{await browser.close()}
