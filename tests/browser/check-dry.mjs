import { fresh, act } from '../../src/shop.js'
import { heatWater } from '../../src/simulate-prep.js'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const s = fresh()
  heatWater(s, 2)
  act(s, '珍珠锅', 0)
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s)
  await enter()
  const cargo = await p.evaluate(() => {
    point(2.25, 0.442, 0.3)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.01)
    click()
    point(2.88, 1.07, 0.216)
    onmousedown({ button: 0 })
    step(1)
    onmouseup()
    point(6.555, 0.858, 0.17)
    step(15.5)
    click()
    return read()
  })
  assert.equal(cargo.hands[0]?.count, 4, JSON.stringify(cargo.dry))
  assert.equal(cargo.kitchen.pot.stage, 'drain')
  await p.screenshot({ path: 'dry-dock.jpg' })
  await p.reload()
  await enter()
  const after = await p.evaluate(() => {
    if (Math.cos(read().stance.yaw) >= 0) throw Error('读档未保留后架朝向')
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    step(0.02)
    point(2.25, 0.178, 0.44)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.01)
    click()
    point(2.25, 0.442, 0.3)
    return read()
  })
  assert.equal(after.hands[0]?.count, 2, JSON.stringify(after.dry))
  await p.screenshot({ path: 'dry-shelf.jpg' })
  const end = await p.evaluate(() => {
    point(6.555, 0.858, 0.17)
    click()
    return read()
  })
  assert.equal(end.dry.dock, 2)
  assert.equal(end.dry.count, 6)
  assert.equal(end.money, 22)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
