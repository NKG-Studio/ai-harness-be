'use strict';
// Offline comparison only. The reference is decoded in a separate blank tab.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium } = require('./runtime/playwright-core');
const { spawn } = require('node:child_process');
const server = spawn(process.execPath, ['server.cjs', '0'], { stdio: ['ignore', 'pipe', 'inherit'] });
const save = (filename, url) => fs.writeFileSync(filename, Buffer.from(url.split(',')[1], 'base64'));
const times = [0, 120, 280, 440, 560, 720, 960, 1200];
async function run() {
  const url = await new Promise(resolve => server.stdout.once('data', b => resolve(b.toString().trim())));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    console.log('Chrome', browser.version());
    const page = await browser.newPage({ viewport: { width: 920, height: 740 } });
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.goto(url);
    const frames = await page.evaluate(ts => {
      const c = document.getElementById('effect');
      const shot = (...args) => { window.renderAt(...args); return c.toDataURL(); };
      const samples = ts.map(t => shot(t));
      const off = shot(440, 112, 192, .72);
      const mid = shot(396.75, 132.5, 141.5, 1.2);
      for (const i of [6, 2, 7, 4, 1, 5, 0, 3]) {
        if (shot(ts[i], 160, 170, 1) !== samples[i]) throw Error('non-repeatable ' + ts[i]);
      }
      if (shot(396.75, 132.5, 141.5, 1.2) !== mid || shot(440, 112, 192, .72) !== off) throw Error('transform not repeatable');
      return { samples, off };
    }, times);
    await page.waitForTimeout(65);
    assert.equal(await page.locator('#effect').evaluate(c => c.toDataURL()), frames.off);
    save('demo.png', frames.off);
    const compare = await browser.newPage();
    const results = await compare.evaluate(async ({ samples, ref, times, off }) => {
      async function decode(src) {
        const img = new Image(); img.src = src; await img.decode(); return img;
      }
      const sheet = document.createElement('canvas');
      sheet.width = 1280; sheet.height = 4 * 320 + 4 * 28;
      const ctx = sheet.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#132138'; ctx.fillRect(0, 0, sheet.width, sheet.height);
      ctx.font = '14px monospace'; ctx.textAlign = 'center';
      const input = await decode(ref), rows = [];
      for (let i = 0; i < times.length; i++) {
        const x = (i % 4) * 320, y = (i >> 2) * 696;
        ctx.fillStyle = '#efd198'; ctx.fillText(`REF  /  ${times[i]} ms`, x + 160, y + 19);
        ctx.fillStyle = '#76f3ed'; ctx.fillText(`LIVE  /  ${times[i]} ms`, x + 160, y + 367);
        ctx.drawImage(input, x, (i >> 2) * 320, 320, 320, x, y + 28, 320, 320);
        ctx.drawImage(await decode(samples[i]), x, y + 376);
        const a = ctx.getImageData(x, y + 28, 320, 320).data, b = ctx.getImageData(x, y + 376, 320, 320).data;
        let error = 0, activeError = 0, count = 0, aa = 0, bb = 0, both = 0, sumA = 0, sumB = 0;
        for (let p = 0; p < a.length; p += 4) {
          const ma = Math.max(a[p] - 9, a[p+1] - 16, a[p+2] - 32);
          const mb = Math.max(b[p] - 9, b[p+1] - 16, b[p+2] - 32);
          if (b[p+3] !== 255 || ((!i || i === 7) && mb !== 0)) throw Error('background');
          const diff = (Math.abs(a[p] - b[p]) + Math.abs(a[p+1] - b[p+1]) + Math.abs(a[p+2] - b[p+2])) / 3;
          error += diff; sumA += ma; sumB += mb;
          if (ma > 20 || mb > 20) { count++; activeError += diff; }
          if (ma > 100) aa++;
          if (mb > 100) bb++;
          if (ma > 100 && mb > 100) both++;
        }
        rows.push({ ms: times[i], MAE: +(error / 102400).toFixed(3), activeMAE: count ? +(activeError / count).toFixed(2) : '-',
          IoU: aa ? +(both / (aa + bb - both)).toFixed(3) : '-', reference: aa, render: bb, energyRatio: sumA ? +(sumB / sumA).toFixed(3) : '-' });
      }
      const sheetURL = sheet.toDataURL();
      ctx.drawImage(await decode(off), 0, 0);
      const demo = ctx.getImageData(0, 0, 320, 320).data;
      const at = (x,y) => demo[(y * 320 + x) * 4 + 1];
      if (at(112,192) !== 255 || at(112,93) < 150 || at(112,65) > 40 || at(160,170) > 142) throw Error('wrong transform');
      return { sheetURL, rows };
    }, { ...frames, ref: 'data:image/png;base64,' + fs.readFileSync('tide.png').toString('base64'), times });
    console.table(results.rows);
    save('comparison.png', results.sheetURL);
    await compare.close();
    await page.click('#reset');
    assert.equal(await page.locator('#effect').evaluate(c => c.toDataURL()), frames.samples[3]);
    await page.screenshot({ path: 'preview.png' });
    await page.setViewportSize({ width: 375, height: 820 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.setViewportSize({ width: 920, height: 740 });
    const time = () => page.locator('#time').evaluate(el => el.valueAsNumber);
    await page.getByRole('button', { name: '720', exact: true }).click();
    assert.equal(await time(), 720);
    const box = await page.locator('#time').boundingBox();
    await page.mouse.move(box.x + box.width * .6, box.y + box.height / 2);
    await page.mouse.down(); await page.mouse.move(box.x + box.width * .5, box.y + box.height / 2); await page.mouse.up();
    assert.ok(Math.abs(await time() - 600) <= 3);
    await page.locator('#effect').click({ position: { x: 100, y: 190 } });
    assert.equal(await page.inputValue('#x'), '100'); assert.equal(await page.inputValue('#y'), '190');
    for (const id of ['x', 'y', 'scale']) await page.locator('#' + id).press('ArrowRight');
    assert.equal(await page.inputValue('#scale'), '1.01');
    assert.equal(await page.inputValue('#x'), '101'); assert.equal(await page.inputValue('#y'), '191');
    await page.click('#reset');
    for (const speed of [.5, 1, 2]) {
      await page.click(`[data-rate="${speed}"]`);
      const measurement = await page.evaluate(async () => {
        const el = id => document.getElementById(id);
        el('replay').click();
        const read = () => new Promise(resolve => requestAnimationFrame(ts => resolve([ts, el('time').valueAsNumber])));
        const a = await read(); let b;
        do { b = await read(); } while (b[0] - a[0] < 150);
        el('pause').click();
        return [(b[1] - a[1]) / (b[0] - a[0]), b[1]];
      });
      console.log('speed', speed, 'observed', measurement[0].toFixed(2));
      assert.ok(Math.abs(measurement[0] - speed) < .12);
      assert.equal(await time(), measurement[1]);
    }
    await page.click('#loop');
    await page.getByRole('button', { name: '960', exact: true }).click();
    await page.click('#play');
    await page.waitForFunction(() => document.getElementById('time').value === '1200');
    assert.equal(await page.locator('#effect').evaluate(c => c.toDataURL()), frames.samples.at(-1));
    await page.click('#loop');
    await page.getByRole('button', { name: '960', exact: true }).click();
    await page.click('#play');
    await page.waitForFunction(() => document.getElementById('time').valueAsNumber < 600);
    await page.click('#pause');
    assert.deepEqual(errors, []);
    console.log('PASS: endpoints, repeatability, transform, stop, seek, playback, rates, loop, placement, reset');
    console.log('renderAt wall time in ms', await page.evaluate(() => {
      const call = window.renderAt;
      for (let i = 0; i < 30; i++) call(i * 40);
      const measurements = [];
      for (let i = 0; i < 180; i++) {
        const start = performance.now(); call((i % 60) * 20);
        measurements.push(performance.now() - start);
      }
      measurements.sort((a,b) => a-b);
      return { n: measurements.length, mean: measurements.reduce((a,b) => a+b) / measurements.length, median: measurements[90], p95: measurements[170], max: measurements.at(-1) };
    }));
  } finally { await browser.close(); }
}
run().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => server.kill());
