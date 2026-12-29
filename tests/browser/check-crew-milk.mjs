import { festivalMorning } from '../../tools/sim/simulate-festival.mjs'
import { startShift } from '../../tools/sim/simulate-sports.mjs'
import { act } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const s = festivalMorning()
for (const id of ['请备料员', '店员备瓜']) act(s, id, 0)
startShift(s)
s.stance = {
  x: -1.035,
  z: 2.04,
  yaw: -Math.PI + Math.atan2(1.24, 0.73),
  pitch: -Math.atan2(0.88, Math.hypot(1.24, 0.73)),
}
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const result = await p.evaluate(() => {
    step(0.1)
    const hint = document.querySelector('#tips').innerText
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    for (let i = 0; i < 65; i++) {
      step(0.05)
      const w = read().prepper
      if (w.target === '订奶' && w.progress === 2) break
    }
    return hint
  })
  assert.match(result, /派小禾订奶/)
  await p.screenshot({ path: 'milk-assigned.jpg', quality: 94 })
  const ordered = await p.evaluate(() => {
    step(6)
    const a = read()
    return [
      a.prepper.milkOrders,
      a.prepper.task,
      a.dairy.eta,
      a.ledger.caseOrders,
    ]
  })
  console.log(ordered)
  assert.equal(ordered[0], true)
  assert.equal(ordered[3].milk, 1000)
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    onkeydown({ code: 'ShiftLeft' })
    click(2)
    onkeyup({ code: 'ShiftLeft' })
    step(32)
    const a = read()
    return [
      a.prepper.milkOrders,
      a.prepper.milkShelved,
      a.ledger.caseOrders.milk,
    ]
  })
  console.log(end)
  assert.deepEqual(end, [false, 2, 1000])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
