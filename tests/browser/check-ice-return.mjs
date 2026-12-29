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
  const s = fresh()
  s.ice.bin = 0
  s.money = 160
  act(s, '装双口', 0)
  act(s, '四份冰', 0)
  tick(s, 10)
  act(s, '制冰机', 0)
  assert.ok(s.twinIce)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(-2.775, 0.425, 3.08 - 2.875)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.1)
  })
  await p.screenshot({ path: 'ice-return.jpg' })
  assert.match(await p.locator('#tips').innerText(), /退冰 4/)
  const mid = await p.evaluate(() => {
    click()
    step(1.1)
    return read()
  })
  assert.equal(mid.ice.reserve, 20)
  assert.equal(mid.ledger.returnWaste, 4)
  await p.reload()
  await enter()
  const after = await p.evaluate(() => {
    step(1)
    return read()
  })
  assert.equal(after.ice.returnWash, 0)
  assert.equal(after.ledger.wasteIce, 4)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
