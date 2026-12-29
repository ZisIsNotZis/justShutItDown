import assert from 'node:assert/strict'
import { fresh, act, tick } from '../../src/shop.js'
import { prepareFive } from '../../src/simulate-prep.js'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
const s = fresh()
prepareFive(s)
act(s, '取杯', 0)
s.hands[0].tea = 380
act(s, 5, 0)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s)
  await enter()
  const a = await p.evaluate(() => {
    point(-2.16, 1.44, 0.045)
    click(2)
    point(-1.54, 1.44, 0.045)
    click()
    point(-2.04, 0.94, 0.42)
    onkeydown({ code: 'ShiftLeft' })
    step(0.05)
    for (let i = 1; i < 5; i++) point(-2.04 + 0.32 * i, 0.94, 0.42)
    onkeyup({ code: 'ShiftLeft' })
    point(-1.4, 1.05, 0.42)
    return read()
  })
  await p.screenshot({ path: 'refill.jpg' })
  assert.deepEqual(
    a.slots.slice(3, 8).map((c) => c?.fruit),
    [true, true, false, true, true],
  )
  assert.equal(a.slots[5].tea, 380)
  assert.equal(a.hands[0].count, 1)
  assert.equal(a.hands[1].count, 1)
  await p.reload()
  await enter()
  const b = await p.evaluate(() => {
    point(-1.4, 0.94, 0.42)
    onkeydown({ code: 'ShiftRight' })
    step(0.2)
    onkeyup({ code: 'ShiftRight' })
    return read()
  })
  assert.deepEqual(a.slots, b.slots)
  const relay = fresh()
  prepareFive(relay)
  for (const id of ['接单开关', '接单开关', '请店员', '接杯区域'])
    act(relay, id, 0)
  tick(relay, 1)
  act(relay, '取杯', 0)
  Object.assign(relay.hands[0], { tea: 300, fruit: true, hits: 4, until: 150 })
  act(relay, '标签机', 0)
  act(relay, 5, 0)
  act(relay, '五连杯', 0)
  act(relay, '瓜盆', 1)
  await p.addInitScript((state) => {
    localStorage.tea1 = JSON.stringify(state)
  }, relay)
  await p.reload()
  await enter()
  const after = await p.evaluate(() => {
    point(-1.4, 0.94, 0.42)
    onkeydown({ code: 'KeyS' })
    step(0.16)
    onkeyup({ code: 'KeyS' })
    onmousemove({ movementX: 0, movementY: -54 })
    step(0.02)
    if (!read().slots[5]?.label) throw Error('未等接杯')
    onkeydown({ code: 'ShiftLeft' })
    step(6)
    onkeyup({ code: 'ShiftLeft' })
    return read()
  })
  console.log(after.staff.task, after.slots[5], after.hands)
  assert.equal(after.slots[5]?.fruit, true)
  assert.equal(after.slots[5].tea, 0)
  assert.equal(after.hands[1].count, 4)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
