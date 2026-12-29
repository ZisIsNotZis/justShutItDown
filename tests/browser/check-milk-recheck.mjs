import { milkClass } from '../../tools/milk-recheck.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const start = milkClass()
  await reloadShop(p, start)
  await enter()
  const example = await p.evaluate(() => {
    point(3.47, 0.871, 0.644)
    click(2)
    return read()
  })
  assert.equal(example.milkLesson?.cup, 4)
  assert.equal(example.hands[1].label.n, 4)
  await p.screenshot({ path: 'milk-class.jpg', quality: 94 })
  const mid = await p.evaluate(() => {
    point(3.47, 1.002, 0.367)
    click(2)
    point(3.47, 0.871, 0.644)
    click(2)
    point(2.6, 1.1, 0.15)
    for (let i = 0; i < 90; i++) {
      step(0.1)
      if (read().staff.repairMilk && !read().staff.hands[1]?.lid) break
    }
    return read()
  })
  assert.ok(mid.staff.repairMilk, mid.staff.task)
  assert.equal(mid.staff.hands[1].label.n, 3)
  assert.equal(mid.bays.甲位.cups.length, 3)
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(44)
    return read()
  })
  assert.equal(end.ledger.milkRepairs, 1)
  assert.equal(end.ledger.replacedLids, 1)
  assert.equal(end.kitchen.milk, start.kitchen.milk - 130)
  assert.deepEqual(end.ledger.weighing, { count: 5, held: 1 })
  assert.equal(end.served, 4)
  assert.equal(end.ledger.flows.售茶, 3000)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
