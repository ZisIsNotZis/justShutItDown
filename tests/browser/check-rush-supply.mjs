import { openShop } from './browser-fixture.mjs'
import { career } from '../../tools/sim/simulate-career.mjs'
import { act } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { s } = career({ shifts: 4 })
  act(s, '烧水机', 0)
  const { p, enter, errors } = await openShop(browser)
  await p.addInitScript((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'on'
    localStorage.teaQuality = 'low'
  }, s)
  await p.reload()
  await enter()
  await p.keyboard.press('h')
  await p.evaluate(() => {
    point(-3.64, 2.23, -0.21)
    step(0.1)
  })
  await p.screenshot({ path: 'rush-order.jpg', quality: 94 })
  assert.match(await p.locator('#coach').innerText(), /订三箱/)
  const result = await p.evaluate(() => {
    click()
    point(0.625, 1.43, 0.052)
    click()
    point(0, 1.585, 0.078)
    step(3)
    click()
    return read()
  })
  console.log(result.supply.eta, result.brew, result.money)
  assert.ok(result.supply.eta > 0 && result.brew > 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
