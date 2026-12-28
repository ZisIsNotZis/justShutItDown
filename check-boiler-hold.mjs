import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const state = await p.evaluate(() => {
    point(-0.525, 1.678, -0.135)
    unpackBoiler()
    click()
    point(-0.525, 1.105, -0.125)
    step(2.02)
    click(2)
    step(10)
    return read()
  })
  await p.screenshot({ path: 'boiler-hold.jpg', quality: 93 })
  console.log(state.boiler, state.ledger.heating)
  assert.equal(state.boiler.litres, 1)
  assert.equal(state.boiler.hold, true)
  await p.reload()
  await enter()
  const b = await p.evaluate(() => {
    point(-0.525, 1.105, -0.125)
    step(5)
    click()
    step(2)
    return read().boiler
  })
  assert.equal(b.litres, 2)
  assert.equal(b.hold, false)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
