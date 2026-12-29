import { earnedRow, prepareInvestment } from '../../tools/sim/simulate-citrus-cash.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const set = await p.evaluate(() => {
    for (const [x, n] of [
      [2.345, 4],
      [2.625, 8],
    ]) {
      point(x, 1.273, 0.302)
      click()
      if (read().book.limit !== n) throw Error('未选中' + n)
    }
    point(2.065, 1.273, 0.302)
    click()
    return [read().book.limit, document.querySelector('#tips').textContent]
  })
  assert.equal(set[0], 2, JSON.stringify(set))
  await p.evaluate(() => {
    point(2.34, 1.68, -0.29)
    click()
    step(54)
    read()
  })
  await p.reload()
  await enter()
  const s = await p.evaluate(() => {
    point(2.34, 1.67, -0.29)
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.1)
    return read()
  })
  assert.equal(s.book.limit, 2)
  assert.equal(s.book.serial, 2)
  assert.equal(s.ledger.diverted.cups, 1)
  assert.match(await p.locator('#receipt').innerText(), /已让走 1 单 1 杯/)
  await p.screenshot({ path: 'intake.jpg', quality: 94 })
  const r = await p.evaluate(() => {
    onkeyup({ code: 'Tab' })
    point(2.905, 1.273, 0.302)
    click()
    step(26)
    return read()
  })
  assert.equal(r.book.limit, 0)
  assert.equal(r.book.serial, 3)
  assert.equal(r.ledger.diverted.orders, 1)
  await p.addInitScript((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, prepareInvestment(earnedRow()))
  await p.reload()
  await enter()
  const preview = await p.evaluate(() => {
    function tip(x, y, z) {
      point(x, y, z)
      step(0.04)
      return document.querySelector('#tips').textContent
    }
    const before = tip(2.34, 1.68, -0.29)
    const limit = tip(2.345, 1.273, 0.302)
    click()
    const after = tip(2.34, 1.68, -0.29)
    return { before, limit, after }
  })
  assert.match(preview.before, /楼上会计还差 4 杯.*距取消.*\n.*限 4 杯/)
  assert.match(preview.limit, /先交 1 杯/)
  assert.match(preview.after, /已限 4 杯/)
  await p.screenshot({ path: 'booking-limit.jpg', quality: 94 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
