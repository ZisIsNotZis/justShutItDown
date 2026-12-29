import { openShop, reloadShop } from './browser-fixture.mjs'
import { fresh, tick, act } from '../../src/shop.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const late of [false, true]) {
    const s = fresh()
    act(s, '接单开关', 0)
    tick(s, 1)
    act(s, '接单开关', 0)
    tick(s, late ? 139 : 9)
    s.hands[0] = {
      tea: 300,
      ice: true,
      fruit: true,
      hits: 4,
      lid: true,
      until: 210,
    }
    act(s, '标签机', 0)
    await reloadShop(p, s)
    await enter()
    const result = await p.evaluate(() => {
      point(3.61, 1.45, -0.49)
      step(0.25)
      click()
      step(0.23)
      return read()
    })
    assert.equal(result.served, 1)
    const d = result.book.departures.at(-1)
    assert.equal(!!d.unhappy, late)
    assert.match(d.reply, late ? /赶时间/ : /明早/)
    await p.screenshot({
      path: late ? 'guest-late.jpg' : 'guest-happy.jpg',
      quality: 95,
    })
    console.log(d.guest, d.at, d.reply, result.ledger.flows.售茶)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
