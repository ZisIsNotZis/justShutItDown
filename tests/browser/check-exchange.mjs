import { fresh } from '../../src/shop.js'
import { openShop, reloadShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const s = fresh()
  s.syrup = { left: 0, full: 0, empty: 5 }
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s)
  await enter()
  const first = await p.evaluate(() => {
    point(0.21, 0.235, 0.36)
    onmousemove({ movementY: 0, movementX: Math.PI / 0.002 })
    step(0.01)
    click()
    step(3)
    return read()
  })
  assert.equal(first.syrup.delivery?.left, 5, JSON.stringify(first.syrup))
  await p.reload()
  await enter()
  const ready = await p.evaluate(() => {
    if (Math.cos(read().stance.yaw) >= 0) throw Error('读档未保留后架朝向')
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    step(0.02)
    point(-0.47, 0.49, 0.32)
    onmousemove({ movementY: 0, movementX: Math.PI / 0.002 })
    step(28)
    click()
    point(-1.15, 0.46, 0.32)
    return read()
  })
  assert.equal(ready.hands[0]?.count, 0, JSON.stringify(ready.hands))
  await p.screenshot({ path: 'exchange.jpg' })
  const end = await p.evaluate(() => {
    click()
    point(-1.15, 1.07, 0.216)
    click()
    point(-0.47, 0.756, 0.29)
    click()
    return read()
  })
  assert.equal(end.syrup.left, 20, JSON.stringify(end.syrup))
  assert.equal(end.syrup.empty, 5)
  assert.equal(end.syrup.delivery.left, 4)
  assert.equal(end.money, 29)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
