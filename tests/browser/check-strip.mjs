import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const hand of [0, 1]) {
    const s = fresh()
    s.book.visits = 3
    act(s, '接单开关', 0)
    act(s, '接单开关', 0)
    tick(s, 17)
    act(s, '标签机', hand)
    act(s, '五连杯', 1 - hand)
    const { p, enter, errors } = await openShop(browser)
    await p.evaluate((s) => {
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
      window.onpagehide = null
    }, s)
    await p.reload()
    await enter()
    const state = await p.evaluate(() => {
      point(-2.04, 0.94, 0.42)
      onmousedown({ button: 0 })
      onmousedown({ button: 2 })
      step(0.01)
      onkeydown({ code: 'KeyD' })
      onmousemove({ movementX: 145, movementY: 0 })
      step(0.099)
      const first = read()
        .slots.slice(3, 8)
        .map((c) => c?.label?.n ?? 0)
      onmousemove({ movementX: -145, movementY: 0 })
      step(0.5)
      onkeyup({ code: 'KeyD' })
      onmouseup()
      return { first, ...read() }
    })
    console.log(
      hand,
      state.first,
      state.slots.slice(3, 8).map((c) => c?.label?.n),
    )
    assert.deepEqual(state.first, [1, 2, 0, 0, 0])
    assert.deepEqual(
      state.slots.slice(3, 8).map((c) => c?.label?.n),
      [1, 2, 3, 4, 5],
    )
    assert.deepEqual(state.hands, [null, null])
    assert.deepEqual(errors, [])
    if (hand === 0) {
      await p.evaluate(() => {
        onmousemove({ movementX: -225, movementY: -65 })
        step(0.2)
      })
      await p.screenshot({ path: 'strip-row.jpg', quality: 92 })
    }
    await p.close()
  }
} finally {
  await browser.close()
}
