import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
const s = fresh()
s.book.locals = 10
act(s, '下架melon', 0)
act(s, '接单开关', 0)
tick(s, 26.6)
act(s, '接单开关', 0)
s.tea = 760
s.teaDate = 300
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s, null)
  await enter()
  const coach = p.locator('#coach')
  const start = await p.evaluate(() => {
    point(-1.78, 1.1)
    click()
    point(-2.7, 1.56, 0.594)
    click()
    point(0, 0.94)
    click()
    point(0, 1.41)
    click()
    step(5.49)
    click()
    point(0, 1.06)
    click()
    return read()
  })
  assert.ok(Math.abs(start.hands[0].tea - 440) < 1e-6)
  assert.match(await coach.innerText(), /右键另拿空杯/)
  await p.evaluate(() => {
    point(-1.78, 1.1)
    click(2)
    point(-0.36, 0.94)
    click(2)
    point(-0.36, 1.06)
    onkeydown({ code: 'ShiftLeft' })
    onkeydown({ code: 'KeyQ' })
    step(0.42)
  })
  assert.match(await coach.innerText(), /Shift \+ Q/)
  await p.screenshot({ path: 'save-tea.jpg', quality: 92 })
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(-0.36, 1.06)
    onkeydown({ code: 'ShiftLeft' })
    onkeydown({ code: 'KeyQ' })
    step(0.58)
  })
  assert.match(await coach.innerText(), /松开 Q.*380 ml/)
  const split = await p.evaluate(() => {
    onkeyup({ code: 'KeyQ' })
    onkeyup({ code: 'ShiftLeft' })
    point(1.72, 1.1)
    click()
    point(2.39, 0.712, 0.64)
    click(2)
    point(3.47, 1.002, 0.367)
    click(2)
    click()
    step(0.1)
    return read()
  })
  assert.ok(Math.abs(split.bays.甲位.cups[0].tea - 380) < 1e-6)
  assert.match(await coach.innerText(), /取回余茶 60 ml/)
  const staged = await p.evaluate(() => {
    point(-0.36, 1.06)
    click()
    point(-2.7, 1.56, 0.594)
    click()
    point(0, 0.94)
    click()
    point(0, 1.41)
    click()
    step(4.2)
    point(0, 1.06)
    click()
    point(1.72, 1.1)
    click()
    point(3.47, 1.002, 0.367)
    click()
    return read()
  })
  assert.deepEqual(
    staged.bays.甲位.cups.map((c) => [c.label.n, Math.round(c.tea), c.until]),
    [
      [1, 380, 300],
      [2, 380, 300],
    ],
  )
  assert.equal(staged.served, 0)
  const result = await p.evaluate(() => {
    point(3.47, 0.622, 0.65)
    click()
    click()
    point(3.47, 1.109, 0.347)
    click()
    const staged = read()
    step(
      Math.max(staged.time, staged.book.queue[0].riderAt) - staged.time + 3.2,
    )
    return read()
  })
  assert.equal(result.served, 2, JSON.stringify(result.bays))
  assert.equal(result.tea, 0)
  assert.equal(result.spill, 0)
  assert.equal(result.ledger.flows.杯材, -60)
  assert.equal(result.ledger.cupWaste, undefined)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
