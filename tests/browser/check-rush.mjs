import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { sportsMorning } from '../../tools/sim/simulate-sports.mjs'
import { act } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = sportsMorning()
  s.book.office = { qty: 100, take: 100 }
  act(s, '上架melon', 0)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, s)
  await p.reload()
  await enter()
  const after = await p.evaluate(() => {
    point(-2.7, 2.115, 0.558)
    click()
    step(1.1)
    point(-2.7, 1.56, 0.594)
    click()
    return read()
  })
  await p.screenshot({ path: 'rush.jpg', quality: 94 })
  assert.equal(after.rushPrinter, true)
  assert.equal(after.hands[0].count, 5)
  assert.ok(after.hands[0].strip.every((l) => l.id === s.book.queue[0].id))
  assert.equal(Math.round(after.money * 100), Math.round(s.money * 100) - 1200)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
