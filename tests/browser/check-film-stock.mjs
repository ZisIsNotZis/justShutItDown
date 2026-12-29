import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { spareRolls } from '../../src/film.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 220
  s.ledger.opening = 22000
  for (const id of ['摇茶机', '装压盖', '改装封膜']) act(s, id, 0)
  await reloadShop(p, s)
  await enter()
  const stock = await p.evaluate(() => {
    point(1.86, 0.49, 0.616)
    for (let i = 0; i < 5; i++) {
      onkeydown({ code: 'ShiftLeft' })
      click(2)
      onkeyup({ code: 'ShiftLeft' })
      if (read().hands[1]) click(2)
    }
    step(1.4)
    return read()
  })
  assert.equal(spareRolls(stock.shaker.feed.film), 4)
  assert.equal(stock.money, 44)
  assert.equal(stock.ledger.filmRolls, 4)
  await p.screenshot({ path: 'film-stock.jpg', quality: 94 })
  const probe = () =>
    p.evaluate(() => [
      JSON.parse(localStorage.tea1).money,
      JSON.parse(history.state?.teaRecovery?.raw || '{}').money,
      localStorage['tea1.write'],
      document.querySelector('#saveStatus').textContent,
      history.state?.teaRecovery?.writes,
      history.state?.teaRecovery?.conflict &&
        JSON.parse(history.state.teaRecovery.conflict).money,
    ])
  const before = await probe()
  await p.reload()
  const restored = await probe()
  if (restored[0] !== stock.money)
    console.error('重载时主档、副本和写入位置', before, restored)
  await enter()
  const after = await p.evaluate(() => {
    point(1.994, 0.316, 0.535)
    if (!document.querySelector('#tips').innerText.includes('归架'))
      throw Error(document.querySelector('#tips').innerText)
    click(2)
    point(1.72, 1.552, 0.558)
    click(2)
    return read()
  })
  assert.equal(after.money, 44)
  assert.equal(after.shaker.feed[11], 25)
  assert.equal(spareRolls(after.shaker.feed.film), 3)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
