import { openShop, reloadShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { heatWater } from '../../src/simulate-prep.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 60
  heatWater(s)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  tick(s, 8)
  act(s, '泡茶', 0)
  for (let i = 3; i < 8; i++)
    s.slots[i] = { ...cup(), fruit: true, hits: 4, until: 200 }
  await reloadShop(p, s)
  await enter()
  const filled = await p.evaluate(() => {
    step(0.01)
    point(0.067, 0.695, 0.622)
    click()
    click()
    step(5.99)
    click()
    point(0.067, 0.33, 0.68)
    return read()
  })
  assert.ok(
    Math.abs(filled.jug?.dock?.tea - 1500) < 1e-6,
    JSON.stringify(filled.jug),
  )
  await p.screenshot({ path: 'jug-fill.jpg' })
  const half = await p.evaluate(() => {
    click()
    point(-2.04, 1.06, 0.42)
    onkeydown({ code: 'KeyQ' })
    step(1)
    onkeydown({ code: 'ShiftLeft' })
    step(0.5)
    const fine = read()
    if (Math.abs(fine.slots[3].tea - 270) > 1e-6) throw Error('细倒失准')
    step(0.5)
    onkeyup({ code: 'ShiftLeft' })
    onkeyup({ code: 'KeyQ' })
    point(-1.72, 1.06, 0.42)
    onkeydown({ code: 'KeyQ' })
    step(0.625)
    return read()
  })
  assert.ok(
    Math.abs(half.hands[0]?.tea - 1050) < 1e-6,
    JSON.stringify([half.hands, half.slots.slice(3, 5)]),
  )
  await p.screenshot({ path: 'jug-pour.jpg' })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    for (const x of [-1.72, -1.4, -1.08, -0.76]) {
      point(x, 1.06, 0.42)
      onkeydown({ code: 'KeyQ' })
      step(x === -1.72 ? 0.625 : 1.25)
      onkeyup({ code: 'KeyQ' })
    }
    point(0.067, 0.33, 0.68)
    click()
    click(2)
    return read()
  })
  const row = end.slots.slice(3, 8).map((c) => c.tea)
  console.log('五杯分茶', row, '余茶', end.tea, '洒茶', end.spill)
  assert.ok(row.every((n) => Math.abs(n - 300) < 1e-6))
  assert.equal(end.hands[1]?.tea, 0)
  assert.ok(end.spill < 1e-6)
  const mid = await p.evaluate(() => {
    point(2.94, 1.066, 0.256)
    click(2)
    step(1.5)
    return read().jug
  })
  assert.ok(mid.wash > 0.4 && mid.wash < 1.2 && !mid.sink)
  await p.screenshot({ path: 'jug-wash.jpg', quality: 92 })
  const clean = await p.evaluate(() => {
    step(1)

    point(2.94, 1.34, 0.066)
    click()
    point(0.067, 0.33, 0.68)
    click()
    return read()
  })
  assert.equal(clean.jug.dock?.tea, 0, JSON.stringify([clean.hands, clean.jug]))
  assert.equal(clean.jug.dock.until, undefined)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
