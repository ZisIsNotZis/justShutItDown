import { openShop } from './browser-fixture.mjs'
import { fresh } from '../../src/shop.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 100
  s.ledger.opening = 10000
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const first = await p.evaluate(() => {
    point(-2.545, 1.606, 3.08 - 3.015)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    return read()
  })
  assert.equal(first.iceBank, true)
  assert.equal(first.money, 58)
  assert.equal(first.ice.reserve, 24)
  const closed = await p.evaluate(() => {
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    step(0.05)
    point(4.04, 0.75, 0.6)
    click()
    return read()
  })
  assert.equal(closed.phase, 'closed')
  assert.equal(closed.ledger.bankIce, 12)
  await p.reload()
  await enter()
  await p.keyboard.press('Enter')
  const next = await p.evaluate(() => {
    step(0.1)
    point(-2.545, 1.606, 3.08 - 3.015)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.1)
    return read()
  })
  assert.equal(next.day, 2)
  assert.equal(next.ice.reserve, 36)
  assert.equal(next.money, closed.money)
  await p.screenshot({ path: 'ice-bank.jpg' })
  const bucket = await p.evaluate(() => {
    point(-2.545, 1.427, 3.08 - 3.306)
    click()
    return read()
  })
  assert.equal(bucket.hands[0]?.count, 12)
  assert.equal(bucket.ice.reserve, 24)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
