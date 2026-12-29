import assert from 'node:assert/strict'
import { act } from '../../src/shop.js'
import { earned, open } from '../../tools/sim/simulate-office.mjs'
const forecast = process.argv.includes('--forecast')
const s = earned()
open(s)
for (let i = 3; i <= (forecast ? 3 : 7); i++) {
  act(s, '取杯', 0)
  Object.assign(s.hands[0], {
    tea: 300,
    hits: 4,
    fruit: true,
    until: s.time + 150,
  })
  act(s, '标签机', 0)
  act(s, i, 0)
}
act(s, '动线屏', 0)
act(s, '打包袋', 0)
act(s, '甲位', 0)
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s)
  await enter()
  const w = await p.evaluate((forecast) => {
    point(1.4, 0.69, 0.607)
    click()
    point(1.4, 0.495, 0.622)
    click()
    click()
    point(1.4, 0.3, 0.622)
    click()
    point(1.4, 0.115, 0.622)
    click(forecast ? 2 : 0)
    point(2.48, 1.3)
    onmousemove({ movementX: -770, movementY: 0 })
    for (let i = 0; i < 80 && !read().staff?.hands[0]; i++) step(0.1)
    step(2.1)
    return read().staff
  }, forecast)
  console.log(w)
  await p.screenshot({ path: forecast ? 'forecast-ice.jpg' : 'staff-ice.jpg' })
  assert.equal(w.hands[0]?.tool, '冰桶')
  assert.equal(w.assignment, 2)
  assert.equal(w.forecastIce, forecast)
  await p.reload()
  await enter()
  assert.equal(
    await p.evaluate(() => {
      point(-1.57, 2.12, -0.12)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(10)
      return read().staff.iceMoved === 12 && read().staff.packed >= 1
    }),
    true,
  )
  assert.equal(await p.evaluate(() => read().monitor.current.buckets), 1)
  if (!forecast) await p.screenshot({ path: 'ice-route.jpg' })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
