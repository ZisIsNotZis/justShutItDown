import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { act, fresh, tick } from '../../src/shop.js'
import { cubeLife } from '../../src/cup-ice.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  act(s, '冰斗', 1)
  act(s, '单格制冰机', 1)
  act(s, '单格制冰机', 1)
  tick(s, cubeLife - 7)
  act(s, '制冰机', 1)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const before = await p.evaluate(() => {
    step(0.25)
    return document.querySelector('#tips').innerText
  })
  console.log(before)
  assert.match(before, /冰碴/)
  await p.screenshot({ path: 'doser-thaw.jpg', quality: 94 })
  const after = await p.evaluate(() => {
    step(7)
    return document.querySelector('#tips').innerText
  })
  console.log(after)
  assert.match(after, /化成水/)
  const state = await p.evaluate(() => {
    point(1.1, 1.56, -0.14)
    onkeydown({ code: 'ShiftLeft' })
    click(2)
    onkeyup({ code: 'ShiftLeft' })
    return read()
  })
  assert.equal(state.hands[1].count, 2)
  assert.deepEqual(state.hands[1].iceAt, [null, null, 113, 113])
  assert.equal(state.ledger.wasteIce, 2)
  await p.screenshot({ path: 'doser-drained.jpg', quality: 94 })
  const hung = await p.evaluate(() => {
    click(2)
    return read()
  })
  assert.equal(hung.hands[1], null)
  assert.equal(hung.ledger.wasteIce, 4)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
