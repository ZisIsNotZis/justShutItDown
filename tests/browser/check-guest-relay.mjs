import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { twoBags } from '../../tools/relay-overlap-fixture.mjs'
import { relay, runnerTrips } from '../../src/guests.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.book.visits = 3
  s.book.contracts = 2
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 17)
  for (const h of [0, 1]) {
    act(s, '取杯', h)
    act(s, '标签机', h)
    Object.assign(s.hands[h], { tea: 300, fruit: true, hits: 4, lid: true, ice: true, until: 240 })
  }
  await p.evaluate(s => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const first = await p.evaluate(() => {
    point(3.58, 1.46, -0.495)
    step(0.2)
    click()
    step(0.32)
    return read()
  })
  assert.equal(first.served, 1)
  assert.equal(relay(first).label.n, 1)
  await p.screenshot({ path: 'relay-one.jpg', quality: 93 })
  await p.reload()
  await enter()
  const second = await p.evaluate(() => {
    point(3.58, 1.46, -0.495)
    step(0.02)
    click(2)
    step(0.33)
    return read()
  })
  assert.equal(second.served, 2)
  assert.equal(relay(second).label.n, 2)
  assert.equal(relay(second).pair.label.n, 1)
  await p.screenshot({ path: "relay-pair.jpg", quality: 93 })
  assert.equal(second.book.queue[0].left, 98)
  await p.evaluate(world => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(world)
  }, twoBags())
  await p.reload()
  await enter()
  const stacked = await p.evaluate(() => {
    point(3.58, 1.46, -0.495)
    click()
    step(0.55)
    click(2)
    step(0.18)
    return read()
  })
  assert.equal(stacked.served, 4)
  assert.ok(runnerTrips(stacked).every(r => r.atWindow))
  assert.deepEqual(runnerTrips(stacked).map(r => r.caps.filter(Boolean).map(c => c.n)), [[1,2],[3,4]])
  await p.screenshot({path: 'relay-overlap.jpg', quality: 93})
  await p.reload()
  await enter()
  const loaded = await p.evaluate(() => {
    step(0.05)
    return read()
  })
  assert.equal(runnerTrips(loaded).filter(Boolean).length, 2)
  assert.equal(loaded.ledger.flows.售茶, stacked.ledger.flows.售茶)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
