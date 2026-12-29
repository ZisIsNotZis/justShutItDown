import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { openFourBookings } from '../../tools/sim/simulate-four-bookings.mjs'
import { act, tick } from '../../src/shop.js'
const { s } = openFourBookings('shared')
tick(s, 1)
for (const id of ['取杯', '标签机', 1]) act(s, id, 0)
assert.equal(s.slots[1].label.drink, 'latte')
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.addInitScript((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'continuous'
  }, s)
  await p.reload()
  await enter()
  const start = await p.evaluate(() => {
    point(0, 1.43)
    click()
    onmousedown(new MouseEvent('mousedown', { button: 1 }))
    step(2.49)
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    return read()
  })
  assert.equal(start.trickle, true)
  console.log(start.slots[1].tea)
  await p.evaluate(() => step(0.48))
  assert.match(await p.locator('#coach').innerText(), /200 往上一格/)
  assert.ok(
    await p
      .locator('#tips')
      .evaluate((el) => el.getBoundingClientRect().right < innerWidth * 0.44),
  )
  await p.screenshot({ path: 'fine-line.jpg', quality: 94 })
  const end = await p.evaluate(() => {
    step(0.22)
    const cue = document.querySelector('#coach').innerText
    step(0.125)
    click()
    return [cue, read().slots[1].tea, read().open]
  })
  console.log(end)
  assert.match(end[0], /关水/)
  assert.ok(Math.abs(end[1] - 220) < 0.1)
  assert.equal(end[2], false)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
