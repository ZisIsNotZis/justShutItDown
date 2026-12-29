import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { act, fresh, tick } from '../../src/shop.js'
const s = fresh()
s.book.locals = 10
act(s, '下架melon', 0)
act(s, '接单开关', 0)
tick(s, 27)
act(s, '接单开关', 0)
s.tea = 1100
s.teaDate = s.time + 25
const forecast = process.argv.includes('--forecast')
if (forecast) {
  s.book.queue[0].riderAt = s.time
  s.teaDate = s.time + 12
}
s.boiler.on = true
s.boiler.litres = 2
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s)
  await enter()
  const start = await p.evaluate(() => {
    point(-1.78, 1.1)
    click()
    click(2)
    point(-2.7, 1.56, 0.594)
    click()
    click(2)
    point(0, 0.94)
    click()
    point(0, 1.41)
    step(1.5)
    return document.querySelector('#tips').innerText
  })
  console.log(start)
  assert.match(start, /骑手.*排茶/)
  if (forecast) assert.match(start, /主桶放茶和核袋/)
  await p.screenshot({ path: forecast ? 'tea-forecast.jpg' : 'drain.jpg' })
  const mid = await p.evaluate(() => {
    point(-0.219, 1.313, 0.1)
    click()
    const before = read().tea
    onmousedown({ button: 0 })
    step(0.7)
    onmouseup()
    step(0.5)
    return [before, read().tea]
  })
  console.log(mid)
  assert.equal(mid[0], 1100)
  assert.ok(mid[1] > 0 && mid[1] < 1100)
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(0.5)
    const restored = read().tea
    point(-0.219, 1.313, 0.1)
    onmousedown({ button: 0 })
    step(1.5)
    onmouseup()
    point(0.625, 1.078, 0.052)
    click()
    point(0, 1.585, 0.078)
    click()
    step(8.1)
    click()
    for (const b of [0, 2]) {
      if (b) {
        point(0, 0.94)
        click(b)
      }
      point(0, 1.41)
      click()
      step(4.74)
      click()
      point(0, 1.06)
      click(b)
      point(1.72, 1.1)
      click(b)
      if (!b) {
        // Set the first cup aside to free a hand for the valve.
        point(0.36, 0.94)
        click()
      }
    }
    point(0.36, 1.06)
    click()
    point(3.47, 1.002, 0.367)
    return [restored, read()]
  })
  assert.equal(end[0], mid[1])
  console.log(end[1].hands, end[1].tea, end[1].ledger.drained)
  assert.equal(Math.round(end[1].ledger.drained), 1100)
  assert.ok(end[1].hands.every((c) => c?.lid && Math.abs(c.tea - 380) < 0.01))
  const result = await p.evaluate(() => {
    point(0.36, 0.94)
    click()
    point(2.39, 0.72, 0.643)
    click()
    onkeydown({ code: 'KeyQ' })
    onkeyup({ code: 'KeyQ' })
    point(0.36, 1.06)
    click()
    point(3.47, 1.002, 0.367)
    click()
    point(3.47, 0.622, 0.65)
    click()
    click()
    point(3.47, 1.109, 0.347)
    click()
    step(23)
    return read()
  })
  assert.equal(result.served, 2)
  assert.equal(result.ledger.flows.售茶, 800)
  assert.deepEqual(errors, [])
  console.log('换茶后两杯核袋，实收 8 元')
} finally {
  await browser.close()
}
