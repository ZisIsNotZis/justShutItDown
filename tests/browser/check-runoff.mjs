import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fresh } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.tea = 3000
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const wet = await p.evaluate(() => {
    point(0, 1.407, 0.314)
    click()
    step(25)
    point(0, 0.58, 0.62)
    return read()
  })
  console.log(wet.spill, wet.clean.floorTea, wet.ledger.spilled)
  assert.equal(wet.spill, 450)
  await p.screenshot({ path: 'runoff.jpg', quality: 94 })
  const mid = await p.evaluate(() => {
    point(0, 1.407, 0.314)
    click()
    point(2.94, 0.23, 0.765)
    click(2)
    point(-0.27, 0.01, 1.02)
    onmousedown({ button: 2 })
    step(0.57)
    return read()
  })
  console.log(mid.hands, mid.clean.floorTea)
  assert.equal(mid.hands[1]?.ml, 600)
  await p.screenshot({ path: 'mop.jpg', quality: 94 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    const mop = () => {
      point(-0.27, 0.01, 1.02)
      onmousedown({ button: 2 })
      step(2)
      onmouseup()
    }
    mop()
    const first = read()
    point(2.94, 0.23, 0.765)
    click(2)
    click(2)
    mop()
    point(2.94, 0.23, 0.765)
    click(2)
    point(2.94, 1.066, 0.256)
    click(2)
    point(2.94, 0.6, 0.67)
    click()
    point(0, 1.407, 0.314)
    onmousedown({ button: 0 })
    step(0.8)
    onmouseup()
    point(2.94, 0.6, 0.67)
    click()
    point(4.04, 0.706, 0.625)
    click()
    return [first, read()]
  })
  const [first, last] = end
  assert.equal(first.hands[1].ml, 1200)
  assert.equal(last.clean.floorTea, 0)
  assert.equal(last.spill, 0)
  assert.equal(last.clean.hands[1], false)
  assert.equal(last.ledger.spilled, mid.ledger.spilled)
  assert.equal(last.phase, 'closed')
  assert.ok(
    Math.abs(last.history[0].floorTea + 450 - last.history[0].spilled) < 1e-6,
  )
  assert.match(last.history[0].quote, /地板/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
