import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import { fresh, act } from '../../src/shop.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, errors, enter } = await openShop(browser)
  const state = fresh()
  act(state, '请店员', 0)
  Object.assign(state.staff, { x: 1.6, z: 1.54, next: 50 })
  state.stance = { x: 2.85, z: 1.54, yaw: Math.PI / 2, pitch: 0 }
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, state)
  await p.reload()
  await enter()
  const route = []
  for (let i = 0; i < 35; i++) {
    const hint = await p.evaluate(() => {
      step(0.02)
      return document.querySelector('#coach strong').innerText
    })
    const key = hint.match(/按 ([AWSD]) /)?.[1]
    if (!key) {
      console.log(hint)
      break
    }
    if (key !== 'W' && route.every((k) => k === 'W'))
      await p.screenshot({ path: 'pass-staff.jpg', quality: 93 })
    route.push(key)
    const s = await p.evaluate((k) => {
      const code = 'Key' + k
      onkeydown({ code })
      step(0.1)
      onkeyup({ code })
      return read()
    }, key)
    assert.ok(
      Math.hypot(s.stance.x - s.staff.x, s.stance.z - s.staff.z) >= 0.48999,
    )
  }
  console.log(route.join(''))
  assert.ok(route.some((k) => k !== 'W'))
  const result = await p.evaluate(() => {
    onkeydown({ code: 'KeyT' })
    onkeyup({ code: 'KeyT' })
    step(0.3)
    click()
    return read()
  })
  console.log(result.stance, result.staff.x, result.staff.z)
  assert.ok(result.boiler.on)
  await p.screenshot({ path: 'pass-boiler.jpg', quality: 93 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
