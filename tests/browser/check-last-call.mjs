import { openShop } from './browser-fixture.mjs'
import { festivalMorning, runFestival } from '../../tools/sim/simulate-festival.mjs'
import { act } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const start = festivalMorning()
act(start, '撑袋架', 0)
let saved
runFestival(start, true, 0, false, 'front', {
  thirdSleeve: true,
  beforePack(s, n) {
    if (n === 92) saved = structuredClone(s)
  },
})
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
  }, saved)
  await p.reload()
  await enter()
  const tip = () => p.locator('#tips').innerText()
  await p.evaluate(() => {
    point(3.47, 1.002, 0.367)
    step(2.8)
  })
  console.log(await tip())
  assert.match(await tip(), /可单杯递出餐口/)
  await p.screenshot({ path: 'last-call.jpg', quality: 94 })
  await p.evaluate(() => {
    click(2)
    point(2.34, 1.1)
    step(0.1)
  })
  assert.match(await tip(), /右键先递临期袋，再左键交单杯/)
  assert.doesNotMatch(await tip(), /装入手中杯|装入第 92 杯/)
  await p.screenshot({ path: 'last-pair.jpg', quality: 94 })
  const final = await p.evaluate(() => {
    click(2)
    step(0.35)
    click()
    return read()
  })
  console.log(final.served, final.book.queue[0].handoffs.slice(-2))
  assert.equal(final.served, 92)
  assert.deepEqual(
    final.book.queue[0].handoffs.slice(-2).map((o) => o.numbers),
    [[89, 90, 91], [92]],
  )
  // Same instant and contents. Placing the fourth cup now starts a check
  // which ends too late. Lift the entire bag instead of remaking it.
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, saved)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(3.47, 1.002, 0.367)
    step(2.8)
    click()
    step(0.2)
  })
  console.log(await tip())
  assert.match(await tip(), /别等核单/)
  await p.screenshot({ path: 'last-full.jpg', quality: 94 })
  const whole = await p.evaluate(() => {
    click()
    point(2.34, 1.1)
    step(0.3)
    click()
    return read()
  })
  assert.equal(whole.served, 92)
  assert.deepEqual(
    whole.book.queue[0].handoffs.at(-1).numbers,
    [89, 90, 91, 92],
  )
  assert.equal(whole.money, final.money)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
