import { openShop } from './browser-fixture.mjs'
import { festivalMorning, runFestival } from '../../tools/sim/simulate-festival.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
let saved
runFestival(festivalMorning(), true, 0, false, 'manual', {
  hand: true,
  drain: true,
  observe(s) {
    saved = structuredClone(s)
  },
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, saved)
  await p.reload()
  await enter()
  const mid = await p.evaluate(() => {
    point(1.4, 0.69, 0.607)
    click()
    point(1.4, 0.3, 0.622)
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    point(1.12, 1.23, 0.36)
    onmousemove({ movementX: 650, movementY: 0 })
    for (let i = 0; i < 60; i++) {
      step(0.06)
      const s = read()
      if (s.staff?.hands[1]?.cups && s.staff.walking && s.staff.x < 3.26)
        return s
    }
    return read()
  })
  console.log(mid.staff, await p.locator('#tips').innerText())
  assert.equal(mid.staff.hands[1]?.cups.length, 3)
  assert.equal(mid.bays.甲位, null)
  assert.equal(mid.served, 88)
  await p.screenshot({ path: 'staff-rush.jpg', quality: 94 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(4)
    return read()
  })
  console.log(end.served, end.ledger.rushCups, end.staff.task)
  assert.equal(end.served, 91)
  assert.equal(end.ledger.rushBags, 1)
  assert.equal(end.ledger.rushCups, 3)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
