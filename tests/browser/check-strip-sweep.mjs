import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { stagedBasin, stagedStrip } from '../../tools/strip-fixture.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const basin of [false, true])
    for (const hand of [0, 1]) {
      const s = basin ? stagedBasin(hand) : stagedStrip(hand)
      s.slots[5] = { tea: 380 }
      await reloadShop(p, s)
      await enter()
      const a = await p.evaluate(
        (height) => {
          point(-2.04, height, 0.42)
          onkeydown({ code: 'ShiftLeft' })
          step(0.05)
          for (let i = 1; i < 5; i++) point(-2.04 + 0.32 * i, height, 0.42)
          onkeyup({ code: 'ShiftLeft' })
          point(-1.4, 1.05, 0.42)
          return read()
        },
        basin ? 1.04 : 0.94,
      )
      assert.deepEqual(
        a.slots.slice(3, 8).map((c) => c?.label?.n),
        [1, 2, undefined, 3, 4],
      )
      assert.equal(a.slots[5].tea, 380)
      if (!basin) {
        assert.deepEqual(
          a.hands.map((c) => c?.count),
          [1, 1],
        )
        await p.screenshot({ path: 'strip-sweep.jpg', quality: 94 })
      } else {
        assert.deepEqual(
          a.slots.slice(3, 8).map((c) => !!c.fruit),
          [true, false, false, true, true],
        )
        assert.equal(a.hands[hand].count, 0)
        assert.equal(a.hands[1 - hand].count, 1)
      }
    }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
