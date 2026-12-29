import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { overnight } from '../../tools/scrap-fixture.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    window.onpagehide = null
    localStorage.coach = 'off'
  }, overnight())
  await p.reload()
  await enter()
  const dispatch = await p.evaluate(() => {
    point(-3.97, 0.51, 0.558)
    step(0.2)
    const hint = document.querySelector('#tips').innerText
    onkeydown(new KeyboardEvent('keydown', { code: 'ShiftLeft' }))
    click()
    onkeyup({ code: 'ShiftLeft' })
    const active = read().staff.clearCups
    point(-2.51, 1.15, 0.27)
    onmousemove({ movementX: -1.15 / 0.002, movementY: 0.18 / 0.002 })
    for (let i = 0; i < 80 && !read().staff.hands.every(Boolean); i++) step(0.1)
    return { hint, active, w: read().staff.hands.map((c) => c?.stale) }
  })
  console.log(dispatch)
  assert.ok(dispatch.active)
  assert.deepEqual(dispatch.w, [true, true])
  await p.reload()
  await enter()
  const reached = await p.evaluate(() => {
    for (let i = 0; i < 100; i++) {
      const w = read().staff
      if (w.task === '倒废杯' && w.progress === 2) {
        step(Math.max(0, w.next - read().time - 0.006))
        return true
      }
      step(0.05)
    }
  })
  assert.ok(reached)
  await p.screenshot({ path: 'staff-scrap.jpg', quality: 94 })
  const result = await p.evaluate(() => {
    for (let i = 0; i < 320; i++) {
      step(0.1)
      const s = read()
      if (s.ledger.staffDiscarded === 4 && !s.staff.dirty.some(Boolean))
        return {
          waste: s.ledger.cupWaste,
          n: s.ledger.handRinses,
          free: s.slots.filter(Boolean).length,
        }
    }
    return { worker: read().staff }
  })
  console.log(result)
  assert.equal(result.waste.groups.隔夜.count, 4)
  assert.equal(result.n, 2)
  assert.equal(result.free, 1)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
