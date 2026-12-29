import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { act } from '../../src/shop.js'
import { career } from '../../tools/sim/simulate-career.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  p.on('pageerror', (err) => console.log(err.stack))
  const { s } = career({ shifts: 5 })
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue[0].qty, 100)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()).replace(
        'r.render(scene, cam)',
        'if(window.skipFrame){scene.updateMatrixWorld();cam.updateMatrixWorld()}else r.render(scene,cam)',
      ),
    })
  })
  await p.reload()
  await enter()
  const start = await p.evaluate(() => {
    point(-4.01, 0.749, 0.607)
    click()
    onkeydown({ code: 'ShiftLeft' })
    click(2)
    onkeyup({ code: 'ShiftLeft' })
    step(0.1)
    return read()
  })
  assert.ok(start.prepper?.cupDuty)
  assert.ok(start.prepper.cupOrders)
  await p.screenshot({ path: 'cup-orders.jpg', quality: 94 })
  const mid = await p.evaluate(() => {
    window.skipFrame = true
    point(0, 1.2)
    step(6)
    return read()
  })
  console.log(mid.cupDock, mid.prepper.task, mid.prepper.cupCases)
  assert.equal(mid.cupDock.packs, 3)
  assert.equal(mid.prepper.cupCases, 1)
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    window.skipFrame = true
    step(35)
    window.skipFrame = false
    step(0.1)
    return read()
  })
  console.log(end.cupStock, end.cupDock, end.prepper.task, end.prepper.cupCases)
  assert.equal(end.ledger.flows.杯材, -630)
  assert.equal(end.cupStock, 10)
  assert.equal(end.cupDock.packs, 2)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
