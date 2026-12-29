import { openShop } from './browser-fixture.mjs'
import { fresh, tick, act } from '../../src/shop.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const s = fresh()
s.book.trust = 10
act(s, '接单开关', 0)
tick(s, 60)
s.hands[0] = {
  tea: 300,
  ice: true,
  fruit: true,
  hits: 4,
  lid: true,
  until: 200,
}
act(s, '选签1/1', 0)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(3.58, 1.46, -0.495)
    step(0.2)
  })
  await p.screenshot({ path: 'street-queue.jpg', quality: 94 })
  const result = await p.evaluate(() => {
    click()
    step(0.23)
    return read()
  })
  console.log(result.book.departures, result.ledger.fromTail)
  await p.screenshot({ path: 'street-cup.jpg', quality: 94 })
  await p.evaluate(() => step(2.46))
  await p.screenshot({ path: 'street-next.jpg', quality: 94 })
  assert.equal(result.served, 1)
  assert.equal(result.book.departures.at(-1).id, 1)
  assert.equal(result.ledger.fromTail, 1)
  const rider = fresh()
  rider.book.locals = 10
  act(rider, '接单开关', 0)
  tick(rider, 1)
  act(rider, '取杯', 0)
  act(rider, '标签机', 0)
  act(rider, 0, 0)
  tick(rider, 26)
  act(rider, '接单开关', 0)
  act(rider, '打包袋', 0)
  act(rider, '乙位', 0)
  for (let h = 0; h < 2; h++) {
    rider.hands[h] = { tea: 380, lid: true, ice: false, until: 140 }
    act(rider, '标签机', h)
    if (!h) act(rider, '乙位', h)
  }
  tick(rider, 30)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, rider)
  await p.reload()
  await enter()
  const before = await p.evaluate(() => {
    point(4.04, 1.14, 0.29)
    click(2)
    point(4.04, 0.622, 0.65)
    click()
    click()
    point(4.04, 1.109, 0.347)
    click()
    point(3.69, 1.45, -0.495)
    onmousemove({ movementX: 98, movementY: 0 })
    const end =
      Math.max(
        read().book.queue.find((o) => o.riderAt != null).riderAt,
        read().bays.乙位.placed,
      ) + 3
    step(end - read().time - 5.1)
    return read()
  })
  assert.equal(before.bays.乙位.cups.length, 2)
  assert.ok(
    before.time < before.book.queue.find((o) => o.riderAt != null).riderAt,
  )
  await p.screenshot({ path: 'street-approach.jpg', quality: 94 })
  await p.reload()
  await enter()
  const pickup = await p.evaluate(() => {
    point(3.57, 1.45, -0.495)
    onmousemove({ movementX: 98, movementY: 0 })
    const until =
      read().book.queue.find((o) => o.riderAt != null).riderAt - read().time
    step(until + 2.85)
    if (!read().bays.乙位) throw Error('提前取袋')
    step(0.28)
    return read()
  })
  console.log(pickup.time, pickup.book.departures)
  assert.equal(pickup.book.departures.at(-1).bag, 2)
  assert.equal(pickup.ledger.flows.售茶, 800)
  await p.screenshot({ path: 'street-rider.jpg', quality: 94 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
