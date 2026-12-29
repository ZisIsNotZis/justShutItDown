import { fullPocket } from '../../tools/pearl-recheck.mjs'
import { shortBag } from '../../tools/recheck.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, shortBag())
  await p.reload()
  await enter()
  const a = await p.evaluate(() => {
    step(6)
    point(3.47, 0.871, 0.644)
    click(2)
    point(2.66, 1.12, 0.14)
    onmousemove({ movementX: 0.81 / 0.002, movementY: 0 })
    for (let i = 0; i < 100; i++) {
      step(0.04)
      const w = read().staff
      if (w.pocketLift != null) {
        step(0.18)
        break
      }
    }
    return read()
  })
  console.log(a.staff, a.bays.甲位?.cups.length)
  await p.screenshot({ path: 'recheck.jpg', quality: 94 })
  assert.equal(a.staff.hands[1].label.n, 4)
  assert.equal(a.bays.甲位.cups.length, 3)
  await p.reload()
  await enter()
  const b = await p.evaluate(() => {
    step(21)
    return read()
  })
  console.log(b.served, b.ledger.iceRepairs, b.ledger.flows)
  assert.equal(b.served, 5)
  assert.equal(b.ledger.flows.售茶, 3500)
  assert.equal(b.ledger.iceRepairs, 1)
  assert.equal(b.ledger.replacedLids, 1)
  const order = fullPocket()
  order.staff.fixIce = false
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, order)
  await p.reload()
  await enter()
  const middle = await p.evaluate(() => {
    point(3.47, 0.871, 0.644)
    click(2)
    point(4.25, 1.11, 0.46)
    onmousemove({ movementX: -0.72 / 0.002, movementY: 0 })
    for (let i = 0; i < 80; i++) {
      step(0.06)
      if (read().staff.pocketLift != null) {
        step(0.15)
        break
      }
    }
    return read()
  })
  assert.equal(middle.staff.repairPearls, true)
  assert.equal(middle.staff.hands[1].label.n, 3)
  await p.screenshot({ path: 'recheck-pearls.jpg', quality: 94 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(48)
    return read()
  })
  assert.equal(end.served, 4)
  assert.equal(end.ledger.flows.售茶, 3300)
  assert.equal(end.ledger.pearlRepairs, 1)
  assert.equal(end.ledger.replacedLids, 1)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
