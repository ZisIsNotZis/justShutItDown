import { openShop, reloadShop } from './browser-fixture.mjs'
import { earnBooking } from '../../tools/sim/simulate-regular.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const paired = process.argv.includes('--paired')
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  p.on('pageerror', (e) => console.error(e.message))
  await reloadShop(p, earnBooking(), null)
  await enter()
  await p.evaluate(() => {
    point(2.34, 1.68, -0.29)
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.02)
  })
  assert.match(await p.locator('#receipt').textContent(), /老秦.*鲜奶茶.*×4/)
  await p.screenshot({ path: 'booking.jpg' })
  const opened = await p.evaluate(() => {
    onkeyup({ code: 'Tab' })
    const turn = () => {
      onmousemove({ movementY: 0, movementX: Math.PI / 0.002 })
      step(0.01)
    }
    window.rearClick = (x, y = 1.07, z = 2.864, button = 0) => {
      point(x, y, 3.08 - z)
      turn()
      click(button)
      turn()
    }
    point(0.69, 0.69, 0.615)
    click()
    point(-0.525, 1.678, -0.135)
    click()
    rearClick(-2.64, 1.07, 2.915)
    point(1.1, 1.1)
    click()
    point(-1.52, 0.41, 3.08 - 2.746)
    turn()
    click()
    click(2)
    turn()
    point(0.86, 0.473, 3.08 - 2.715)
    turn()
    click()
    click(2)
    return read()
  })
  assert.equal(
    opened.dairy.shelf.length,
    2,
    JSON.stringify([opened.dairy, opened.hands]),
  )
  assert.equal(opened.money, 5.18)
  assert.equal(opened.ledger.flows.设备, -6800)
  await p.screenshot({ path: 'milk-stock.jpg' })
  const stocked = await p.evaluate(() => {
    onmousemove({ movementY: 0, movementX: Math.PI / 0.002 })
    step(3)
    point(0.625, 1.43, 0.052)
    click()
    point(0, 1.58)
    click()
    rearClick(0.86)
    step(8)
    point(0, 1.58)
    click()
    point(2.34, 1.68, -0.29)
    click()
    click()
    step(1)
    point(2.39, 0.72, 0.643)
    click()
    point(3.47, 1.002, 0.367)
    click()
    return read()
  })
  assert.equal(stocked.tea, 3000)
  assert.equal(stocked.ice.bin, 12)
  assert.ok(stocked.shaker && stocked.bays.甲位)
  assert.equal(stocked.printer.roll.length, 4)
  for (let pair = 0; pair < 2; pair++) {
    if (paired) {
      const numbers = await p.evaluate(() => {
        const space = () => {
          onkeydown({ code: 'Space' })
          onkeyup({ code: 'Space' })
          step(0.01)
        }
        point(-1.78, 1.18, 0.14)
        space()
        point(-2.7, 1.56, 0.594)
        space()
        return read().hands.map((c) => c?.label?.n)
      })
      assert.deepEqual(numbers, [pair * 2 + 1, pair * 2 + 2])
    }
    for (const x of [2.04, 1.72]) {
      const cup = await p.evaluate(
        ({ x, paired }) => {
          const hand = paired && x === 1.72 ? 1 : 0
          if (!paired) {
            point(-1.78, 1.1)
            click()
            point(-2.7, 1.56, 0.594)
            click()
          }
          point(0, 0.94)
          click(hand * 2)
          point(0, 1.41)
          click(hand * 2)
          step(2.74)
          click(hand * 2)
          point(0, 1.06)
          click(hand * 2)
          rearClick(0.86, undefined, undefined, hand * 2)
          rearClick(0.21, undefined, undefined, hand * 2)
          finishDose(hand)
          point(1.1, 1.1)
          click(hand * 2)
          point(1.72, 1.1)
          click(hand * 2)
          point(x, 0.94, 0.42)
          click(hand * 2)
          return read()
        },
        { x, paired },
      )
      assert.ok(
        cup.shaker.jobs[x === 2.04 ? 12 : 11],
        JSON.stringify([cup.hands, cup.slots.slice(11, 13)]),
      )
    }
    await p.evaluate(() => {
      step(1.1)
      point(1.72, 1.06, 0.42)
      click()
      point(2.04, 1.06, 0.42)
      click(2)
      point(3.47, 1.002, 0.367)
      click()
      click(2)
    })
  }
  const ready = await p.evaluate(() => read())
  assert.equal(
    ready.bays.甲位?.cups.length,
    4,
    JSON.stringify([ready.time, ready.hands, ready.book.queue]),
  )
  const guest = ready.book.queue[0]
  console.log('提前放稳', guest.pickupAt - ready.time)
  assert.ok(ready.time < guest.pickupAt)
  assert.equal(ready.served, 0)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(3.75, 1.61, -0.49)
    const s = read()
    step(s.book.queue[0].pickupAt - s.time - 2.4)
  })
  await p.screenshot({ path: 'booking-near.jpg', quality: 94 })
  await p.reload()
  await enter()
  const checking = await p.evaluate(() => {
    point(3.75, 1.61, -0.49)
    const s = read()
    step(s.book.queue[0].pickupAt - s.time + 1)
    return read()
  })
  assert.equal(checking.bays.甲位.cups.length, 4)
  assert.equal(checking.served, 0)
  await p.screenshot({ path: 'booking-pickup.jpg' })
  const result = await p.evaluate(() => {
    step(2.31)
    return read()
  })
  assert.equal(result.money, 36.33)
  assert.equal(result.dairy.shelf.length, 1)
  assert.equal(result.served, 4)
  assert.equal(result.shaker.finished, 4)
  assert.equal(result.ledger.flows.售茶, 3600)
  assert.equal(result.book.reviews[0].wait, 3)
  await p.screenshot({ path: 'booking-pass.jpg', quality: 94 })
  await p.evaluate(() => step(0.39))
  await p.screenshot({ path: 'booking-away.jpg', quality: 94 })
  assert.equal(result.book.departures.at(-1).bay, '甲位')
  await p.reload()
  await enter()
  const after = await p.evaluate(() => {
    step(0.05)
    return read()
  })
  assert.equal(after.money, result.money)
  assert.equal(after.served, 4)
  assert.ok(!after.bays.甲位)
  assert.deepEqual(errors, [])
  console.log('真实预订取走', result.money, result.book.reviews[0])
} finally {
  await browser.close()
}
