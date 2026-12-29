import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  Object.assign(s, { tea: 350, teaDate: 0 })
  Object.assign(s.boiler, { on: true, litres: 3 })
  act(s, '小茶包', 0)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const first = await p.evaluate(() => {
    point(0, 1.585, 0.078)
    click()
    step(1.2)
    return read()
  })
  assert.equal(first.ledger.mainWashes, 1)
  assert.ok(first.washUntil > first.time)
  await p.screenshot({ path: 'tank-wash.jpg' })
  await p.reload()
  await enter()
  const after = await p.evaluate(() => {
    step(read().brew + 0.15)
    return read()
  })
  assert.equal(after.ledger.mainWashes, 1)
  assert.equal(after.ledger.wasteTea, 350)
  assert.ok(Math.abs(after.steepedAt - first.washUntil - 8) < 1e-6)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
