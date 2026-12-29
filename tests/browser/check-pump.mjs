import { station, mixedPump } from '../../tools/sim/simulate-pump.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const mixed = process.argv.includes('--mixed')
  await reloadShop(p, mixed ? mixedPump() : station())
  await enter()
  const a = await p.evaluate((mixed) => {
    point(-1.4, 0.495, 0.622)
    click()
    click()
    point(-1.4, 1.08, 0.42)
    step(mixed ? 4.1 : 4.55)
    return read()
  }, mixed)
  await p.screenshot({ path: mixed ? 'pump-mixed.jpg' : 'pump.jpg' })
  console.log(a.press)
  assert.equal(a.press.stage, 'dose')
  await p.reload()
  await enter()
  const b = await p.evaluate(() => {
    point(-1.4, 1.08, 0.42)
    step(12)
    return read()
  })
  assert.equal(b.press.filled, 5)
  assert.equal(b.jug.dock.tea, mixed ? 80 : 0)
  assert.deepEqual(
    b.slots.slice(3, 8).map((c) => c.tea),
    mixed ? [300, 380, 300, 220, 220] : [300, 300, 300, 300, 300],
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
