import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { doubleMorning } from '../../tools/sim/simulate-pearl-batch.mjs'
import { openShop } from './browser-fixture.mjs'
import { act, tick } from '../../src/shop.js'
import { finishPearls } from '../../src/simulate-prep.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = doubleMorning()
  act(s, '珍珠份量', 0)
  act(s, '珍珠锅', 0)
  for (let i = 0; i < 3; i++) {
    tick(s, 0.25)
    act(s, '珍珠锅', 0)
  }
  tick(s, 18)
  finishPearls(s)
  assert.equal(s.kitchen.pot.left, 3)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const plan = await p.evaluate(() => {
    point(3.33, 1.97, -0.21)
    click()
    point(2.5, 1.68, -0.29)
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.25)
    return document.querySelector('#receipt').textContent
  })
  assert.match(plan, /先煮半锅/)
  await p.screenshot({ path: 'pearl-batch-plan.jpg', quality: 94 })
  const state = await p.evaluate(() => {
    onkeyup({ code: 'Tab' })
    point(2.25, 1.525, 0.156)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.1)
    click()
    step(0.5)
    click()
    step(0.19)
    return read()
  })
  assert.ok(state.kitchen.tray.landing)
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(0.5)
    click()
    step(0.5)
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(1.62, 0.616, 0.25)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.1)
    click()
    point(1.62, 0.79, 0.29)
    click()
    point(1.62, 1.07, 0.216)
    click()
    for (let i = 0; i < 3; i++) {
      step(0.29)
      click()
    }
    point(1.62, 1.39, 0.216)
    step(0.2)
    return read()
  })
  assert.equal(end.kitchen.tray.left, 3)
  assert.equal(end.kitchen.pot.left, 6)
  assert.equal(end.kitchen.pot.stirs, 3)
  assert.equal(end.dry.count, 3)
  assert.deepEqual(errors, [])
  await p.screenshot({ path: 'pearl-batch-pot.jpg', quality: 94 })
} finally {
  await browser.close()
}
