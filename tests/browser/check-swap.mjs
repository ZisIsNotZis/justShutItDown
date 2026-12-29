import { fullTray } from '../../tools/sim/simulate-swap.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const h of [0, 1]) {
    const s = fullTray()
    const { p, enter, errors } = await openShop(browser)
    await reloadShop(p, s)
    await enter()
    const hand = await p.evaluate((h) => {
      point(-2.16, 1.44, 0.045)
      click(2 - 2 * h)
      point(-1.54, 1.44, 0.045)
      click(h * 2)
      point(-2.4, 1.05, 0.43)
      click(h * 2)
      step(0.14)
      return read()
    }, h)
    console.log(hand.hands, hand.prep.catchDates)
    assert.deepEqual(hand.hands[h].dates, s.prep.catchDates)
    assert.equal(hand.hands[1 - h].count, 5)
    assert.equal(hand.prep.catchDates.length, 0)
    if (h === 1) {
      await p.screenshot({ path: 'swap-motion.jpg', quality: 94 })
      await p.reload()
      await enter()
      const end = await p.evaluate(() => {
        point(-2.4, 1.05, 0.43)
        step(2)
        return read()
      })
      assert.deepEqual(end.prep.catchDates, Array(5).fill(s.prep.board.until))
      assert.deepEqual(end.hands[h].dates, s.prep.catchDates)
      await p.screenshot({ path: 'swap.jpg', quality: 94 })
    }
    const row = await p.evaluate(() => {
      point(-2.04, 0.94, 0.42)
      onkeydown({ code: 'ShiftLeft' })
      step(0.05)
      for (let j = 1; j <= 4; j++) point(-2.04 + j * 0.32, 0.94, 0.42)
      onkeyup({ code: 'ShiftLeft' })
      return read()
    })
    assert.deepEqual(
      row.slots.slice(3, 8).map((c) => c?.until),
      s.prep.catchDates,
    )
    assert.equal(row.hands[h].count, 0)
    if (h === 0) {
      const count = row.prep.catchDates.length
      console.log('五杯排完时第二颗已出料', count)
      assert.ok(count > 0 && count < 5)
      assert.deepEqual(
        row.prep.catchDates,
        Array(count).fill(s.prep.board.until),
      )
      const second = await p.evaluate(() => {
        point(-2.4, 1.05, 0.43)
        step(0.6)
        click()
        return read()
      })
      assert.deepEqual(second.hands[0].dates, Array(5).fill(s.prep.board.until))
      assert.equal(second.prep.catchDates.length, 0)
    }
    assert.deepEqual(errors, [])
    await p.close()
  }
} finally {
  await browser.close()
}
