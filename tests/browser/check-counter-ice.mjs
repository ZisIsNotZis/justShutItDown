import { openShop } from './browser-fixture.mjs'
import { fresh } from '../../src/shop.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 110
  s.ice.bin = 0
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const started = await p.evaluate(() => {
    point(1.1, 2.23, -0.045)
    click()
    point(1.1, 1.7, 0.04)
    step(3.83)
    return read()
  })
  console.log(started.maker, errors)
  await p.screenshot({ path: 'front-ice.jpg', quality: 94 })
  assert.ok(started.maker.on)
  assert.equal(started.ice.bin, 0)
  await p.reload()
  await enter()
  const result = await p.evaluate(() => {
    point(-1.78, 1.285)
    click()
    point(1.1, 1.386)
    click()
    return read()
  })
  console.log(result.ice, result.hands[0], result.ledger.madeIce)
  assert.equal(result.ledger.madeIce, 1)
  assert.ok(result.hands[0].ice)
  assert.equal(result.ice.reserve, 24)
  const end = await p.evaluate(() => {
    point(1.1, 1.257)
    click(2)
    step(4.1)
    return read()
  })
  assert.equal(end.maker.on, false)
  assert.equal(end.ice.bin, 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
