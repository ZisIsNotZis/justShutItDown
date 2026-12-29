import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { fresh } from '../../src/shop.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'on'
  }, fresh())
  await p.reload()
  await enter()
  const bought = await p.evaluate(() => {
    point(-1.78, 1.285)
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    step(0.26)
    return read()
  })
  assert.equal(bought.hands[0]?.tool, '整包杯')
  await p.screenshot({ path: 'cup-pack.jpg', quality: 94 })
  await p.reload()
  await enter()
  const stocked = await p.evaluate(() => {
    step(0.04)
    click()
    step(0.28)
    return read()
  })
  assert.equal(stocked.cupStock, 10)
  const end = await p.evaluate(() => {
    onkeydown({ code: 'Space' })
    onkeyup({ code: 'Space' })
    step(0.36)
    return read()
  })
  console.log(end.cupStock, end.money, end.hands)
  assert.equal(end.cupStock, 8)
  assert.equal(end.money, 27.6)
  assert.ok(end.hands.every(Boolean))
  await p.screenshot({ path: 'cup-rack.jpg', quality: 94 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
