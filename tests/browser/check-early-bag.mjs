import { station, supply } from '../../tools/sim/simulate-trips.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const s = station()
  supply(s)
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s)
  await enter()
  const first = await p.evaluate(() => {
    point(1.4, 0.3, 0.622)
    click(2)
    point(4, 1.18)
    onmousemove({ movementX: -560, movementY: 0 })
    for (let i = 0; i < 60 && !read().staff.hands[0]; i++) step(0.05)
    step(0.22)
    return read()
  })
  console.log(first.staff)
  assert.equal(first.staff.hands[0]?.tool, '打包袋')
  assert.ok(first.staff.earlyBag)
  await p.screenshot({ path: 'early-bag.jpg', quality: 94 })
  await p.reload()
  await enter()
  const last = await p.evaluate(() => {
    point(-3.65, 1.2)
    step(30)
    return read()
  })
  console.log(last.monitor.current.trips, last.served, last.ledger.flows.打包袋)
  assert.equal(last.served, 4)
  assert.equal(last.ledger.flows.打包袋, -25)
  assert.equal(last.monitor.current.trips.pairs, 2)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
