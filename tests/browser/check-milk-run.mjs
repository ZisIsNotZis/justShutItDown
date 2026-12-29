import { fresh, act, tick } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const state = fresh()
state.money = 60
state.dairy.shelf = []
act(state, '请备料员', 0)
act(state, '订奶', 0)
tick(state, 24.1)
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
  }, state)
  await p.reload()
  await enter()
  const first = await p.evaluate(() => {
    point(-3.55, 0.749, 0.607)
    step(0.05)
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    return [document.querySelector('#tips').innerText, read().prepper]
  })
  console.log(first)
  assert.ok(first[1].milkDuty)
  const moving = await p.evaluate(() => {
    point(0.7, 1.26, 0.1)
    onmousemove({ movementX: (Math.PI + 1.13) / 0.002, movementY: 0 })
    for (let i = 0; i < 30; i++) {
      step(0.1)
      if (read().prepper.hands.every((c) => c?.tool === '奶盒')) break
    }
    step(0.24)
    return read()
  })
  assert.equal(moving.dairy.dock.length, 0)
  assert.equal(moving.dairy.shelf.length, 0)
  assert.ok(moving.prepper.hands.every((c) => c?.tool === '奶盒'))
  await p.screenshot({ path: 'milk-run.jpg', quality: 94 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(6)
    return read()
  })
  assert.equal(end.prepper.milkShelved, 2)
  assert.equal(end.dairy.shelf.length, 2)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
