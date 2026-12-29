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
  for (const id of ['请备料员', '店员备瓜', '烧水机']) act(s, id, 0)
  startShift(s)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const first = await p.evaluate(() => {
    point(1.62, 0.792, 3.08 - 2.79)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    const hint = document.querySelector('#tips').innerText
    onkeydown(new KeyboardEvent('keydown', { code: 'ShiftLeft' }))
    click()
    onkeyup({ code: 'ShiftLeft' })
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(0.25, 1.26, 0.1)
    onmousemove({ movementX: 2.33 / 0.002, movementY: 0 })
    for (let i = 0; i < 100; i++) {
      step(0.05)
      const s = read(),
        pot = s.kitchen.pot
      if (pot.stirs === 2 && s.time - pot.last >= 0.06)
        return [hint, pot.stroke.seat, s.prepper.pots, s.dry.count]
    }
    return [hint, read().prepper.task, read().kitchen.pot]
  })
  console.log(first)
  assert.deepEqual(first.slice(1), ['prepper', 1, 2])
  await p.screenshot({ path: 'staff-pot.jpg', quality: 94 })
  await p.reload()
  await enter()
  const last = await p.evaluate(() => {
    step(27)
    const s = read(),
      p = s.kitchen.pot
    return [p.stage, p.stirs, p.folds, p.left, s.prepper.pots, s.dry.count]
  })
  console.log(last)
  assert.deepEqual(last, ['ready', 3, 2, 6, 1, 2])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
