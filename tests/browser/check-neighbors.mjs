import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { neighbors } from '../../tools/sim/simulate-neighbors.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, neighbors())
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(2.34, 1.68, -0.29)
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.1)
  })
  const receipt = await p.locator('#receipt').innerText()
  for (const text of [
    '1杯 → 1杯 → 2杯 → 4杯 → 12杯',
    '1杯 → 1杯 → 1杯 → 5杯 → 30杯',
    '运动会',
    '100 杯',
  ])
    assert.ok(receipt.includes(text), receipt)
  await p.screenshot({ path: 'neighbors.jpg', quality: 94 })
  const queue = await p.evaluate(() => {
    onkeyup({ code: 'Tab' })
    step(0.1)
    click()
    return read().book.queue
  })
  assert.deepEqual(
    queue.map((o) => o.qty),
    [24, 100],
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
