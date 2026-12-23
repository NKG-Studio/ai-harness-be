import {mkdir, writeFile} from 'node:fs/promises'
import {chromium} from './runtime/playwright-core/index.mjs'
import {serve} from './server.mjs'

const server = await serve(0, 'bake')
let browser
try {
  browser = await chromium.launch({channel: 'chrome', headless: true})
  const page = await browser.newPage()
  await page.goto(`http://127.0.0.1:${server.address().port}/blank`)
  await mkdir('assets', {recursive: true})
  const stones = []
  for (const id of [0, 1, 2, 3]) {
    const result = await page.evaluate(async id => {
      const {area} = await import('./generator.mjs')
      const {surface, stones} = area(id)
      return {png: surface.toDataURL('image/png').split(',')[1], stones}
    }, id)
    const png = Buffer.from(result.png, 'base64')
    console.log(id, png.length, 'bytes', result.stones.length, 'stones')
    await writeFile(`assets/${id}.png`, png)
    stones.push(result.stones)
  }
  await writeFile('assets/stones.json', JSON.stringify(stones) + '\n')
} finally {
  await browser?.close()
  server.close()
}
