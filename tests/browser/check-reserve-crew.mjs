import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 250
  s.book.visits = 3
  for (const id of [
    '装备料屏',
    '备茶桶',
    '备桶提篮器',
    '空桶自补',
    '请备料员',
    '店员备瓜',
    '烧水机',
    '接单开关',
  ])
    act(s, id, 0)
  tick(s, 78)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue.length, 4)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const before = await p.evaluate(() => {
    point(-0.99, 0.305, 0.625)
    onkeydown({ code: 'ShiftLeft' })
    click(2)
    onkeyup({ code: 'ShiftLeft' })
    step(0.2)
    point(0.68, 2.55, 0.06)
    click(2)
    step(0.25)
    return read().prepper
  })
  assert.ok(before.teaQueue && before.teaReserve && !before.teaSupply)
  await p.screenshot({ path: 'reserve-crew.jpg', quality: 94 })
  await p.reload()
  await enter()
  const after = await p.evaluate(() => {
    point(-1.57, 1.39, 0.2)
    step(24)
    return read()
  })
  assert.equal(after.prepper.teaQueue, true)
  assert.equal(after.prepper.reserveLitres, 3)
  assert.equal(after.tea, 3000)
  assert.equal(after.ledger.autoTea, 3000)
  assert.equal(after.prepper.teaWaste, 1)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
