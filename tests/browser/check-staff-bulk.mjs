import assert from 'node:assert/strict'
import { act } from '../../src/shop.js'
import { earned, open } from '../../tools/sim/simulate-office.mjs'
const s = earned()
open(s)
for (let i = 3; i <= 7; i++) {
  act(s, '取杯', 0)
  Object.assign(s.hands[0], {
    tea: 300,
    hits: 4,
    fruit: true,
    until: s.time + 150,
  })
  act(s, '标签机', 0)
  act(s, i, 0)
}
act(s, '打包袋', 0)
act(s, '甲位', 0)
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s)
  await enter()
  const w = await p.evaluate(() => {
    point(1.4, 0.69, 0.607)
    click()
    point(1.4, 0.495, 0.622)
    click()
    click()
    point(1.4, 0.3, 0.622)
    click()
    point(3.75, 1.31)
    onmousemove({ movementX: -615, movementY: 0 })
    for (let i = 0; i < 80 && !read().staff?.hands[0]; i++) step(0.1)
    step(5.8)
    return read().staff
  })
  console.log(w)
  await p.screenshot({ path: 'staff-bulk.jpg' })
  assert.ok(w.hands.every((c) => c?.fruit))
  assert.equal(w.assignment, 2)
  await p.reload()
  await enter()
  assert.equal(
    await p.evaluate(() => {
      step(10)
      return read().staff.packed >= 2
    }),
    true,
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
