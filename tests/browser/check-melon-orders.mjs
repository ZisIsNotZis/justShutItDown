import { chromium } from 'playwright'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { act, fresh } from '../../src/shop.js'
import { career } from '../../tools/sim/simulate-career.mjs'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const { s } = career({ shifts: 5 })
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue[0].qty, 100)
  await reloadShop(p, s)
  await enter()
  await p.evaluate(() => {
    point(-4.01, 0.749, 0.607)
    click()
    point(-3.64, 1.84, -0.21)
  })
  const toggle = () =>
    p.evaluate(() => {
      onkeydown({ code: 'ShiftLeft' })
      click()
      onkeyup({ code: 'ShiftLeft' })
      step(0.12)
      return read()
    })
  const first = await toggle()
  assert.ok(first.prepper?.melonOrders, await p.locator('#tips').innerText())
  assert.ok(first.prepper.receive && first.prepper.fruitPrep)
  const off = await toggle()
  assert.ok(!off.prepper.melonOrders && off.prepper.receive)
  assert.equal(off.supply.eta, null)
  await toggle()
  await p.evaluate(() => step(0.4))
  await p.screenshot({ path: 'melon-orders.jpg', quality: 94 })
  const ordered = await p.evaluate(() => {
    point(0, 1.2)
    step(6)
    return read()
  })
  console.log(ordered.prepper.task, ordered.supply, ordered.ledger.caseOrders)
  assert.equal(ordered.prepper.task, '等瓜到后门')
  assert.ok(ordered.supply.eta > 0 && ordered.supply.eta <= 18)
  assert.equal(ordered.ledger.caseOrders.melons, -ordered.ledger.flows.订瓜)
  await p.reload()
  await enter()
  const shelf = await p.evaluate(() => {
    step(25)
    return read()
  })
  assert.ok(shelf.prepper.melonOrders && shelf.prepper.received > 0)
  assert.equal(shelf.ledger.flows.订瓜, ordered.ledger.flows.订瓜)
  // A walk-in at an empty basket can still be served with ¥2.50 left.
  const tail = fresh()
  tail.money = 26.5
  for (const id of ['请备料员', '店员订瓜', '接单开关', '接单开关'])
    act(tail, id, 0)
  await reloadShop(p, tail)
  await enter()
  const mini = await p.evaluate(() => {
    step(4)
    return read()
  })
  assert.ok(mini.supply.mini.eta > 0)
  assert.equal(mini.money, 0)
  assert.equal(mini.ledger.caseOrders.mini, 250)
  await p.reload()
  await enter()
  const portions = await p.evaluate(() => {
    step(22)
    return read()
  })
  assert.equal(portions.melon, 2)
  assert.equal(portions.supply.consigned, 2)
  assert.equal(portions.ledger.caseOrders.mini, 250)
  assert.equal(portions.ledger.flows.订瓜, undefined)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
