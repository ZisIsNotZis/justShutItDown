import { fresh } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.clean.hands = [true, true]
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    window.onpagehide = null
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(2.94, 1.02, 0.55)
    step(0.05)
  })
  await p.screenshot({ path: 'basin-before.jpg', quality: 93 })
  const state = await p.evaluate(() => {
    onkeydown({ code: 'Space' })
    onkeyup({ code: 'Space' })
    step(0.15)
    return read()
  })
  await p.screenshot({ path: 'basin-after.jpg', quality: 93 })
  assert.deepEqual(state.clean.hands, [false, false])
  assert.equal(state.ledger.handRinses, 1)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
