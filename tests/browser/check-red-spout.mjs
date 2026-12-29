import { openShop, reloadShop } from './browser-fixture.mjs'
import { redCollection } from '../../tools/red-handoff.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, redCollection())
  await enter()
  const mid = await p.evaluate(() => {
    function turn() {
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.05)
    }
    function assign(x, y, z) {
      point(x, y, 3.08 - z)
      turn()
      onkeydown({ code: 'ShiftLeft' })
      click()
      onkeyup({ code: 'ShiftLeft' })
      turn()
    }
    assign(-1.931, 1.18, 2.81)
    assign(-2.055, 1.488, 2.833)
    const assigned = read().prepper.redOrder
    point(-3.12, 1.19, 0.1)
    onmousemove({ movementX: 2.32 / 0.002, movementY: 0 })
    step(0.05)
    for (let i = 0; i < 320; i++) {
      step(0.1)
      const s = read()
      if (
        s.staff.hands.some(
          (c) => c?.dose?.field === 'tea' && c.tea > 40 && c.tea < 215,
        )
      )
        break
    }
    return { s: read(), assigned }
  })
  console.log(mid.assigned, mid.s.staff.task, mid.s.blackPot, mid.s.staff.hands)
  assert.ok(mid.assigned && mid.s.staff.redTap)
  assert.equal(mid.s.ledger.staffRedMl, 250)
  assert.ok(mid.s.staff.hands.every((c) => c?.label))
  await p.screenshot({ path: 'red-spout.jpg', quality: 94 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(22)
    return read()
  })
  assert.equal(end.ledger.staffRedMl, 500)
  assert.equal(end.blackPot.ml, 500)
  assert.deepEqual(
    end.bays.甲位.cups
      .slice(2)
      .map((c) => [c.tea, c.milk, c.sugar, c.black, c.lid]),
    [
      [250, 130, 1, true, true],
      [250, 130, 2, true, true],
    ],
  )
  const paid = await p.evaluate(() => {
    step(32)
    return read()
  })
  console.log(paid.served, paid.ledger.flows.售茶)
  assert.equal(paid.served, 4)
  assert.equal(paid.ledger.flows.售茶, 3100)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
