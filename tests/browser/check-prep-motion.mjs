import { yieldPeak } from '../../src/motion-grid.js'
import { jointMorning } from '../../tools/sim/simulate-200.mjs'
import { act, tick } from '../../src/shop.js'
const s = jointMorning()
for (const [id, h] of [
  ['备茶桶', 0],
  ['空桶自补', 0],
  ['备桶提篮器', 0],
  ['请店员', 0],
  ['请备料员', 0],
  ['店员备瓜', 1],
  ['备桶提篮器', 1],
  ['店员管茶', 1],
  ['动线屏', 0],
  ['接校庆', 0],
  ['接单开关', 0],
  ['接单开关', 0],
])
  act(s, id, h)
tick(s, 4.05, { x: 0.625, z: 1.24 })
tick(s, 12)
assert.equal(s.ledger.prepMotion.blocked, 40)
assert.equal(yieldPeak(s.ledger.prepMotion)?.ticks, 40)
assert.ok(s.ledger.prepMotion.metres > 0)
import { openShop, reloadShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s)
  await enter()
  const result = await p.evaluate(() => {
    point(-2.02, 1.98, 0.18)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.01)
    click(2)
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(-1.57, 2.34, 0.18)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.1)
    return read().monitor
  })
  await p.screenshot({ path: 'prep-motion.jpg' })
  assert.equal(result.details, 'prep')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
