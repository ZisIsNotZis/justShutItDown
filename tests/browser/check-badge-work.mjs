import { barShop, finishFestival } from '../../tools/bar-fixture.mjs'
import { sealingCounts } from '../../src/badge-work.js'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { badgeShift } from '../../tools/badge-shift.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const { s } = badgeShift(3)
  // Display samples from two controlled runs side-by-side. A normal
  // player uses the split key or yesterday's shift to set the reference.
  s.monitor.reference = badgeShift(0).s.monitor.current
  await reloadShop(p, s)
  await enter()
  const a = await p.evaluate(() => {
    point(-1.57, 2.43, 0.18)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click(2)
    step(0.2)
    return read()
  })
  assert.equal(a.monitor.details, 'work')
  assert.equal(a.monitor.current.cups, 12)
  assert.ok(a.monitor.current.work.rows[1].metres > 6)
  await p.evaluate(() => {
    onkeydown({ code: 'KeyL' })
    step(0.3)
  })
  const lens = p.locator('canvas.deviceLens')
  assert.equal(await lens.count(), 1)
  assert.equal(await lens.evaluate((el) => el.width), 1160)
  await p.screenshot({ path: 'badge-work.jpg', quality: 94 })
  await p.evaluate(() => {
    onkeyup({ code: 'KeyL' })
    step(0.3)
  })
  assert.equal(await lens.count(), 0)
  await p.reload()
  await enter()
  const b = await p.evaluate(() => {
    const a = read()
    click()
    point(-1.57, 1.98, 0.18)
    click()
    return [a, read()]
  })
  assert.equal(b[0].monitor.details, 'work')
  assert.equal(b[1].monitor.reference.cups, 12)
  assert.deepEqual(
    b[1].monitor.reference.work.rows[1],
    a.monitor.current.work.rows[1],
  )
  assert.equal(b[1].monitor.current.cups, 0)
  assert.equal(b[1].monitor.details, false)
  // Compare two complete runs just after handoff, before cleanup.
  const base = barShop()
  let previous, mixed
  finishFestival(base, true, 1, (shop) => {
    previous = structuredClone(shop.monitor.current)
  })
  finishFestival(base, true, 4, (shop) => {
    mixed = structuredClone(shop)
  })
  mixed.monitor.reference = previous
  mixed.monitor.channel = 0
  await reloadShop(p, mixed)
  await enter()
  const records = await p.evaluate(() => {
    point(-1.57, 2.43, 0.18)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click(2)
    onkeydown({ code: 'KeyL' })
    step(0.3)
    return read().monitor
  })
  assert.equal(records.details, 'work')
  assert.equal(sealingCounts(records.reference.work), '2 / 98')
  assert.equal(sealingCounts(records.current.work), '71 / 29')
  assert.equal(await lens.count(), 1)
  await p.screenshot({ path: 'badge-sealing.jpg', quality: 94 })
  await p.evaluate(() => onkeyup({ code: 'KeyL' }))
  const { deliveredShop } = await import('../../src/shop.js')
  await reloadShop(p, deliveredShop(42))
  await enter()
  await p.evaluate(() => {
    point(2.34, 1.68, -0.29)
    dispatchEvent(new MouseEvent('mousedown', { button: 1, cancelable: true }))
    step(0.3)
  })
  assert.equal(await lens.count(), 1)
  assert.equal(await lens.evaluate((el) => el.width), 960)
  await p.screenshot({ path: 'till-lens.jpg', quality: 94 })
  await p.evaluate(() => {
    onmousemove({ movementY: 0, movementX: 2 / 0.002 })
    step(0.03)
  })
  assert.equal(await lens.count(), 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
