import { openShop } from './browser-fixture.mjs'
import { act, tick } from '../../src/shop.js'
import { career } from '../../tools/sim/simulate-career.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const { s } = career({ shifts: 5 })
  for (const id of ['请店员', '接单开关', '接单开关']) act(s, id, 0)
  tick(s, 1)
  act(s, '取杯', 1)
  act(s, '标签机', 1)
  Object.assign(s.hands[1], {
    fruit: true,
    tea: 300,
    hits: 4,
    until: s.time + 180,
  })
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const enabled = await p.evaluate(() => {
    point(1.4, 0.495, 0.622)
    onkeydown({ code: 'ShiftLeft' })
    click(0)
    onkeyup({ code: 'ShiftLeft' })
    step(0.2)
    return read().staff
  })
  assert.ok(enabled.nearTap)
  assert.ok(!enabled.assignment)
  await p.reload()
  await enter()
  const state = await p.evaluate(() => {
    point(0.36, 0.94)
    step(0.2)
    return [read().staff.nearTap, document.querySelector('#tips').innerText]
  })
  assert.ok(state[0])
  console.log(state[1])
  await p.screenshot({ path: 'near-tap.jpg', quality: 94 })
  const end = await p.evaluate(() => {
    click(2)
    step(0.2)
    point(-1.78, 1.1)
    step(12)
    return read()
  })
  assert.equal(end.staff.nearPickups, 1)
  assert.equal(end.staff.served, 1)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
