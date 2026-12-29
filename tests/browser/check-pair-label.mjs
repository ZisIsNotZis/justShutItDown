import { fresh, act, tick } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.book.visits = 3
  act(s, '接单开关', 0)
  tick(s, 17)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => point(-1.78, 1.18, 0.14))
  await p.keyboard.press('Space')
  await p.evaluate(() => {
    step(0.45)
    point(-2.7, 1.56, 0.594)
    step(0.35)
  })
  const hint = await p.locator('#tips').innerText()
  console.log(hint)
  assert.match(hint, /空格双贴/)
  await p.keyboard.press('Space')
  await p.evaluate(() => step(0.21))
  await p.screenshot({ path: '/tmp/pair-label.jpg' })
  await p.reload()
  await enter()
  const result = await p.evaluate(() => {
    step(0.55)
    return read()
  })
  assert.deepEqual(
    result.hands.map((c) => c.label.n),
    [1, 2],
  )
  assert.equal(result.printer.roll.length, 3)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
