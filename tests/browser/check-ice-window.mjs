import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { latePickup } from '../../tools/sim/simulate-ice-window.mjs'
import { openShop } from './browser-fixture.mjs'
import { tick } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = latePickup()
  tick(s, 52)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const first = await p.evaluate(() => {
    point(1.4, 0.69, 0.607)
    step(0.2)
    return read()
  })
  console.log(first.staff.task)
  assert.match(first.staff.task, /预订先留杯/)
  await p.screenshot({ path: 'ice-hold.jpg', quality: 93 })
  await p.reload()
  await enter()
  const next = await p.evaluate(() => {
    step(13)
    return read()
  })
  console.log(
    next.staff.task,
    next.staff.packed,
    next.staff.hands.map((c) => c?.iceAt),
  )
  assert.ok(next.staff.packed || next.staff.hands.some((c) => c?.ice))
  await p.screenshot({ path: 'ice-release.jpg', quality: 93 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
