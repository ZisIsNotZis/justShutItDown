import { clearance } from '../../src/aisle.js'
import { act } from '../../src/shop.js'
import { handover } from '../../tools/mixed-sugar.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const syrup = process.argv.includes('--syrup')
  const auto = syrup || process.argv.includes('--carton')
  const initial = handover(true, !auto)
  act(initial, '计件器', 0)
  if (syrup) initial.syrup.left = 0
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, initial)
  await p.reload()
  await enter()
  const paired = process.argv.includes('--pair')
  const obstruct = process.argv.includes('--block')
  const started = await p.evaluate(
    ([paired, auto, obstruct]) => {
      if (paired) {
        point(1.4, 0.495, 0.622)
        for (let i = 0; i < 3; i++) click()
      }
      point(0.86, 1.88, -0.03)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.05)
      click(auto ? 2 : 0)
      onkeydown({ code: paired ? 'KeyA' : 'KeyD' })
      step(obstruct ? 0.66 : 0.79)
      onkeyup({ code: paired ? 'KeyA' : 'KeyD' })
      if (obstruct) {
        onkeydown({ code: 'KeyS' })
        step(0.19)
        onkeyup({ code: 'KeyS' })
      }
      onmousemove({
        movementX: (paired ? 1.27 : -0.75) / 0.002,
        movementY: 0.31 / 0.002,
      })
      step(paired ? 5.05 : 2.65)
      return read()
    },
    [paired, auto, obstruct],
  )
  if (syrup) {
    const bottle = await p.evaluate(() => {
      for (let i = 0; i < 80 && !read().staff.hands[0]?.tool; i++) step(0.05)
      step(0.23)
      return read().staff
    })
    console.log(bottle.task, bottle.x, bottle.z)
    assert.equal(bottle.hands[0]?.count, 20)
    assert.ok(bottle.hands[1]?.tea)
  } else if (auto) {
    assert.ok(started.staff.openCartons)
    assert.equal(started.staff.task, '开鲜奶')
  }
  if (paired) {
    assert.equal(started.staff.assignment, 3)
    assert.deepEqual(
      started.staff.hands.map((c) => c?.label.n),
      [4, 3],
    )
  }
  assert.ok(started.staff.dairy)
  await p.screenshot({
    path: syrup
      ? 'staff-syrup.jpg'
      : auto
        ? 'staff-carton.jpg'
        : paired
          ? 'staff-pair.jpg'
          : 'staff-dairy.jpg',
    quality: 89,
  })
  console.log(started.staff.task, started.staff.x, started.staff.z)
  if (paired) {
    const route = await p.evaluate(() => {
      let gap = Infinity
      for (let i = 0; i < 80; i++) {
        step(0.1)
        const { staff: w, stance: v } = read()
        gap = Math.min(gap, Math.hypot(w.x - v.x, w.z - v.z))
      }
      const { staff: w, stance } = read()
      return { gap, stance, task: w.task, served: w.served }
    })
    console.log(route)
    assert.ok(route.gap >= clearance - 1e-8)
    if (obstruct) {
      assert.equal(route.task, '借过一下！')
      assert.equal(route.served, 0)
    } else {
      assert.equal(route.served, 2)
    }
  }
  if (syrup) {
    const empty = await p.evaluate(() => {
      for (let i = 0; i < 40 && read().staff.hands[0]?.count; i++) step(0.05)
      step(0.23)
      return read().staff
    })
    assert.equal(empty.hands[0]?.count, 0)
    await p.screenshot({ path: 'staff-empty.jpg', quality: 89 })
  }
  const result = await p.evaluate(
    ([obstruct, syrup]) => {
      if (obstruct) {
        onkeydown({ code: 'KeyS' })
        step(0.56)
        onkeyup({ code: 'KeyS' })
      }
      if (syrup) {
        for (let i = 0; i < 200 && read().staff.served < 2; i++) step(0.1)
      } else step(13)
      return read()
    },
    [obstruct, syrup],
  )

  if (auto) {
    assert.equal(result.ledger.flows.鲜奶, -600)
    assert.equal(result.dairy.shelf.length, 2)
  }
  if (syrup) {
    assert.equal(result.syrup.full, 4)
    assert.equal(result.syrup.empty, 1)
  }
  console.log(
    '交付',
    result.staff.served,
    '杯，派工后模拟秒数',
    (result.time - initial.time - 0.05).toFixed(2),
  )
  assert.equal(result.staff.served, 2)
  assert.equal(result.kitchen.milk, 520)
  assert.equal(result.syrup.left, 17)
  const log = result.ledger.machineLog
  assert.deepEqual(log.rows.糖泵读签头, { touched: 2, sold: 2 })
  assert.deepEqual(log.bar.staff, {
    milk: 2,
    pumps: 3,
    scanned: 3,
    actions: auto && !paired ? 2 : 4,
  })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
