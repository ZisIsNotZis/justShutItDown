import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { fresh } from '../../src/shop.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate(
    (s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    },
    { ...fresh(), opener: { left: 0, used: 0 } },
  )
  await p.reload()
  await enter()
  const first = await p.evaluate(() => {
    point(2.39, 0.495, 0.643)
    click()
    click(2)
    point(2.39, 0.72, 0.643)
    step(0.3)
    return read()
  })
  assert.equal(first.bagStock.left, 0)
  assert.deepEqual(
    first.hands.map((c) => c.count),
    [10, 10],
  )
  const hint = await p.locator('#tips').innerText()
  console.log(hint)
  assert.match(hint, /余 0 袋/)
  const last = await p.evaluate(() => {
    point(3.745, 0.194, 0.645)
    click()
    point(2.39, 0.72, 0.643)
    click()
    step(0.3)
    return read()
  })
  console.log(last.bagStock, last.hands, last.opener)
  assert.equal(last.opener.left, 10)
  assert.equal(last.hands[0], null)
  assert.ok(last.bagStock.eta > 0)
  const after = await p.evaluate(() => {
    step(18)
    click()
    step(0.4)
    return read()
  })
  assert.equal(after.hands[0].tool, '打包袋')
  assert.equal(after.bagStock.left, 9)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
