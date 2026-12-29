import { department } from '../../tools/meeting-fixture.mjs'
import { open } from '../../tools/sim/simulate-office.mjs'
import { act } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = department()
  const load = async () => {
    await p.evaluate((s) => {
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, s)
    await p.reload()
    await enter()
  }
  await load()
  await p.evaluate(() => point(2.34, 2.37, -0.18))
  await p.screenshot({ path: 'meeting-offer.jpg', quality: 94 })
  act(s, '制冰机', 0)
  act(s, '加冰', 0)
  open(s)
  for (let i = 12; i >= 8; i--) {
    act(s, '取杯', 0)
    act(s, '标签机', 0)
    Object.assign(s.hands[0], {
      fruit: true,
      hits: 4,
      tea: 300,
      until: s.time + 130,
    })
    act(s, i, 0)
  }
  await load()
  const row = await p.evaluate(() => {
    point(1.1, 1.56, -0.14)
    click()
    point(1.1, 1.386, 0.272)
    click()
    point(1.72, 1.36, -0.125)
    click(2)
    point(2.04, 1.06, 0.42)
    onmousedown({ button: 0 })
    onmousedown({ button: 2 })
    step(0.02)
    point(1.08, 1.06, 0.42)
    onmouseup({ button: 0 })
    point(0.76, 1.06, 0.42)
    onmouseup()
    step(0.25)
    return read()
  })
  console.log(
    row.slots.slice(8, 13).map((c) => [c.label.n, c.ice, c.lid]),
    row.hands,
  )
  assert.deepEqual(
    row.slots.slice(8, 13).map((c) => [!!c.ice, !!c.lid]),
    [[false, true], ...Array(4).fill([true, true])],
  )
  await p.evaluate(() => {
    point(1.1, 1.56, -0.14)
    click()
    point(1.39, 0.87, 0.42)
    onkeydown({ code: 'KeyW' })
    step(0.22)
    onkeyup({ code: 'KeyW' })
    step(0.28)
  })
  await p.screenshot({ path: 'meeting-lids.jpg', quality: 94 })
  const end = await p.evaluate(() => {
    onkeydown({ code: 'KeyS' })
    step(0.22)
    onkeyup({ code: 'KeyS' })
    point(2.39, 0.72, 0.643)
    click()
    point(2.04, 1.06, 0.42)
    onmousedown({ button: 0 })
    point(1.08, 1.06, 0.42)
    onmouseup()
    point(2.34, 1.1)
    click()
    point(0.76, 1.06, 0.42)
    click()
    point(3.67, 1.48, -0.495)
    click()
    step(0.35)
    return read()
  })
  console.log(
    end.served,
    end.ledger.reply,
    end.hands.map((c) => c?.tool),
  )
  assert.deepEqual(end.hands, [null, null])
  assert.equal(end.ice.bin, 8)
  assert.equal(end.ledger.groups[4].bags, 1)
  assert.deepEqual(end.ledger.groups[4].last.numbers, [5])
  assert.equal(end.served, 5)
  assert.equal(end.ledger.flows.售茶, 3500)
  assert.equal(end.book.office.qty, 30)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
