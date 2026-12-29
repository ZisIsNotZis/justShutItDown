import { openShop } from './browser-fixture.mjs'
import { openingShop, act, tick } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = openingShop(0)
  act(s, '接单开关', 0)
  tick(s, 129)
  assert.equal(s.book.locals, 4)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const q = await p.evaluate(() => {
    step(9)
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.1)
    return read().book
  })
  tick(s, 9)
  assert.equal(q.seed, 0)
  assert.equal(q.locals, 5)
  const summary = (b) => b.queue.map((o) => [o.guest, o.drink, o.sugar, o.ice])
  assert.deepEqual(summary(q), summary(s.book))
  await p.screenshot({ path: 'visitors.jpg', quality: 90 })
  await p.reload()
  await enter()
  assert.deepEqual(await p.evaluate(() => read().book.locals), 5)
  assert.deepEqual(errors, [])
  console.log(summary(q))
} finally {
  await browser.close()
}
