import {
  doubleBooking,
  schoolAfterOverlap,
  schoolWater,
} from '../../tools/sim/simulate-school-water.mjs'
import { overlapMorning } from '../../tools/sim/simulate-overlap.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
    window.onpagehide = null
  }, overlapMorning().s)
  await p.reload()
  await enter()
  const plan = await p.evaluate(() => {
    point(-0.525, 1.105, -0.125)
    onkeydown(new KeyboardEvent('keydown', { code: 'ShiftLeft' }))
    click()
    onkeyup({ code: 'ShiftLeft' })
    return [read().boiler, document.querySelector('#tips').innerText]
  })
  console.log(plan)
  assert.equal(plan[0].limit, 19)
  await p.evaluate(() => {
    point(-0.525, 1.678, -0.135)
    click()
    step(3.2)
    point(-0.525, 1.105, -0.125)
    step(0.3)
    read()
  })
  await p.reload()
  await enter()
  const state = await p.evaluate(() => {
    point(-0.525, 1.105, -0.125)
    step(0.3)
    return read().boiler
  })
  console.log(state)
  assert.ok(state.on && state.limit === 19 && state.litres >= 1)
  await p.screenshot({ path: 'water-limit.jpg', quality: 94 })
  const resumed = await p.evaluate(() => {
    click()
    step(11)
    return read().boiler
  })
  assert.equal(resumed.limit, undefined)
  assert.equal(resumed.litres, 5)
  // Real seventh-day failure point from the previous shift. Leave the 97th
  // cup in its bag, only address the boiler, then return to the pot.
  const { shortage } = schoolWater(schoolAfterOverlap(), 0, 'extra')
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, shortage.state)
  await p.reload()
  await enter()
  const before = await p.evaluate(() => {
    point(-0.525, 1.105, -0.125)
    step(0.3)
    return [read().served, document.querySelector('#tips').innerText]
  })
  console.log(before)
  assert.equal(before[0], 96)
  assert.match(before[1], /Shift 左键补一升/)
  await p.screenshot({ path: 'school-refill.jpg', quality: 94 })
  const partial = await p.evaluate(() => {
    onkeydown(new KeyboardEvent('keydown', { code: 'ShiftLeft' }))
    click()
    click()
    onkeyup({ code: 'ShiftLeft' })
    step(0.8)
    return read().boiler
  })
  assert.equal(partial.limit, 49)
  assert.equal(partial.hold, false)
  await p.reload()
  await enter()
  const back = await p.evaluate(() => {
    step(6)
    return read()
  })
  assert.equal(back.boiler.litres, 2)
  assert.equal(back.boiler.hold, true)
  assert.equal(back.ledger.extraLitres, 1)
  assert.equal(back.ledger.water, 47)
  assert.ok(Math.abs(back.ledger.heating - 98) < 1e-6)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, shortage.state)
  await p.reload()
  await enter()
  const pot = await p.evaluate(() => {
    point(-0.525, 1.105, -0.125)
    onkeydown(new KeyboardEvent('keydown', { code: 'ShiftLeft' }))
    click(2)
    click(2)
    onkeyup({ code: 'ShiftLeft' })
    step(5)
    return read()
  })
  assert.equal(pot.boiler.litres, 3)
  assert.equal(pot.boiler.hold, true)
  assert.equal(pot.ledger.extraLitres, 2)
  let staged
  doubleBooking(schoolAfterOverlap(), 1.1, true, {
    onStaged(s) {
      staged ??= structuredClone(s)
    },
  })
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, staged)
  await p.reload()
  await enter()
  const reminders = await p.evaluate(() => {
    const text = () => document.querySelector('#info').innerText
    step(0.25)
    const start = text()
    step(11)
    return [start, text()]
  })
  console.log(reminders)
  assert.match(reminders[0], /秒后提珍珠/)
  assert.match(reminders[1], /空手回锅提篮/)
  await p.screenshot({ path: 'school-relay.jpg', quality: 94 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
