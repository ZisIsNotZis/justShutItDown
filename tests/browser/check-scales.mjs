import { openShop } from './browser-fixture.mjs'
import { career } from '../../tools/sim/simulate-career.mjs'
import { act, tick } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const { s } = career({ shifts: 3 })
  s.money = 138
  s.tea = 3000
  s.teaDate = 360
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 3)
  for (let i = 3; i < 8; i++) {
    s.hands[0] = { ...cup(), fruit: true, hits: 4, until: 240 }
    act(s, '标签机', 0)
    act(s, i, 0)
  }
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const loaded = await p.evaluate(() => {
    point(0.067, 0.695, 0.622)
    click()
    point(-0.405, 0.445, 0.594)
    click()
    point(-0.405, 0.265, 0.594)
    click()
    point(0.067, 0.695, 0.622)
    click()
    step(5.99)
    click()
    point(0.067, 0.33, 0.68)
    click()
    return read()
  })
  assert.ok(loaded.jug.scales, JSON.stringify(loaded.jug))
  assert.equal(loaded.money, 0)
  assert.ok(
    Math.abs(loaded.hands[0]?.tea - 1500) < 1e-6,
    JSON.stringify([loaded.hands, loaded.jug, loaded.time, errors]),
  )
  const partial = await p.evaluate(() => {
    point(-2.04, 1.06, 0.42)
    onkeydown({ code: 'KeyQ' })
    step(0.72)
    point(-1.72, 1.06, 0.42)
    step(1.55)
    point(-1.4, 1.06, 0.42)
    step(0.65)
    return read()
  })
  const amounts = (s) => s.slots.slice(3, 8).map((c) => Math.round(c.tea))
  assert.deepEqual(amounts(partial), [173, 300, 169, 0, 0])
  await p.screenshot({ path: 'scale-pour.jpg', quality: 93 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    point(-1.4, 1.06, 0.42)
    onkeydown({ code: 'KeyQ' })
    for (const x of [-1.4, -1.08, -0.76, -2.04]) {
      point(x, 1.06, 0.42)
      step(1.5)
    }
    onkeyup({ code: 'KeyQ' })
    point(-1.4, 1.01, 0.42)
    return read()
  })
  console.log(amounts(end), end.hands[0])
  assert.deepEqual(amounts(end), [300, 300, 300, 300, 300])
  assert.equal(end.hands[0].tea, 0)
  assert.equal(end.jug.clicks, 5)
  await p.screenshot({ path: 'scale-row.jpg', quality: 93 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
