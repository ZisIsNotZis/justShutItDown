import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  p.on('pageerror', (err) => console.log(err.stack))
  const s = fresh()
  s.money = 100
  s.ledger.opening = 10000
  for (const id of ['订杯', '双列杯架']) act(s, id, 0)
  tick(s, 18)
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
    click()
    onkeyup({ code: 'ShiftLeft' })
    step(0.1)
    return read()
  })
  assert.ok(start.prepper?.cupDuty)
  const mid = await p.evaluate(() => {
    point(-0.56, 1.25)
    onmousemove({ movementX: -2.03 / 0.002, movementY: 0 })
    for (let n = 0; n < 50 && !read().prepper.hands[0]; n++) step(0.09)
    for (let n = 0; n < 8 && !read().prepper.hands[1]; n++) step(0.09)
    step(0.12)
    return read()
  })
  console.log(mid.prepper.task, mid.prepper.x, mid.prepper.z, mid.prepper.hands)
  assert.equal(mid.prepper.hands[0]?.tool, '整包杯')
  assert.equal(mid.prepper.hands[1]?.tool, '整包杯')
  await p.screenshot({ path: 'double-carry.jpg', quality: 94 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    window.skipFrame = true
    step(7)
    window.skipFrame = false
    step(0.1)
    return read()
  })
  console.log(end.cupStock, end.prepper.cupLoads, end.cupDock, end.prepper.task)
  assert.equal(end.prepper.doublePacks, 1)
  assert.equal(end.cupStock, 20)
  assert.equal(end.prepper.cupLoads, 2)
  assert.equal(end.cupDock.packs, 1)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
