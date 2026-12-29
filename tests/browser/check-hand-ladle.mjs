import { openShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const h of [0, 1]) {
    const s = fresh()
    s.kitchen.pot = { stage: 'ready', end: 0, left: 3 }
    s.slots = s.slots.map((_, i) =>
      i >= 13 ? null : { ...cup(), tea: 200, until: 360 },
    )
    act(s, '珍珠锅', h)
    act(s, '取杯', 1 - h)
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
    }, s)
    await p.reload()
    await enter()
    await p.evaluate(() => {
      point(0, 1.29)
      step(0.3)
    })
    await p.keyboard.press(h ? 'x' : 'z')
    const t = await p.evaluate(() => {
      step(0.335)
      return read()
    })
    assert.ok(t.hands[h].drop.air)
    if (!h) await p.screenshot({ path: 'hand-ladle.jpg', quality: 94 })
    await p.reload()
    await enter()
    const done = await p.evaluate(() => {
      step(0.3)
      return read()
    })
    assert.equal(done.hands[1 - h].pearls, 1)
    assert.equal(done.hands[h].count, 0)
    assert.deepEqual(done.slots, s.slots)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
