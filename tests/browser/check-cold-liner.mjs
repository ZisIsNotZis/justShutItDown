import { doubleMorning } from '../../tools/sim/simulate-pearl-batch.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { prepared } from '../../tools/velvet-fixture.mjs'
import { act, tick } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = prepared('slush')
  for (let i = 0; i < 3; i++) act(s, '加冰', 0)
  act(s, '搅拌机', 0)
  tick(s, 6)
  act(s, '搅拌机', 0)
  tick(s, 1)
  act(s, '封杯', 0)
  const deadline = s.hands[0].slushUntil
  s.book.queue[0].pickupAt = deadline
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const result = await p.evaluate(() => {
    point(2.39, 0.72, 0.643)
    click(2)
    point(-2.64, 1.427, 3.08 - 3.306)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.15)
    click(2)
    step(0.4)
    return read()
  })
  assert.ok(result.hands[1]?.coldUntil > result.time)
  assert.equal(result.ice.reserve, 22)
  await p.screenshot({ path: 'liner-ice.jpg', quality: 94 })
  await p.reload()
  await enter()
  const stored = await p.evaluate(() => {
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(3.47, 1.02, 0.075)
    click(2)
    step(0.45)
    click()
    step(0.6)
    return read()
  })
  assert.equal(stored.bays.甲位?.coldUntil, result.hands[1].coldUntil)
  assert.ok(stored.bays.甲位.cups[0]?.slushUntil > deadline + 3)
  await p.screenshot({ path: 'liner-bay.jpg', quality: 94 })
  await p.reload()
  await enter()
  const paid = await p.evaluate((deadline) => {
    step(deadline - read().time + 4)
    return read()
  }, deadline)
  assert.equal(paid.served, 1)
  assert.equal(paid.ledger.flows.售茶, 1200)
  const team = doubleMorning()
  team.book.people.一中小周 = { ...team.book.people.小区保安, reservedFrom: 8 }
  for (const id of ['请店员', '接单开关', '接单开关']) act(team, id, 0)
  tick(team, 2)
  for (let i = 2; i <= 6; i++)
    for (const id of ['取杯', '标签机', i]) act(team, id, 0)
  assert.equal(team.slots[6].label.id, team.book.queue[1].id)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, team)
  await p.reload()
  await enter()
  const route = await p.evaluate(() => {
    point(1.4, 0.3, 0.622)
    onkeydown({ code: 'ShiftLeft' })
    click(2)
    onkeyup({ code: 'ShiftLeft' })
    point(-0.5, 1.15)
    step(2)
    return read()
  })
  assert.ok(route.staff.coldDuty)
  assert.equal(route.staff.hands[0]?.tool, '打包袋')
  await p.reload()
  await enter()
  const placed = await p.evaluate(() => {
    step(20)
    point(3.74, 1.1)
    return read()
  })
  assert.equal(placed.ledger.flows.隔层冰袋, -100)
  assert.ok(placed.bays.甲位?.coldUntil > placed.time)
  assert.deepEqual(
    Object.values(placed.bays).map((b) => b?.forOrder),
    placed.book.queue.map((o) => o.id),
  )
  await p.screenshot({ path: 'liner-crew.jpg', quality: 94 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
