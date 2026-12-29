import { fresh } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const results = []
  for (const pair of [false, true]) {
    const s = fresh()
    s.money = 100
    await p.evaluate((s) => {
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
      onpagehide = null
    }, s)
    await p.reload()
    await enter()
    const a = await p.evaluate((pair) => {
      function turn(direction) {
        onmousemove({ movementX: (direction * Math.PI) / 0.002, movementY: 0 })
        step(0.02)
      }
      point(-1.57, 2.12, -0.12)
      turn(1)
      click()
      point(-1.57, 2.89, 0.18)
      click()
      turn(-1)
      point(-1.78, 1.1)
      click()
      if (pair) click(2)
      point(-0.36, 0.94)
      click()
      if (!pair) {
        point(-1.78, 1.1)
        click(2)
      }
      point(0.36, 0.94)
      click(2)
      point(-1.57, 2.12, -0.12)
      turn(1)
      step(1.6)
      return read()
    }, pair)
    assert.ok(a.slots[0] && a.slots[2])
    assert.equal(a.money, 39.4)
    const walk = a.bands[0].current
    console.log(pair, walk.metres, walk.distances)
    results.push(walk.metres)
    assert.ok(Math.abs(walk.distances[3] - (pair ? 1.42 : 0)) < 1e-7)
    if (pair) await p.screenshot({ path: 'bands.jpg' })
    await p.evaluate(() => {
      point(-1.57, 1.98, 0.18)
      click()
    })
    await p.reload()
    await enter()
    const end = await p.evaluate(() => {
      step(0.5)
      return read().bands[0]
    })
    assert.equal(end.current.metres, 0)
    assert.equal(end.reference.metres, walk.metres)
  }
  assert.ok(Math.abs(results[0] - results[1] - 2.84) < 1e-6)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
