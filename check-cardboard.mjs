import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const start = await p.evaluate(() => {
    receiveOpening()
    point(-2.98, 0.85, 0.383)
    onmousemove({ movementX: -Math.PI / 2 / 0.002, movementY: 0 })
    step(0.1)
    return read()
  })
  assert.equal(start.supply.flats, 1)
  await p.screenshot({ path: 'paper-rack.jpg', quality: 92 })
  const held = await p.evaluate(() => {
    click(2)
    return read()
  })
  assert.equal(held.hands[1]?.tool, '纸板捆')
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    point(-3.82, 0.69, 3.08 - 2.96)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click(2)
    return read()
  })
  assert.equal(end.ledger.flows['纸板回收'], 20)
  assert.equal(end.hands[1], null)
  assert.equal(end.clean.hands[1], true)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
