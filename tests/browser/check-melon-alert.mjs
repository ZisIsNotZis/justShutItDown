import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import { fresh, act } from '../../src/shop.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 100
  s.day = 4
  act(s, '装备料屏', 0)
  act(s, '货架感应', 0)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.coach = 'off'
    localStorage.tea1 = JSON.stringify(s)
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(-3.71, 1.52, 0.19)
    step(0.1)
  })
  const hint = await p.locator('#tips').innerText()
  console.log(hint)
  assert.match(hint, /前筐寄售瓜今到期/)
  await p.screenshot({ path: 'melon-alert.jpg', quality: 94 })
  assert.equal(
    await p.evaluate(() => {
      click()
      step(0.1)
      return read().ledger.flows.订小瓜
    }),
    -250,
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
