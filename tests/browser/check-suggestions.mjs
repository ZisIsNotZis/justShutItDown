import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  const deal = process.argv.includes('--deal')
  if (deal) {
    s.book.locals = 3
    act(s, '下架melon', 0)
  }
  act(s, '烧水机', 0)
  tick(s, 2)
  act(s, '小茶包', 0)
  act(s, '泡茶', 0)
  tick(s, 8)
  act(s, '泡茶', 0)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const menu = await p.evaluate((deal) => {
    point(-0.465, deal ? 1.663 : 1.953, -0.16)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    onkeydown({ code: 'ShiftLeft' })
    click()
    if (deal) {
      click()
      click()
      click(2)
    }
    onkeyup({ code: 'ShiftLeft' })
    step(0.2)
    return read().book
  }, deal)
  if (deal) assert.equal(menu.concessions?.latte, 100, JSON.stringify(menu))
  else assert.equal(menu.suggest?.melon, 'jasmine', JSON.stringify(menu.off))
  await p.screenshot({ path: deal ? 'deal.jpg' : 'recommend.jpg', quality: 92 })
  await p.reload()
  await enter()
  const q = await p.evaluate(() => {
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    step(0.05)
    point(2.34, 1.68, -0.29)
    click()
    step(27)
    click()
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.1)
    return read()
  })
  if (deal) {
    assert.equal(q.book.queue[0].suggestion.discount, 100)
    assert.match(q.book.queue[0].note, /说好10块/)
    assert.deepEqual(errors, [])
    await p.screenshot({ path: 'deal-order.jpg', quality: 92 })
  } else {
    assert.equal(q.book.queue[0].drink, 'jasmine')
    await p.screenshot({ path: 'recommended-order.jpg', quality: 92 })
    const end = await p.evaluate(() => {
      onkeyup({ code: 'Tab' })
      point(-1.78, 1.1)
      click()
      point(-2.7, 1.56, 0.594)
      click()
      point(0, 0.94)
      click()
      point(0, 1.41)
      click()
      step(4.74)
      click()
      point(0, 1.06)
      click()
      point(1.1, 1.1)
      click()
      point(1.72, 1.1)
      click()
      point(2.34, 1.1)
      click()
      return read()
    })
    assert.equal(
      end.ledger.suggestions['melon>jasmine'].sales,
      400,
      JSON.stringify(end.hands),
    )
    assert.equal(end.book.people.小区保安.drink, 'jasmine')
    assert.deepEqual(errors, [])
    console.log(end.ledger.suggestions)
  }
} finally {
  await browser.close()
}
