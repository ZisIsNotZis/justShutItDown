import { fresh, act } from '../../src/shop.js'
import { openShop, reloadShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const s = fresh()
  s.syrup.left = 1
  act(s, '取杯', 1)
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s)
  await enter()
  const start = await p.evaluate(() => {
    point(0.21, 1.07, 0.216)
    onmousemove({ movementY: 0, movementX: Math.PI / 0.002 })
    step(0.01)
    click(2)
    click(2)
    point(0.89, 0.756, 0.29)
    click()
    return read()
  })
  assert.equal(start.hands[1].sugar, 1)
  assert.equal(start.hands[0]?.count, 20, JSON.stringify(start.hands))
  await p.reload()
  await enter()
  // The first shot was still retracting when we saved. The restored
  // player faces the bottle rack, not the default front counter.
  assert.ok(start.hands[1].dose && start.dosePose)
  const end = await p.evaluate(({ x, z, pitch }) => {
    function face(code, distance, y, depth, oldPitch) {
      onkeydown({ code })
      step(distance / 2.25)
      onkeyup({ code })
      const angle = Math.atan2(1.57 - y, depth - z)
      onmousemove({ movementY: (angle + oldPitch) / 0.002, movementX: 0 })
      step(0.02)
      return -angle
    }
    const back = face('KeyA', 0.21 - x, 1.07, 2.864, pitch)
    click()
    click(2)
    face('KeyD', 0.68, 0.756, 2.79, back)
    click()
    finishDose(1)
    return read()
  }, start.dosePose)
  assert.deepEqual(end.syrup, { left: 19, full: 4, empty: 1, opened: 1 })
  assert.equal(end.hands[1].sugar, 2)
  assert.equal(end.hands[0], null)
  assert.deepEqual(errors, [])
  await p.screenshot({ path: 'syrup.jpg' })
} finally {
  await browser.close()
}
