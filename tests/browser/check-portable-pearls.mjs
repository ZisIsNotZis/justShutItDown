import { openShop } from './browser-fixture.mjs'
import { fresh } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const s = fresh()
  s.kitchen.pot = { stage: 'ready', end: 0, left: 3 }
  for (let i = 8; i <= 10; i++) s.slots[i] = cup()
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    window.onpagehide = null
  }, s)
  await p.reload()
  await enter()
  const during = await p.evaluate(() => {
    const turn = () => onmousemove({ movementY: 0, movementX: Math.PI / 0.002 })
    step(0.01)
    point(2.25, 1.525, 3.08 - 2.924)
    turn()
    step(0.01)
    onmousedown({ button: 0 })
    step(1.6)
    onmouseup()
    point(2.25, 1.76, 3.08 - 2.924)
    click()
    turn()
    point(0.76, 1.06, 0.42)
    onmousedown({ button: 0 })
    step(0.65)
    point(1.08, 1.06, 0.42)
    step(0.42)
    return read()
  })
  await p.screenshot({ path: 'tray-sweep.jpg' })
  assert.ok(
    during.hands[1]?.drop,
    JSON.stringify([
      during.hands,
      during.kitchen.tray,
      during.slots.slice(8, 13),
    ]),
  )
  await p.reload()
  await enter()
  const done = await p.evaluate(() => {
    step(0.65)
    point(1.4, 1.06, 0.42)
    click()
    step(0.65)
    return read()
  })
  assert.deepEqual(
    done.slots.slice(8, 11).map((c) => c.pearls),
    [1, 1, 1],
  )
  assert.equal(done.kitchen.tray.left, 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
