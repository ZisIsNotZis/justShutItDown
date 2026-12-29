import { earned } from '../../tools/sim/simulate-office.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { tick, restore } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, earned(3))
  await enter()
  const a = await p.evaluate(() => {
    point(1.4, 0.69, 0.607)
    click()
    point(2.34, 1.68, -0.29)
    click()
    click()
    point(2.34, 2.155, -0.18)
    click()
    return read()
  })
  assert.equal(a.money, 13)
  await p.reload()
  await enter()
  const b = await p.evaluate(() => {
    point(-3.64, 1.84, -0.255)
    click()
    point(2.34, 2.17, -0.18)
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.1)
    return read()
  })
  console.log(b.money, b.ledger.advance)
  assert.match(await p.locator('#receipt').innerText(), /现在退会欠 ¥5.00/)
  await p.evaluate(() => {
    onkeyup({ code: 'Tab' })
    step(0.1)
  })
  await p.screenshot({ path: 'advance.jpg' })
  assert.equal(b.money, 5)
  const late = restore(b)
  tick(late, 201)
  assert.equal(late.money, -5)
  await reloadShop(p, late)
  await enter()
  const day = await p.evaluate(() => {
    point(4.04, 0.706, 0.625)
    click()
    return [read().phase, document.querySelector('#balance').textContent]
  })
  console.log(day)
  assert.equal(day[0], 'closed')
  assert.match(day[1], /欠款 ¥13.00/)
  await p.screenshot({ path: 'advance-close.jpg' })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
