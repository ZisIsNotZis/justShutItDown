import { openShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.slots[1] = { ...cup(), fruit: true, until: 180 }
  act(s, '取杯', 1)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const first = await p.evaluate(() => {
    point(-0.92, 1.44, 0.045)
    click()
    point(0, 1.06)
    click()
    step(0.035)
    return read()
  })
  assert.equal(first.slots[1].hits, 1)
  assert.equal(first.hands[0].stroke.id, 1)
  await p.screenshot({ path: 'strike.jpg', quality: 89 })
  const end = await p.evaluate(() => {
    step(0.42)
    onmousedown({ button: 0 })
    for (let i = 0; i < 55; i++) step(0.02)
    onmouseup()
    step(0.42)
    return read()
  })
  assert.equal(end.slots[1].hits, 4)
  assert.ok(end.time - end.hands[0].stroke.time > 0.4)
  assert.equal(end.hands[1].tea, 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
