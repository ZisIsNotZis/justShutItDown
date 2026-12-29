import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  for (let i = 0; i < 9; i++) {
    act(s, '取杯', 0)
    act(s, i, 0)
  }
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'on'
  }, s)
  await p.reload()
  await enter()
  const empty = await p.evaluate(() => {
    point(-1.78, 1.285)
    onkeydown({ code: 'Space' })
    onkeyup({ code: 'Space' })
    step(0.2)
    if (read().hands.some(Boolean)) throw Error('partial draw')
    click(2)
    step(0.55)
    return read()
  })
  assert.equal(empty.looseCups.left, 0)
  assert.equal(empty.ledger.flows.杯材, -300)
  await p.screenshot({ path: 'loose-empty.jpg', quality: 94 })
  const bought = await p.evaluate(() => {
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    step(0.26)
    return read()
  })
  assert.equal(bought.hands[0]?.tool, '整包杯')

  await p.reload()
  await enter()
  const stocked = await p.evaluate(() => {
    step(0.04)
    click()
    step(0.28)
    return read()
  })
  assert.equal(stocked.cupStock, 10)
  assert.equal(stocked.looseCups.left, 0)
  assert.equal(stocked.ledger.flows.杯材, -540)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
