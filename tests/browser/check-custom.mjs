import { act } from '../../src/shop.js'
import { pearlCounter, receivingPair } from '../../tools/pearl-velvet.mjs'
import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  {
    const s = receivingPair()
    act(s, '端珠盒', 0)
    const { p, enter, errors } = await openShop(browser)
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, s)
    await p.reload()
    await enter()
    const during = await p.evaluate(() => {
      point(0.76, 1.06, 0.42)
      onkeydown({ code: 'ShiftLeft' })
      onmousedown({ button: 0 })
      onkeyup({ code: 'ShiftLeft' })
      point(1.08, 1.06, 0.42)
      step(0.78)
      return read()
    })
    console.log(
      '搅打时铺珠',
      during.slots.slice(8, 10).map((c) => c?.pearls),
      during.blender.source,
    )
    assert.equal(during.slots[9].pearls, 1)
    assert.ok(during.blender.until > during.time)
    await p.screenshot({ path: 'receiver-row.jpg', quality: 94 })
    const end = await p.evaluate(() => {
      step(0.86)
      onmouseup()
      return read()
    })
    assert.deepEqual(
      end.slots.slice(8, 10).map((c) => c.pearls || 0),
      [0, 2],
    )
    assert.equal(end.kitchen.tray.left, 0)
    assert.equal(end.blender.mix.tea, 85)
    assert.deepEqual(errors, [])
    await p.close()
  }
  if (!process.argv.includes('--receiver'))
    for (const [drink, seed, price] of [
      ['pearlVelvet', 55, 1500],
      ['pearlCloud', 36, 1300],
      ['hotPearl', null, 700],
    ]) {
      const s = pearlCounter(seed, drink)
      const o = s.book.queue[0]
      assert.equal(o.drink, drink)
      if (drink !== 'hotPearl') assert.equal(o.extraPearls, true)
      const { p, enter, errors } = await openShop(browser)
      await p.addInitScript((s) => {
        localStorage.tea1 = JSON.stringify(s)
        localStorage.removeItem('coach')
      }, s)
      await p.reload()
      await enter()
      await p.evaluate(() => {
        window.observeService = (s) => {
          const c = s.hands.find((c) => c?.pearls === 2 && c.tea)
          if (c?.lid) window.sample = c
        }
      })
      const trail = await followGuide(p, false, true, 500, o.id, null, 1)
      const [end, c] = await p.evaluate(() => [read(), window.sample])
      console.log(drink, c?.tea, c?.shakes, trail.slice(-8))
      assert.equal(end.ledger.flows.售茶, price)
      assert.equal(end.kitchen.pot.left, s.kitchen.pot.left - 2)
      assert.equal(end.ledger.errors, 0)
      assert.equal(c.pearls, 2)
      if (drink === 'pearlCloud') assert.equal(c.shakes, 8)
      else if (drink === 'hotPearl') assert.ok(c.coolAt > end.time)
      else assert.ok(c.blended)
      assert.deepEqual(errors, [])
      await p.close()
    }
} finally {
  await browser.close()
}
