import { openShop } from './browser-fixture.mjs'
import { fresh } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 110
  s.ice.bin = 0
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const a = await p.evaluate(() => {
    point(1.1, 2.23, -0.045)
    click()
    step(0.05)
    const turn = (deltaY) =>
      window.dispatchEvent(new WheelEvent('wheel', { deltaY }))
    onkeydown({ code: 'ShiftLeft' })
    for (let i = 0; i < 10; i++) turn(-100)
    onkeyup({ code: 'ShiftLeft' })
    step(0.05)
    return read()
  })
  assert.equal(a.maker.left, 100)
  await p.screenshot({ path: 'ice-limit.jpg', quality: 94 })
  const b = await p.evaluate(() => {
    onkeydown({ code: 'ShiftLeft' })
    for (let i = 0; i < 9; i++)
      window.dispatchEvent(new WheelEvent('wheel', { deltaY: 100 }))
    onkeyup({ code: 'ShiftLeft' })
    for (let i = 0; i < 7; i++)
      window.dispatchEvent(new WheelEvent('wheel', { deltaY: 100 }))
    step(4.1)
    return read()
  })
  assert.equal(b.maker.left, 2)
  await p.reload()
  await enter()
  const c = await p.evaluate(() => {
    point(1.1, 2.23, 0.055)
    step(13)
    return read()
  })
  assert.equal(c.maker.left, 0)
  assert.equal(c.maker.on, false)
  assert.equal(c.ice.bin, 3)
  assert.equal(c.money, 21.97)
  await p.screenshot({ path: 'ice-done.jpg', quality: 94 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
