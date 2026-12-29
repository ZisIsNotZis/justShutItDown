import { openShop } from './browser-fixture.mjs'
import { openingShop, act, tick } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = openingShop(12)
  s.money = 100
  s.ledger.opening = 10000
  act(s, '订奶', 0)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const a = await p.evaluate(() => {
    point(3.33, 1.97, -0.21)
    click()
    point(3.33, 1.46, -0.21)
    click()
    point(2.5, 1.68, -0.29)
    step(1)
    return read()
  })
  await p.screenshot({ path: 'rack.jpg', quality: 94 })
  assert.equal(a.prepPage, 'rack')
  assert.equal(a.money, 50)
  await p.reload()
  await enter()
  const b = await p.evaluate(() => {
    step(25)
    return read()
  })
  assert.equal(b.prepPage, 'rack')
  assert.equal(b.dairy.dock.length, 2)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
