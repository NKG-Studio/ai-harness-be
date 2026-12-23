import {chromium} from './runtime/playwright-core/index.mjs'
import {mkdir, writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {serve} from './server.mjs'

const server = await serve(0, 'bench')
const origin = `http://127.0.0.1:${server.address().port}`
let browser
try {
  await mkdir('results', {recursive: true})
  browser = await chromium.launch({channel: 'chrome', headless: true})
  const page = await browser.newPage({viewport: {width: 1100, height: 800}})
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(origin + '/blank')
  const diffs = await page.evaluate(async () => {
    const original = await import('./generator.mjs')
    const baked = await import('./terrain.mjs')
    const {draw} = await import('./scene.mjs')
    await baked.prepare([0,1,2,3,2,1,0])
    function render(terrain, tick) {
      const canvas = document.createElement('canvas')
      canvas.width = 960
      canvas.height = 540
      const ctx = canvas.getContext('2d')
      draw(ctx, terrain, tick, 270)
      return ctx.getImageData(0,0,960,540).data
    }
    const result = []
    for (const id of [0,1,2,3]) {
      const a = original.area(id), b = baked.area(id)
      const x = render(a, 120 * id), y = render(b, 120 * id)
      let changed = 0, maxDelta = 0
      for (let i = 0; i < x.length; ++i) {
        if (x[i] !== y[i]) {
          changed++
          maxDelta = Math.max(maxDelta, Math.abs(x[i] - y[i]))
        }
      }
      result.push({id, changed, maxDelta, stonesEqual: JSON.stringify(a.stones) === JSON.stringify(b.stones)})
    }
    return result
  })
  console.table(diffs)
  // Measure only the incremental probes, not rAF waiting or actual rendering.
  const cost = await page.evaluate(async () => {
    const {FlightRecorder} = await import('./recorder.mjs')
    const {cached} = await import('./terrain.mjs')
    const samples = Array.from({length:840}, (_,tick) => ({zone:[0,1,2,3,2,1,0][Math.floor(tick/120)], ms:tick%110 === 0 ? 32 : 6.2}))
    const rounds = 100
    function measure(on) {
      let sum = 0
      const start = performance.now()
      for (let n=0; n<rounds; n++) {
        const trace = on && new FlightRecorder(samples,25)
        for (let t=0; t<samples.length; ++t) {
          const now = performance.now()
          if (trace && t) trace.complete(t-1)
          const zone = samples[t].zone
          if (trace) {
            const hit = cached(zone)
            const a = performance.now(), b = performance.now()
            const c = performance.now(), d = performance.now()
            trace.record(t, hit, b-a, d-c, performance.now()-now)
          }
          sum += zone + now
        }
        if (trace) {
          trace.complete(samples.length-1)
          sum += trace.triggers.length
        }
      }
      return {ms:performance.now()-start, sum}
    }
    measure(false); measure(true)
    const pairs = []
    for (let i=0; i<9; ++i) {
      const a = measure(i%2===0), b = measure(i%2!==0)
      const [on,off] = i%2===0 ? [a,b] : [b,a]
      pairs.push({on:on.ms, off:off.ms, us:(on.ms-off.ms)*1000/(samples.length*rounds)})
    }
    const trace = new FlightRecorder(samples,1)
    for (let i=0; i<840; ++i) { trace.record(i,true,0,0,0); trace.complete(i) }
    return {rounds, pairs, bytes:trace.saved.byteLength + trace.ring.byteLength,
      medianUs:pairs.map(p=>p.us).sort((a,b)=>a-b)[4], kept:trace.triggers.length, dropped:trace.dropped}
  })
  console.log(cost)
  assert.equal(cost.kept,16)
  assert.equal(cost.dropped,824)
  await writeFile('results/verify.json', JSON.stringify({chrome:browser.version(),diffs,cost},null,2))
  assert(diffs.every(d => d.stonesEqual && d.changed === 0))
  await page.goto(origin)
  await page.waitForFunction(() => window.samples?.length >= 10)
  const pose = () => page.evaluate(() => {
    const tick = window.samples.at(-1).tick
    const x = Math.round(32+896*(tick%120)/120)
    const pixels = document.querySelector('canvas').getContext('2d').getImageData(x,0,1,540).data
    const rows = []
    for (let y=0; y<540; y++) if (pixels[4*y]===255 && pixels[4*y+1]===230 && pixels[4*y+2]===162) rows.push(y)
    return (rows[0]+rows.at(-1)+1)/2
  })
  const startY = await pose()
  await page.keyboard.down('ArrowUp')
  await page.waitForFunction(() => window.samples.length >= 100)
  await page.keyboard.up('ArrowUp')
  const top = await pose()
  await page.keyboard.down('ArrowDown')
  await page.waitForFunction(() => window.samples.length >= 260)
  await page.keyboard.up('ArrowDown')
  const bottom = await pose()
  console.log('player y', startY, top, bottom)
  assert.deepEqual([startY,top,bottom],[270,16,524])
  await page.waitForFunction(() => !document.querySelector('button').disabled)
  await page.screenshot({path:'results/finish.png'})
  await page.locator('button').click()
  await page.waitForFunction(() => window.samples.length >= 10)
  assert.equal(await pose(),270)
  assert.deepEqual(errors,[])
  console.log('replay resets y; no browser errors')
} finally {
  await browser?.close()
  server.close()
}
