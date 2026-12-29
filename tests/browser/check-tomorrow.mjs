import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { classOrder } from '../../tools/sim/simulate-sports.mjs'
import { prepDemand } from '../../src/prep-screen.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    window.onpagehide = null
  }, classOrder())
  await p.reload()
  await enter()
  const state = await p.evaluate(() => {
    point(3.33, 1.97, -0.21)
    click()
    step(0.2)
    click()
    point(2.5, 1.68, -0.29)
    step(0.4)
    return read()
  })
  assert.equal(state.prepPage, 'tomorrow')
  assert.equal(prepDemand(state).pearls, 36)
  await p.screenshot({ path: 'tomorrow.jpg', quality: 94 })
  await p.reload()
  await enter()
  assert.equal(await p.evaluate(() => read().prepPage), 'tomorrow')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
