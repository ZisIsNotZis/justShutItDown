import { openShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, errors } = await openShop(browser)
  const a = await p.evaluate(() => {
    receiveOpening()
    point(-3.64, 2.23, -0.21)
    click()
    step(18.1)
    point(-3.82, 1.25, -0.13)
    onmousemove({ movementY: 0, movementX: Math.PI / 0.002 })
    step(0.05)
    return read()
  })
  assert.equal(a.supply.crates, 3)
  assert.equal(a.money, 6)
  await p.screenshot({ path: 'crates.jpg' })
  const b = await p.evaluate(() => {
    click()
    return read()
  })
  assert.equal(b.supply.crates, 2)
  assert.equal(b.hands[0].tool, '瓜箱')
  const c = await p.evaluate(() => {
    click()
    return read()
  })
  assert.equal(c.supply.crates, 3)
  assert.deepEqual(errors, [])
  console.log(c.supply)
} finally {
  await browser.close()
}
