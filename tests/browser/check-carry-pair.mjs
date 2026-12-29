import { crossStart } from '../../tools/stand-crew.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = crossStart(22, 12, true)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const w = await p.evaluate(() => {
    point(1.3, 1.3, 0.9)
    onmousemove({ movementX: 0.78 / 0.002, movementY: 0 })
    for (let j = 0; j < 120; j++) {
      step(0.08)
      const w = read().staff
      if (w.tucked && w.hands.every((c) => c?.label)) return w
    }
    return read().staff
  })
  console.log(w.x, w.z, w.task)
  await p.screenshot({ path: 'carry-pair.jpg', quality: 92 })
  assert.ok(w.tucked)
  assert.deepEqual(
    w.hands.map((c) => c.label.n),
    [1, 2],
  )
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(16)
    return read()
  })
  assert.equal(end.staff.packed, 2)
  assert.equal(end.ledger.flows.售茶, 2400)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
