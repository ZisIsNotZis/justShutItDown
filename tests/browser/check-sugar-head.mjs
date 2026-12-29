import { pair } from '../../tools/mixed-sugar.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, pair(false))
  await p.reload()
  await enter()
  const installed = await p.evaluate(() => {
    point(-0.36, 0.94)
    click()
    point(0.21, 1.88, -0.03)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    return read()
  })
  assert.ok(installed.syrup.reader)
  assert.equal(installed.money, 5.4)
  await p.reload()
  await enter()
  const result = await p.evaluate(() => {
    point(-0.36, 0.94)
    click()
    point(0.21, 1.88, -0.03)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    step(0.4)
    click(2)
    finishDose(1)
    return read()
  })
  await p.screenshot({
    path: process.argv.includes('--grip') ? 'grip.jpg' : 'sugar-head.jpg',
    quality: 89,
  })
  assert.deepEqual(
    result.hands.map((c) => c.sugar),
    [1, 2],
  )
  assert.equal(result.syrup.left, 17)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
