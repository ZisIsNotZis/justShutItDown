import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { prepareFive } from '../../src/simulate-prep.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const h of [0, 1]) {
    const s = fresh()
    prepareFive(s)
    act(s, '取杯', h)
    act(s, '加瓜', h)
    act(s, '捣棒', 1 - h)
    await reloadShop(p, s)
    await enter()
    const key = h ? 'e' : 'q'
    await p.evaluate(() => step(0.6))
    await p.keyboard.down(key)
    const start = await p.evaluate(() => {
      step(0.33)
      return read()
    })
    assert.equal(start.hands[h].hits, 2)
    if (!h) await p.screenshot({ path: 'grip-rod.jpg', quality: 93 })
    const end = await p.evaluate(() => {
      step(1.5)
      return read()
    })
    await p.keyboard.up(key)
    assert.equal(end.hands[h].hits, 4)
    assert.equal(end.hands[h].impact.source, 'grip')
    assert.equal(end.hands[1 - h].tool, '捣棒')
    assert.ok(end.clean.rod)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
