import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { pharmacyWeek } from '../../tools/sim/simulate-pharmacy.mjs'
import { tick } from '../../src/shop.js'

// Leave a complete, unsealed bag on the counter while the rider waits.
// The hot tea will miss the check even though it is still warm now.
const s = pharmacyWeek('warm', '甲位封袋')
tick(s, s.bays.甲位.cups[3].coolAt - 42 - s.time)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((state) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(state)
    localStorage.coach = 'on'
  }, s)
  await p.reload()
  await enter()
  const hint = await p.evaluate(() => {
    point(3.47, 1.002, 0.367)
    step(0.3)
    return document.querySelector('#tips').innerText
  })
  console.log(hint)
  assert.match(hint, /抽第 4 杯/)
  await p.screenshot({ path: 'pharmacy-pocket.jpg', quality: 94 })
  await p.keyboard.press('q')
  const lifted = await p.evaluate(() => {
    step(0.2)
    return read()
  })
  assert.equal(lifted.hands[0]?.label.n, 4)
  assert.equal(lifted.bays.甲位.straws, 4)
  assert.ok(!lifted.bays.甲位.torn)
  await p.reload()
  await enter()
  const closed = await p.evaluate(() => {
    point(1.72, 1.1)
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    point(0, 0.94)
    click()
    step(6)
    point(0, 1.06)
    click()
    point(1.72, 1.1)
    click()
    point(3.47, 1.002, 0.367)
    click()
    point(3.47, 1.109, 0.347)
    click()
    point(3.58, 1.275, 0.17)
    step(0.3)
    return read()
  })
  assert.equal(closed.bays.甲位?.sealed, true)
  assert.equal(closed.served, 0)
  await p.screenshot({ path: 'pharmacy-seal.jpg', quality: 94 })
  const end = await p.evaluate(() => {
    step(3)
    return read()
  })
  console.log(end.served, end.book.reviews[0], end.ledger.flows)
  assert.equal(end.served, 4)
  assert.equal(end.ledger.flows.售茶, 2200)
  assert.equal(end.ledger.flows.杯材, -125)
  assert.equal(end.book.reviews[0].kind, '好评')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
