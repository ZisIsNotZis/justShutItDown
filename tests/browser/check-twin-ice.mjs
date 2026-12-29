import { installed, twoSlush } from '../../tools/twin-ice-fixture.mjs'
import { openShop } from './browser-fixture.mjs'
import { act } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const buy of [true, false]) {
    const s = buy ? twoSlush() : installed()
    if (buy) {
      act(s, 8, 0)
      act(s, 9, 1)
    }
    await p.evaluate((s) => {
      localStorage.tea1 = JSON.stringify(s)
      window.onpagehide = null
      localStorage.coach = 'off'
    }, s)
    await p.reload()
    await enter()
    const end = await p.evaluate((buy) => {
      point(-2.76, 1.014, 3.08 - 2.892)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.05)
      if (buy) click(0)
      else {
        onkeydown({ code: 'Space' })
        onkeyup({ code: 'Space' })
      }
      step(0.105)
      return read()
    }, buy)
    console.log(
      buy,
      end.money,
      end.twinIce,
      end.ice.reserve,
      await p.locator('#tips').textContent(),
    )
    await p.screenshot({
      path: buy ? 'twin-ice-rack.jpg' : 'twin-ice-drop.jpg',
      quality: 95,
    })
    if (buy) {
      const preferences = await p.evaluate(() => {
        click(2)
        const front = read().twinIce.front
        click(0)
        return [front, read().twinIce.front, read().money]
      })
      assert.deepEqual(preferences, [true, false, 44])
    }
    assert.equal(end.money, 44)
    assert.equal(end.ice.reserve, buy ? 24 : 18)
    if (!buy)
      assert.deepEqual(
        end.hands.map((c) => c.ice),
        [3, 3],
      )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
