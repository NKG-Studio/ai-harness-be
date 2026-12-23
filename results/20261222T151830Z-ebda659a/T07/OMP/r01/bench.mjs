import {chromium} from './runtime/playwright-core/index.mjs'
import {mkdir, writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {serve} from './server.mjs'

const variants = {base: '/baseline?trace=25', control: '/no-draw?trace=25', baseOff: '/baseline', fixed: '/?trace=25', fixedOff: '/'}
const runs = process.argv.slice(2)
assert(runs.length && runs.every(id => variants[id]), 'Supply a sequence of base, control, baseOff, fixed or fixedOff')
const viewport = {width: 1100, height: 800}
const route = [0, 1, 2, 3, 2, 1, 0]
const server = await serve(0, 'bench')
const origin = `http://127.0.0.1:${server.address().port}`
await mkdir('results', {recursive: true})
let browser
try {
  browser = await chromium.launch({channel: 'chrome', headless: true})
  for (const id of runs) {
    const page = await browser.newPage({viewport, deviceScaleFactor: 1})
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    const run = {id, path: variants[id], chrome: browser.version(), node: process.version, viewport, started: new Date().toISOString()}
    await page.goto(origin + variants[id])
    for (const phase of ['cold', 'replay']) {
      if (phase === 'replay') await page.locator('button').click()
      await page.waitForFunction(() => !document.querySelector('button').disabled, null, {polling: 150, timeout: 90000})
      assert.deepEqual(errors, [])
      const data = run[phase] = await page.evaluate(() => ({
        samples: window.samples, windows: window.trace?.windows(), dropped: window.trace?.dropped,
        visible: document.visibilityState, firstFrame: window.firstFrame, elapsed: window.elapsed,
        readyMs: window.readyMs, firstDrawAt: window.firstDrawAt
      }))
      assert.equal(data.visible, 'visible')
      assert.equal(data.samples.length, route.length * 120)
      for (const [t, s] of data.samples.entries()) {
        assert.equal(s.tick, t)
        assert.equal(s.zone, route[Math.floor(t / 120)])
        assert.equal(s.stones, 70 + s.zone * 40)
        assert(Number.isFinite(s.ms) && s.ms >= 0)
      }
      for (const w of data.windows ?? []) {
        assert.equal(w.frames[0].tick, Math.max(w.tick - 16, 0))
        assert.equal(w.frames.at(-1).tick, Math.min(w.tick + 16, 839))
      }
      const sorted = data.samples.slice().sort((a, b) => b.ms - a.ms)
      console.log(id, phase, 'worst:', sorted.slice(0, 5).map(s => `${s.tick}:${s.ms.toFixed(1)}`).join(' '), 'dropped', data.dropped)
      console.log('ready, first draw, total (ms):', data.readyMs, data.firstFrame, data.elapsed)
    }
    await writeFile(`results/${id}-${Date.parse(run.started)}.json`, JSON.stringify(run) + '\n')
    await page.close()
  }
} finally {
  await browser?.close()
  server.close()
}
