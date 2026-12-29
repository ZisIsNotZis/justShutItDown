import { career } from '../../tools/sim/simulate-career.mjs'
import { act } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { s } = career()
  for (let i = 0; i < 7; i++) {
    act(s, '次日', 0)
    act(s, '打烊', 0)
  }
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const log = p.locator('#balance')
  async function key(k) {
    await p.keyboard.press(k)
    await p.evaluate(() => step(0.05))
    return log.innerText()
  }
  assert.match(await key('t'), /售茶少收/)
  assert.match(await log.innerText(), /−¥1308.80/)
  await p.screenshot({ path: 'week-delta.jpg', quality: 92 })
  for (let i = 0; i < 7; i++) await key('ArrowRight')
  assert.match(await log.innerText(), /1252.80/)
  const rows = await log.locator('.cashChart div').evaluateAll((rows) =>
    rows.map((row) => {
      const { top, bottom } = row.getBoundingClientRect()
      return { top, bottom }
    }),
  )
  assert.equal(rows.length, 7)
  assert.ok(
    rows.every(
      ({ top, bottom }, i) => bottom > top && (!i || rows[i - 1].bottom <= top),
    ),
  )
  assert.match(await log.innerText(), /20.43 人时/)
  assert.match(await log.innerText(), /¥61.33/)
  await p.screenshot({ path: 'week-sales.jpg', quality: 92 })
  assert.match(await key('t'), /第 7 天/)
  assert.match(await log.innerText(), /每人时经营净现金/)
  assert.match(await log.innerText(), /扣购机款后结余\s*¥1202\.80/)
  await log
    .getByText('累计购机支出', { exact: false })
    .evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await p.screenshot({ path: 'shop-return.jpg', quality: 94 })
  assert.match(await key('ArrowUp'), /百杯这局我认输/)
  assert.match(await key('ArrowDown'), /第 14 天/)
  await key('Enter')
  await p.keyboard.down('b')
  assert.match(await key('t'), /售茶少收/)
  const current = await key('0')
  assert.match(current, /含当班预估/)
  assert.match(current, /扣购机款后结余\s*¥1138\.80/)
  await p.keyboard.up('b')
  await p.evaluate(() => step(0.1))
  assert.ok(await log.isHidden())
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
