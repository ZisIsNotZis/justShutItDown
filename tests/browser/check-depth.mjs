import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 120
  s.ledger.opening = 12000
  s.ice.bin = 0
  act(s, '台上制冰', 0)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const preview = await p.evaluate(() => {
    point(1.1, 1.386)
    onkeydown({ code: 'KeyF' })
    onkeyup({ code: 'KeyF' })
    step(0.1)
    point(1.1, 1.23)
    for (let i = 0; i < 2; i++) {
      window.dispatchEvent(
        new WheelEvent('wheel', { shiftKey: true, deltaY: -100 }),
      )
      step(0.05)
    }
    step(1.2)
    return read()
  })
  assert.equal(preview.slide.depth, -8)
  await p.screenshot({ path: 'depth-warn.jpg', quality: 94 })
  await p.reload()
  await enter()
  const blocked = await p.evaluate(() => {
    point(1.1, 1.23, 0.192)
    onkeydown({ code: 'KeyF' })
    onkeyup({ code: 'KeyF' })
    step(5)
    return read()
  })
  assert.equal(blocked.depths.加冰, -8)
  assert.equal(blocked.ice.bin, 0)
  const corrected = await p.evaluate(() => {
    point(1.1, 1.386, 0.192)
    onkeydown({ code: 'KeyF' })
    onkeyup({ code: 'KeyF' })
    step(0.1)
    point(1.1, 1.23, 0.192)
    window.dispatchEvent(
      new WheelEvent('wheel', { shiftKey: true, deltaX: 100 }),
    )
    step(1.2)
    return read()
  })
  assert.equal(corrected.slide.depth, -4)
  await p.screenshot({ path: 'depth-align.jpg', quality: 94 })
  const landed = await p.evaluate(() => {
    onkeydown({ code: 'KeyF' })
    onkeyup({ code: 'KeyF' })
    step(4)
    return read()
  })
  assert.equal(landed.ice.bin, 1)
  assert.equal(landed.ledger.madeIce, 1)
  assert.deepEqual(errors, [])
  console.log(blocked.depths, corrected.slide, landed.ice.bin)
} finally {
  await browser.close()
}
