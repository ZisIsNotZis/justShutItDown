import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  for (const h of [0, 1]) act(s, '取杯', h)
  Object.assign(s.hands[1], { tea: 280, fruit: true, hits: 4, stale: true })
  await p.evaluate(s => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const rack = await p.evaluate(() => {
    point(-1.78, 1.1)
    click()
    step(0.075)
    return read()
  })
  assert.equal(rack.cupStock, 1)
  assert.equal(rack.hands[0], null)
  await p.screenshot({ path: 'rack-return.jpg', quality: 92 })
  const drop = await p.evaluate(() => {
    point(-3.97, 0.48, 0.558)
    click(2)
    step(0.145)
    return read()
  })
  assert.equal(drop.hands[1], null)
  assert.equal(drop.ledger.cupWaste.filled, 1)
  await p.screenshot({ path: 'single-return.jpg', quality: 92 })
  const next = await p.evaluate(() => {
    step(0.28)
    point(-1.78, 1.1)
    click()
    step(0.25)
    return read()
  })
  assert.equal(next.money, s.money)
  assert.equal(next.cupStock, 0)
  assert.deepEqual(next.hands[0], s.hands[0])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
