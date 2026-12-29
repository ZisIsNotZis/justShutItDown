import { openShop } from './browser-fixture.mjs'
import { fresh } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, errors, enter } = await openShop(browser)
  const s = fresh()
  s.supply.eta = 0
  s.supply.crates = 2
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const stored = await p.evaluate(() => {
    point(-4.03, 1.06, 0.37)
    click()
    click(2)
    point(-3.82, 0.394, 3.08 - 2.94)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    click(2)
    return read()
  })
  assert.equal(
    stored.supply.spare,
    2,
    JSON.stringify([stored.hands, stored.supply]),
  )
  await p.screenshot({ path: 'spare.jpg', quality: 94 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    point(-3.82, 1.02, 3.08 - 2.98)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    const box = read().hands[0]?.tool
    click()
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(-3.82, 0.394, 3.08 - 2.94)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click(2)
    return { box, s: read() }
  })
  assert.equal(end.box, '瓜箱')
  assert.equal(end.s.supply.spare, 1)
  assert.equal(end.s.hands[1].washed, false)
  assert.equal(end.s.money, 20)
  assert.deepEqual(errors, [])
  console.log(end.s.supply, end.s.hands)
} finally {
  await browser.close()
}
