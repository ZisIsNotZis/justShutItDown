import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fresh, act } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  act(s, '上架lemon', 0)
  s.citrus = {
    ready: [0, 0, 120].map((until) => ({
      day: s.day,
      n: 7,
      until: s.time + until,
    })),
  }
  await p.evaluate((state) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(state)
  }, s)
  await p.reload()
  await enter()
  const state = await p.evaluate(() => {
    point(-1.56, 1.65)
    click()
    point(-3.94, 0.23, 0.622)
    step(0.1)
    return read()
  })
  console.log(state.bin, await p.locator('#tips').innerText())
  assert.equal(state.bin.lemons, 2)
  assert.equal(state.citrus.ready.length, 1)
  await p.screenshot({ path: 'lemon-waste.jpg', quality: 92 })
  const bag = await p.evaluate(() => {
    click()
    return read().hands[0]
  })
  assert.equal(bag.lemons, 2)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
