import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fresh } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 100
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const start = await p.evaluate(() => {
    point(-0.52, 0.69, 0.614)
    click()
    point(-0.49, 2.155, 0.06)
    click()
    point(-0.525, 1.678, -0.135)
    click()
    point(0.625, 1.43, 0.052)
    click(2)
    point(-0.49, 2.155, 0.06)
    click(2)
    step(0.4)
    return read()
  })
  await p.screenshot({ path: 'tea-loader.jpg', quality: 94 })
  console.log(start.money, start.loader, start.boiler, start.hands, errors)
  assert.equal(start.loader.packet.litres, 3)
  assert.equal(start.money, 16)
  await p.reload()
  await enter()
  const brewing = await p.evaluate(() => {
    step(6)
    return read()
  })
  assert.ok(brewing.brew > 0)
  assert.equal(brewing.money, 13)
  const ready = await p.evaluate(() => {
    step(8)
    return read()
  })
  assert.equal(ready.tea, 3000)
  assert.equal(ready.ledger.preloaded.batches, 1)
  assert.equal(ready.leaves.spent, true)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
