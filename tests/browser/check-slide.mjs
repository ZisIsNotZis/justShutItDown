import { five } from '../../tools/sim/simulate-motion.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, five())
  await enter()
  const a = await p.evaluate(() => {
    point(1.1, 1.386)
    onkeydown({ code: 'KeyF' })
    onkeyup({ code: 'KeyF' })
    step(0.05)
    point(1.1, 1.1)
    for (let i = 0; i < 3; i++) {
      window.dispatchEvent(new WheelEvent('wheel', { deltaY: 100 }))
      step(0.05)
    }
    return read()
  })
  console.log(a.moving, a.slide)
  assert.equal(a.slide.cm, 8)
  await p.screenshot({ path: 'slide.jpg', quality: 94 })
  await p.reload()
  await enter()
  const b = await p.evaluate(() => {
    point(1.18, 1.1)
    onkeydown({ code: 'KeyF' })
    onkeyup({ code: 'KeyF' })
    step(0.05)
    point(-1.78, 1.1)
    click()
    point(1.18, 1.386)
    click()
    return read()
  })
  console.log(b.offsets, b.hands[0], errors)
  assert.equal(b.offsets.加冰, 8)
  assert.ok(b.hands[0].ice)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
