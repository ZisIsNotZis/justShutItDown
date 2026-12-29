import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.book.trust = 10
  act(s, '接单开关', 0)
  tick(s, 6)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const early = await p.evaluate(() => {
    point(4.02, 1.45, -0.495)
    onmousemove({ movementX: -40, movementY: 0 })
    step(9.1 - read().time)
    return read()
  })
  assert.equal(early.book.serial, 1)
  await p.screenshot({ path: 'walk-in.jpg', quality: 94 })
  await p.reload()
  await enter()
  const result = await p.evaluate(() => {
    point(4.02, 1.45, -0.495)
    onmousemove({ movementX: -40, movementY: 0 })
    step(0.45)
    return read()
  })
  assert.equal(result.book.serial, 2)
  assert.equal(result.book.queue.find((o) => o.id === 2).guest, '小区保安')
  assert.equal(result.printer.roll.filter((l) => l.id === 2).length, 1)
  await p.screenshot({ path: 'walk-in-joined.jpg', quality: 94 })
  assert.deepEqual(errors, [])
  console.log(
    early.time,
    result.time,
    result.book.queue.map((o) => o.guest),
  )
} finally {
  await browser.close()
}
