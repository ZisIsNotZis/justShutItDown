import { missedIce } from '../../tools/missed-lid.mjs'
import { openShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, missedIce())
  await p.reload()
  await enter()
  const a = await p.evaluate(() => {
    point(1.72, 1.1)
    onkeydown({ code: 'ShiftLeft' })
    click(2)
    onkeyup({ code: 'ShiftLeft' })
    step(0.18)
    return read()
  })
  console.log(a.hands)
  await p.screenshot({ path: 'reopen.jpg', quality: 92 })
  assert.equal(a.hands[1].lid, false)
  assert.equal(a.ledger.replacedLids, 1)
  await p.reload()
  await enter()
  const b = await p.evaluate(() => {
    point(1.1, 1.1)
    click(2)
    point(1.72, 1.1)
    click(2)
    onkeydown({ code: 'KeyE' })
    step(1.25)
    onkeyup({ code: 'KeyE' })
    point(2.34, 1.1)
    click(2)
    return read()
  })
  console.log(b.ledger.flows)
  assert.equal(b.ledger.flows.售茶, 600)
  assert.equal(b.ledger.flows.杯材, -35)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
