import { fresh } from '../../src/shop.js'
import { prepareFive } from '../../src/simulate-prep.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  prepareFive(s)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    window.onpagehide = null
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const first = await p.evaluate(() => {
    point(-2.775, 0.63, 3.08 - 2.892)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.2)
    const hint = () => document.querySelector('#tips').innerText
    const before = hint()
    onkeydown(new KeyboardEvent('keydown', { code: 'ShiftLeft' }))
    click(2)
    onkeyup({ code: 'ShiftLeft' })
    const held = read().hands[1]
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(-2.4, 1.285, 0.272)
    step(0.3)
    const after = hint()
    click(2)
    step(0.5)
    const s = read()
    return {
      before,
      held,
      after,
      tips: hint(),
      until: s.prep.coldUntil,
      dates: s.fruitDates,
      ice: s.ice,
    }
  })
  console.log(first)
  assert.equal(first.held?.count, 4)
  assert.equal(first.ice.bin, 12)
  assert.match(first.tips, /隔层保冷/)
  await p.reload()
  await enter()
  const saved = await p.evaluate(() => {
    step(3)
    return read()
  })
  assert.equal(saved.prep.coldUntil, first.until)
  assert.ok(saved.fruitDates[0] >= first.dates[0] + 1.49)
  assert.equal(saved.ledger.fruitIce, 4)
  assert.deepEqual(errors, [])
  await p.screenshot({ path: 'fruit-cooling.jpg', quality: 94 })
} finally {
  await browser.close()
}
