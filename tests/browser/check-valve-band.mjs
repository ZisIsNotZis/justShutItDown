import { fresh, act } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 150
  s.tea = 3000
  s.teaDate = 360
  for (const id of ['动线屏', '当班手环', '定量阀', '取杯', 1]) act(s, id, 0)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const result = await p.evaluate(() => {
    point(0, 1.407, 0.314)
    click()
    step(0.75)
    point(-1.78, 1.1)
    click(2)
    step(2.6)
    point(-1.57, 2.12, -0.12)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.6)
    return read()
  })
  const { valveNear, valveAway } = result.bands[0].current
  assert.ok(valveNear > 0 && valveAway > 2)
  assert.ok(Math.abs(valveNear + valveAway - 3.75) < 0.101)
  assert.ok(Math.abs(result.slots[1].tea - 300) < 1e-7)
  assert.equal(result.hands[1].tea, 0)
  await p.screenshot({ path: 'valve-band.jpg', quality: 89 })
  console.log({ valveNear, valveAway })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
