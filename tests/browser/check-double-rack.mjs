import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate(() => (localStorage.coach = 'off'))
  await p.reload()
  await enter()
  const result = await p.evaluate(() => {
    window.space = () => {
      onkeydown({ code: 'Space' })
      onkeyup({ code: 'Space' })
    }
    point(-1.78, 1.18, 0.14)
    space()
    step(0.16)
    return read().hands
  })
  assert.ok(result.every(Boolean), JSON.stringify(result))
  await p.screenshot({ path: 'double-rack.jpg' })
  const state = await p.evaluate(() => {
    space()
    step(0.01)
    point(-1.72, 0.94, 0.42)
    space()
    step(0.3)
    return read()
  })
  assert.equal(state.slots.filter(Boolean).length, 2)
  assert.equal(state.ledger.flows.杯材, -60)
  assert.deepEqual(state.hands, [null, null])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
