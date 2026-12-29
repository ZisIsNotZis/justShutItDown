import { accounts, serveAccount, tomorrow } from '../../tools/account-fixture.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const s = accounts()
  serveAccount(s)
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, tomorrow(s))
  await p.reload()
  await enter()
  await p.evaluate(() => {
    onkeydown(new KeyboardEvent('keydown', { code: 'Tab' }))
    step(0.1)
  })
  const receipt = await p.locator('#receipt').innerText()
  assert.match(receipt, /第5天开门.*楼上会计.*对账日/)
  assert.doesNotMatch(receipt, /明日预订.*楼上会计/)
  await p.evaluate(() => {
    onkeyup(new KeyboardEvent('keyup', { code: 'Tab' }))
    onkeydown({ code: 'KeyB' })
    step(0.1)
  })
  const log = p.locator('#balance')
  assert.match(await log.innerText(), /第 5 天开门续订 12 杯/)
  await log
    .getByText('连续好评', { exact: false })
    .evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await p.screenshot({ path: 'account.jpg', quality: 94 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
