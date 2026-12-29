import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { afterSports } from '../../tools/sim/simulate-double.mjs'
import { tick } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = afterSports()
  tick(s, 18)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, s)
  await p.reload()
  await enter()
  const t = await p.evaluate(() => {
    point(-1.52, 1.03, 0.04)
    onmousemove({ movementY: 0, movementX: Math.PI / 0.002 })
    step(0.05)
    click()
    onmousemove({ movementY: 0, movementX: -Math.PI / 0.002 })
    point(0.625, 1.43, 0.052)
    click()
    step(0.1)
    return read()
  })
  assert.equal(t.leaves.packets, 5)
  assert.equal(t.hands[0].litres, 7)
  await p.screenshot({ path: 'tea-refill-earned.jpg', quality: 94 })
  await p.reload()
  await enter()
  const u = await p.evaluate(() => {
    point(-1.52, 1.03, 0.04)
    onmousemove({ movementY: 0, movementX: Math.PI / 0.002 })
    step(0.05)
    click()
    return read()
  })
  assert.equal(u.leaves.dockBags, 7)
  assert.equal(u.hands[0], null)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
