import { openShop, reloadShop } from './browser-fixture.mjs'
import { fresh } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.tea = 3000
  s.teaDate = 360
  s.money = 100
  for (let i = 3; i < 8; i++)
    s.slots[i] = { ...cup(), fruit: true, hits: 4, until: 240 }
  await reloadShop(p, s)
  await enter()
  const loaded = await p.evaluate(() => {
    step(0.01)
    point(0.067, 0.695, 0.622)
    click()
    point(-0.405, 0.445, 0.594)
    click()
    point(0.067, 0.695, 0.622)
    click()
    step(5.99)
    click()
    point(0.067, 0.33, 0.68)
    return read()
  })
  assert.equal(loaded.jug.setting, 300, JSON.stringify(loaded.jug))
  assert.equal(loaded.money, 30)
  await p.screenshot({ path: 'nozzle.jpg', quality: 92 })
  const half = await p.evaluate(() => {
    click()
    point(-2.04, 1.06, 0.42)
    onkeydown({ code: 'KeyQ' })
    step(1.7)
    const first = read()
    point(-1.72, 1.06, 0.42)
    step(0.25)
    const locked = read()
    click()
    step(0.615)
    return [locked, read(), first]
  })
  assert.ok(
    Math.abs(half[2].slots[3].tea - 300) < 1e-6,
    JSON.stringify(half[2].slots.slice(3, 8)),
  )
  assert.equal(half[2].hands[0].doseLeft, 0)
  assert.equal(half[0].slots[4].tea, 0)
  assert.ok(Math.abs(half[1].hands[0].doseLeft - 150) < 0.01)
  await p.evaluate(() => {
    onkeyup({ code: 'KeyQ' })
    step(0.1)
  })
  await p.screenshot({ path: 'nozzle-half.jpg', quality: 92 })
  await p.reload()
  await enter()
  const result = await p.evaluate(() => {
    step(0.01)
    point(-1.72, 1.06, 0.42)
    onkeydown({ code: 'KeyQ' })
    step(1.3)
    for (const x of [-1.4, -1.08, -0.76]) {
      point(x, 1.06, 0.42)
      click()
      step(1.6)
    }
    onkeyup({ code: 'KeyQ' })
    step(0.15)
    return read()
  })
  await p.screenshot({ path: 'nozzle-row.jpg', quality: 92 })
  const row = result.slots.slice(3, 8).map((x) => x.tea)
  console.log(row, result.jug.clicks, result.hands[0])
  assert.ok(row.every((n) => Math.abs(n - 300) < 1e-6))
  assert.equal(result.hands[0].tea, 0)
  assert.equal(result.jug.clicks, 5)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
