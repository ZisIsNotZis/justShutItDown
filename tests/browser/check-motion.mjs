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
  await reloadShop(p, five(true))
  await enter()
  const a = await p.evaluate(() => {
    point(-1.57, 2.12, -0.12)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.01)
    click()
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(1.4, 0.69, 0.607)
    click()
    point(-1.57, 2.43, 0.18)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(26)
    return read()
  })
  console.log(a.money, a.staff?.served, a.monitor?.current.metres)
  assert.equal(a.monitor.current.cups, 5)
  assert.equal(a.money, 69)
  await p.screenshot({ path: 'motion.jpg' })
  const b = await p.evaluate(() => {
    point(-1.57, 1.98, 0.18)
    click()
    return read()
  })
  assert.equal(b.monitor.reference.cups, 5)
  await p.reload()
  await enter()
  const c = await p.evaluate(() => {
    point(-1.57, 2.43, 0.18)
    // Reload restores the rear-facing stance used for the split button.
    if (Math.abs(Math.cos(read().stance.yaw) + 1) > 1e-6)
      throw Error('动线屏读档朝向丢失')
    step(0.01)
    click()
    return read()
  })
  assert.equal(c.monitor.review, true)
  assert.deepEqual(c.monitor.reference, b.monitor.reference)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
