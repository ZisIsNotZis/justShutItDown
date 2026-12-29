import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { festivalMorning, runFestival } from '../../tools/sim/simulate-festival.mjs'
import { act } from '../../src/shop.js'
import assert from 'node:assert/strict'
const s = festivalMorning()
for (const id of ['撑袋架', '请店员']) act(s, id, 0)
for (const id of ['撑袋架', '订袋']) act(s, id, 1)
const load = process.argv.includes('--load')
runFestival(s, true, 1, false, 'staff', {
  physical: true,
  parallel: true,
  reserveFolds: load ? 'load' : null,
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
    window.onpagehide = null
  }, s)
  await p.reload()
  await enter()
  const bill = p.locator('#balance')
  const text = await bill.innerText()
  assert.match(text, /阿满订了 20 只/)
  if (load) {
    assert.match(text, /预付 15 只 · 散取 10 只/)
    assert.match(text, /补了 2 摞/)
    assert.match(text, /打包袋\s*− 5.50/)
    assert.match(text, /¥5.50 \/ ¥4.75/)
    assert.match(text, /库存值 ¥0.75/)
  } else {
    assert.match(text, /预付 20 只 · 散取 5 只/)
    assert.match(text, /补了 3 摞/)
    assert.match(text, /打包袋\s*− 4.25/)
    assert.doesNotMatch(text, /打包袋 · 实付/)
  }
  await bill
    .getByText('打包袋 · 本班用量')
    .evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await p.screenshot({
    path: load ? 'bag-carry.jpg' : 'bag-bill.jpg',
    quality: 94,
  })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
