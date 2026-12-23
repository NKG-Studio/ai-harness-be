import { chromium } from './runtime/playwright-core/index.mjs'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

const browser = await chromium.launch({channel:'chrome'})
const url = 'http://127.0.0.1:4173/'
await mkdir('proof', {recursive:true})
try {
  for (const [width,height] of [[1280,720],[390,844]]) {
    const mobile = width === 390
    const page = await browser.newPage({viewport:{width,height}, isMobile:mobile, hasTouch:mobile, reducedMotion:'reduce'})
    const issues = []
    page.on('pageerror', err => issues.push(err.message))
    page.on('response', r => { if (r.status() >= 400) issues.push(r.url()) })
    page.setDefaultTimeout(3500)
    const pick = id => `[data-id="${id}"]`
    const click = async selector => mobile ? page.tap(selector) : page.click(selector)
    const state = () => page.evaluate(() => window.gameSnapshot())
    const rows = () => page.locator('tbody tr').evaluateAll(all => all.map(tr => [...tr.querySelectorAll('td')].map(td => td.textContent)))
    async function shot(name, fullPage=false) {
      const size = await page.evaluate(() => [document.documentElement.scrollWidth,document.documentElement.scrollHeight,window.scrollY])
      console.log(width,name,size)
      assert.equal(size[0],width)
      if (!mobile) assert.equal(size[1],height)
      const problems = await page.evaluate(() => {
        const bad = []
        for (const node of document.querySelectorAll('.tile b,.item-card strong,.slot b,.status,td,th,.heading,#result,#equip')) {
          if (node.scrollWidth > node.clientWidth + 1) bad.push(node.textContent)
        }
        for (const node of document.querySelectorAll('.tile')) {
          const text = node.querySelector('b').getBoundingClientRect()
          const art = node.querySelector('.art').getBoundingClientRect()
          const foot = node.querySelector('.tile-foot').getBoundingClientRect()
          if (text.top < art.bottom - 1 || text.bottom > foot.top + 1) bad.push(node.textContent)
        }
        return bad
      })
      assert.deepEqual(problems,[])
      if (mobile && ['compare','locked','level','battle'].includes(name)) {
        const bounds = await page.evaluate(() => [document.querySelector('#candidate').getBoundingClientRect().top,document.querySelector('#equip').getBoundingClientRect().bottom,document.querySelector('#result').getBoundingClientRect().bottom])
        assert.ok(bounds[0] >= 57 && bounds[1] <= height && (name !== 'battle' || bounds[2] <= height), `${name}: ${bounds}`)
      }
      await page.screenshot({path:`proof/${name}-${width}.png`, fullPage})
    }
    await page.goto(url)
    await page.waitForSelector('#pack .tile')
    const initial = {level:8,gear:{武器:0,护甲:4,饰品:null},attack:16,defense:13,lastBattle:null}
    assert.deepEqual(await state(),initial)
    const bow = [['16','22','+6'],['13','11','-2'],['32','44','+12'],['11','13','+2']]
    assert.deepEqual(await rows(),bow)
    await shot('after')
    if (mobile) await shot('full',true)
    await click('#fight')
    assert.equal((await state()).lastBattle,'造成 32 伤害，受到 11 伤害')
    await shot('first')
    await click(pick(5))
    assert.deepEqual((await rows()).slice(0,2),[['16','19','+3'],['13','11','-2']])
    await shot('cloak')
    await click(pick(1))
    assert.deepEqual(await rows(),bow)
    await shot('compare')
    await click('#equip')
    assert.deepEqual(await state(), {...initial,gear:{...initial.gear,武器:1},attack:22,defense:11,lastBattle:'造成 32 伤害，受到 11 伤害'})
    assert.match(await page.innerText('#battle-state'),/装备已变更/)
    assert.ok(await page.isDisabled('#equip'))
    await shot('equipped')
    await click('#fight')
    assert.equal((await state()).lastBattle,'造成 44 伤害，受到 13 伤害')
    assert.match(await page.innerText('#result'),/\+12.*\+2/s)
    await page.locator('#result').scrollIntoViewIfNeeded()
    await shot('battle')
    await click(pick(2))
    assert.match(await page.innerText('#candidate'),/只防误丢/)
    assert.ok(await page.isEnabled('#equip'))
    assert.deepEqual((await rows()).slice(0,2),[['22','19','-3'],['11','15','+4']])
    await shot('locked')
    await click('#equip')
    assert.equal((await state()).gear.武器,2)
    if (mobile) await click('summary')
    await shot('long',mobile)
    const sword = '渡鸦守望者的银纹仪仗长剑（北境巡游纪念版）'
    assert.equal(await page.innerText('.slot:first-child b'),sword)
    assert.equal(await page.innerText('.item-card:first-child strong'),sword)
    await click('#fight')
    assert.equal((await state()).lastBattle,'造成 38 伤害，受到 9 伤害')
    await click('[data-slot="武器"]')
    assert.equal((await state()).gear.武器,null)
    assert.deepEqual((await rows()).slice(0,2),[['12','19','+7'],['11','15','+4']])
    await click(pick(8))
    assert.equal(await page.innerText('.item-card:first-child strong'),'空槽')
    assert.deepEqual((await rows()).slice(0,2),[['12','12','0'],['11','15','+4']])
    await click('#equip')
    assert.equal((await state()).gear.饰品,8)
    await click('[data-slot="饰品"]')
    assert.equal((await state()).gear.饰品,null)
    for (const id of [3,6]) {
      await click(pick(id))
      assert.ok(await page.isDisabled('#equip'))
      assert.match(await page.innerText('#candidate'),/等级不足/)
    }
    await shot('level')
    const ids = () => page.locator('.tile').evaluateAll(tiles => tiles.map(t => Number(t.dataset.id)))
    await page.selectOption('#sort','攻击降序')
    assert.deepEqual(await ids(),[3,1,2,0,5,6,7,4,8])
    await page.selectOption('#sort','防御降序')
    assert.deepEqual(await ids(),[6,4,2,8,3,5,0,7,1])
    await page.selectOption('#slot','饰品')
    assert.deepEqual(await ids(),[8,7])
    await page.selectOption('#quality','普通')
    assert.deepEqual(await ids(),[7])
    assert.equal(await page.getAttribute(pick(7),'aria-pressed'),'true')
    await page.selectOption('#quality','史诗')
    assert.deepEqual(await ids(),[])
    assert.ok(await page.isDisabled('#equip'))
    assert.match(await page.innerText('#candidate'),/没有可选物品/)
    await page.locator('#clear').scrollIntoViewIfNeeded()
    await shot('empty')
    await click('#clear')
    assert.equal((await ids()).length,9)
    await click('#reset')
    assert.deepEqual(await state(),initial)
    assert.deepEqual(await ids(),[0,1,2,3,4,5,6,7,8])
    assert.deepEqual(await rows(),bow)
    await page.locator('#sort').focus()
    for (const key of ['Tab','ArrowRight','ArrowDown','Enter']) await page.keyboard.press(key)
    assert.equal(await page.getAttribute(pick(4),'aria-pressed'),'true')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Space')
    assert.equal(await page.getAttribute(pick(5),'aria-pressed'),'true')
    for(let t=0;t<4;t++) await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(()=>document.activeElement.id),'equip')
    await page.keyboard.press('Enter')
    assert.equal((await state()).gear.护甲,5)
    assert.deepEqual(issues,[])
    console.log(width, 'PASS')
    await page.close()
  }
} finally {await browser.close()}
