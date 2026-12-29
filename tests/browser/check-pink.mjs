import { ready } from '../../tools/pink-fixture.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = ready()
  s.hands[1] = { ...s.hands[0] }
  delete s.hands[1].label
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const result = await p.evaluate(() => {
    onkeydown({ code: 'KeyQ' })
    step(1.1)
    onkeyup({ code: 'KeyQ' })
    step(0.4)
    return read()
  })
  assert.equal(result.hands[0].shakes, 4)
  assert.equal(result.hands[1].shakes, undefined)
  await p.screenshot({ path: 'pink.jpg', quality: 89 })
  const flags = await p.evaluate(() => {
    point(0, 0.94)
    click()
    point(-0.465, 2.098, -0.16)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.02)
    click()
    const off = read().book.off
    click()
    return [off, read().book.off]
  })
  assert.deepEqual(flags, [
    { melon: true, pink: true },
    { melon: true, pink: false },
  ])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
