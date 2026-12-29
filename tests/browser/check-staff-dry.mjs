import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { sportsMorning, startShift } from '../../tools/sim/simulate-sports.mjs'
import { act } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = sportsMorning()
  for (const id of ['请备料员', '店员备瓜']) act(s, id, 0)
  s.dry.count = s.dry.consigned = 2
  startShift(s)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const first = await p.evaluate(() => {
    point(2.25, 0.18, 3.08 - 2.64)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    const hint = document.querySelector('#tips').innerText
    onkeydown(new KeyboardEvent('keydown', { code: 'ShiftLeft' }))
    click()
    onkeyup({ code: 'ShiftLeft' })
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(0, 1.05, 0.2)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    for (let i = 0; i < 330; i++) {
      step(0.1)
      const w = read().prepper
      if (w.hands[0]?.tool === '干珠盒' && w.x > -0.6)
        return [hint, w.hands[0].count, read().ledger.caseOrders.dry]
    }
    return [hint, read().prepper.task, read().dry]
  })
  console.log(first)
  assert.deepEqual(first.slice(1), [4, 500])
  await p.screenshot({ path: 'staff-dry.jpg', quality: 94 })
  await p.reload()
  await enter()
  const last = await p.evaluate(() => {
    step(6)
    const s = read()
    return [
      s.dry.count,
      s.prepper.dryShelved,
      s.ledger.caseOrders.dry,
      s.prepper.hands[0],
    ]
  })
  console.log(last)
  assert.deepEqual(last, [6, 4, 1000, null])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
