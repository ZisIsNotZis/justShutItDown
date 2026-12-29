import { crewOrder } from '../../tools/stand-crew.mjs'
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
  const s = crewOrder()
  act(s, '接杯区域', 1)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const w = await p.evaluate(() => {
    point(1.54, 1.08, 0.39)
    onmousemove({ movementX: 0.59 / 0.002, movementY: 0 })
    for (let j = 0; j < 120; j++) {
      step(0.08)
      const w = read().staff
      if (w.target === '封杯' && w.progress === 2) return w
    }
    return read().staff
  })
  console.log(w.x, w.z, w.task)
  await p.screenshot({ path: 'side-lid.jpg', quality: 92 })
  assert.equal(w.task, '封杯')
  assert.equal(w.x, 2.11)
  const end = await p.evaluate(() => {
    // Walk backward as the worker reaches. The central spot becomes
    // available, but abandoning a safe side reach would delay this lid.
    onkeydown({ code: 'KeyS' })
    step(0.13)
    onkeyup({ code: 'KeyS' })
    const after = read().staff
    step(5)
    return { ...read(), after }
  })
  assert.equal(end.after.hands[1]?.lid, true)
  assert.equal(end.staff.served, 1)
  assert.equal(end.ledger.flows.售茶, 1400)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
