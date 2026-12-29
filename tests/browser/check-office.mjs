import { career } from '../../tools/sim/simulate-career.mjs'
import { financed } from '../../tools/sim/simulate-finance.mjs'
import { act } from '../../src/shop.js'
import { earned } from '../../tools/sim/simulate-office.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const van = process.argv.includes('--catering')
  let initial = earned()
  if (van) {
    initial = career({ firstPace: 2 }).s
    for (let i = 0; i < 2; i++) initial = financed(false, 25, initial).s
    act(initial, '次日', 0)
    assert.ok(initial.book.office.catering)
  }
  await reloadShop(p, initial)
  await enter()
  await p.evaluate(() => point(2.34, 2.17, -0.18))
  await p.screenshot({ path: van ? 'catering-offer.jpg' : 'office-offer.jpg' })
  const [take, receipt] = await p.evaluate(() => {
    point(2.145, 2.155, -0.18)
    click()
    point(2.34, 2.17, -0.18)
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.02)
    return [
      read().book.office.take,
      document.querySelector('#receipt').textContent,
    ]
  })
  assert.equal(take, 30)
  if (van) {
    assert.match(receipt, /6 颗瓜 · 3 包茶 · 全去冰 · 8 袋/)
    assert.match(receipt, /720 秒内交齐 · 960 秒撤单/)
  } else assert.match(receipt, /6 颗瓜 · 3 包茶 · 30 份冰 · 8 袋/)
  await p.screenshot({
    path: van ? 'catering-choice.jpg' : 'office-choice.jpg',
  })
  await p.reload()
  await enter()
  const s = await p.evaluate(() => {
    point(2.34, 1.68, -0.29)
    click()
    click()
    step(5)
    return read()
  })
  const o = s.book.queue[0]
  assert.deepEqual([o.qty, o.requested, s.printer.roll.length], [30, 100, 30])
  if (van) {
    assert.equal(o.due - o.start, 960)
    assert.ok(o.catering)
    assert.ok(s.printer.roll.every((l) => l.ice === false))
    await p.evaluate(() => {
      point(2.34, 2.155, -0.18)
      click()
      step(0.2)
    })
    assert.equal(await p.evaluate(() => read().ledger.advance?.received), 6000)
    await p.screenshot({ path: 'catering-clock.jpg', quality: 93 })
  }
  assert.deepEqual(errors, [])
  console.log(s.ledger.office)
} finally {
  await browser.close()
}
