import { financed } from '../../tools/sim/simulate-finance.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { equipmentQuote } from '../../src/equipment-quote.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { preview, s } = financed(true)
  const { p, enter, errors } = await openShop(browser)
  async function load(state) {
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, state)
    await p.reload()
    await enter()
  }
  await load(preview)
  const quote = await p.evaluate(() => {
    point(-1.4, 0.69, 0.614)
    step(0.05)
    return document.querySelector('#tips').innerText
  })
  console.log(quote)
  assert.ok(quote.includes(equipmentQuote(preview, '五杯锤')))
  const after = await p.evaluate(() => {
    click()
    step(0.05)
    return read()
  })
  assert.equal(after.money, preview.money - 88)
  assert.equal(after.ledger.purchases.at(-1).name, '五杯锤')
  assert.equal(equipmentQuote(after, '五杯锤'), '')
  await p.reload()
  await enter()
  const account = p.locator('#balance')
  await p.keyboard.down('b')
  await p.keyboard.press('0')
  await p.evaluate(() => step(0.1))
  const live = await account.innerText()
  console.log(live)
  assert.match(live, /未交杯预收待抵.*200\.00/s)
  assert.match(live, /五杯锤.*只退未交款差/s)
  await p.evaluate(() => {
    const el = document.querySelector('#balance')
    el.scrollTop = el.querySelector('section.total')?.offsetTop ?? 0
  })
  await p.screenshot({ path: 'funds-at-risk.jpg', quality: 94 })
  await p.keyboard.up('b')
  await load(s)
  await p.evaluate(() => step(0.1))
  const history = await account.innerText()
  assert.match(history, /五杯锤[\s\S]*联动泵/)
  assert.match(history, /手捣 . 五杯锤[\s\S]*0 . 400 下/)
  assert.match(history, /联动泵补足茶量/)
  assert.match(history, /已交 4 杯/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
