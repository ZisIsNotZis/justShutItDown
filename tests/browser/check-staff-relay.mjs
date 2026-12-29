import { openShop, reloadShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 300
  s.ledger.opening = 30000
  for (const id of [
    '摇茶机',
    '装压盖',
    '改装封膜',
    '请店员',
    '请店员',
    '接单开关',
    '接单开关',
  ])
    act(s, id, 0)
  for (const head of ['左盖仓', '右盖仓']) {
    act(s, '压盖开关', 1)
    act(s, head, 1)
  }
  Object.assign(s.book.queue[0], {
    qty: 3,
    left: 3,
    drink: 'latte',
    ice: false,
    sugar: 1,
  })
  s.printer.roll = []
  for (const [index, pad] of [3, 4, 9].entries()) {
    s.hands[0] = {
      ...cup(),
      tea: 220,
      milk: 130,
      sugar: 1,
      until: 170,
      label: {
        id: 1,
        n: index + 1,
        qty: 3,
        drink: 'latte',
        ice: false,
        sugar: 1,
      },
    }
    act(s, pad, 0)
  }
  await reloadShop(p, s)
  await enter()
  const mode = await p.evaluate(() => {
    point(1.4, 0.495, 0.622)
    for (let i = 0; i < 4; i++) click()
    return read().staff.assignment
  })
  assert.equal(mode, 4)
  await p.screenshot({ path: 'relay-sign.jpg' })
  const carry = await p.evaluate(() => {
    point(1.4, 0.69, 0.607)
    click()
    point(0.41, 1.1)
    onkeydown({ code: 'KeyS' })
    step(0.4)
    onkeyup({ code: 'KeyS' })
    onmousemove({ movementX: 0.64 / 0.002, movementY: 0 })
    step(2.4)
    for (let i = 0; i < 70; i++) {
      step(0.1)
      if (read().staff.hands.every((c) => c?.label)) break
    }
    return read()
  })
  assert.ok(
    carry.staff.hands.every((c) => c?.label),
    JSON.stringify(carry.staff),
  )
  await p.reload()
  await enter()
  const press = await p.evaluate(() => {
    for (let i = 0; i < 80; i++) {
      step(0.1)
      if (read().shaker.jobs[12]?.film) break
    }
    return read()
  })
  assert.ok(press.shaker.jobs[12]?.film, JSON.stringify(press.staff))
  await p.screenshot({ path: 'staff-relay.jpg', quality: 94 })
  const done = await p.evaluate(() => {
    step(12)
    return read()
  })
  assert.equal(done.served, 2, JSON.stringify(done.staff))
  assert.equal(done.slots[9].label.n, 3)
  assert.equal(done.ledger.filmCups, 2)
  assert.equal(done.ledger.errors, 0)
  // The third cup is still on the owner's pad. Move it onto green and
  // watch the same shift finish it without using either stocked head.
  delete done.stance
  await reloadShop(p, done)
  await enter()
  const lone = await p.evaluate(() => {
    point(1.4, 0.495, 0.622)
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    point(1.08, 1.06, 0.42)
    step(0.25)
    click()
    point(0.36, 0.94)
    step(0.25)
    click()
    point(-1.3, 1.06, 0.42)
    step(16)
    return read()
  })
  assert.ok(lone.staff.nearTap)
  assert.equal(lone.staff.nearPickups, 1, JSON.stringify(lone.staff))
  assert.equal(lone.served, 3)
  assert.equal(lone.ledger.filmCups, 2)
  assert.equal(lone.ledger.errors, 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
