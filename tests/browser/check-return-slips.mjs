import { openShop } from './browser-fixture.mjs'
import { remakeShift } from '../../tools/return-shift.mjs'
import { act } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const s = remakeShift()
s.hands[0] = {
  fruit: true,
  ice: true,
  hits: 4,
  tea: 300,
  lid: true,
  until: 250,
}
act(s, '标签机', 0)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.coach = 'off'
    localStorage.tea1 = JSON.stringify(s)
  }, s)
  await p.reload()
  await enter()
  const bill = p.locator('#balance')
  await p.keyboard.down('b')
  await p.evaluate(() => step(0.1))
  assert.match(await bill.innerText(), /待补/)
  await p.keyboard.up('b')
  await p.evaluate(() => {
    step(0.05)
    point(2.34, 1.09)
    click()
    point(4.04, 0.706, 0.625)
    click()
    step(0.05)
    read()
  })
  await p.reload()
  await enter()
  await p.evaluate(() => step(0.05))
  const text = await bill.innerText()
  console.log(text.slice(0, 470))
  assert.match(text, /1 单 · 1 张签 · 退回 2 次/)
  assert.match(text, /少了冰 → 茶是不是少给了/)
  assert.match(text, /同一张签/)
  assert.match(text, /已补交 · 16 秒/)
  await p.screenshot({ path: 'return-slips.jpg', quality: 94 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
