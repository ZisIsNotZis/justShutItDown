import { fullPocket } from '../../tools/pearl-recheck.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const start = fullPocket(['鲜奶', '加冰', '糖泵'])
  assert.equal(start.milkLesson.cup, 4)
  assert.equal(start.pearlLessons[2].cup, 4)
  assert.equal(start.bays.甲位.readings[0].grams, 180)
  assert.equal(start.bays.甲位.readings[0].sugarDelta, -1)
  await reloadShop(p, start)
  await enter()
  const mid = await p.evaluate(() => {
    point(0.28, 1.19, 0)
    onmousemove({ movementX: 2.052 / 0.002, movementY: 0 })
    step(0.02)
    for (let i = 0; i < 130; i++) {
      step(0.1)
      if (read().staff.hands[1]?.pearls === 1) break
    }
    return read()
  })
  assert.equal(mid.staff.hands[1]?.pearls, 1, mid.staff.task)
  assert.equal(mid.staff.hands[1].label.n, 3)
  assert.equal(mid.bays.甲位.cups.length, 3)
  assert.equal(mid.ledger.replacedLids, 1)
  await p.screenshot({ path: 'repair-scoop.jpg', quality: 94 })
  await p.reload()
  await enter()
  const result = await p.evaluate(() => {
    const tasks = []
    for (let i = 0; i < 100; i++) {
      step(0.2)
      const s = read()
      if (tasks.at(-1) !== s.staff.task) tasks.push(s.staff.task)
      if (s.ledger.combinedRepairs) break
    }
    return { tasks, s: read() }
  })
  const { tasks, s } = result
  console.log(tasks, s.ledger.weighing, s.bays.甲位.readings)
  assert.ok(tasks.includes('读签补糖'))
  assert.equal(s.syrup.left, start.syrup.left - 1)
  assert.equal(s.ledger.repairCups, 1)
  assert.equal(s.ledger.combinedRepairs, 1)
  assert.equal(s.ledger.replacedLids, 1)
  assert.equal(s.kitchen.milk, start.kitchen.milk - 130)
  assert.equal(s.kitchen.pot.left, start.kitchen.pot.left - 2)
  assert.deepEqual(s.ledger.weighing, { count: 5, held: 1 })
  const end = await p.evaluate(() => {
    step(44)
    return read()
  })
  assert.equal(end.served, 4)
  assert.equal(end.ledger.flows.售茶, 3300)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
