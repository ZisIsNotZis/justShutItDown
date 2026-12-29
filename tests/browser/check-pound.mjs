import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const s = fresh()
  for (let i = 3; i < 8; i++) s.slots[i] = { ...cup(), fruit: true, until: 180 }
  act(s, '捣棒', 0)
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
    window.onpagehide = null
  }, s)
  await p.reload()
  await enter()
  const row = await p.evaluate(() => {
    const results = []
    for (const [i, frames] of [8, 18, 9, 36, 12].entries()) {
      point(-2.04 + i * 0.32, 1.055, 0.42)
      const start = read().time
      onmousedown({ button: 0 })
      const hits = [0]
      for (let f = 0; f < frames; f++) {
        // Releasing inspection mid-stroke must not lift the left button.
        if (i === 1 && f === 1) onmousedown({ button: 1, preventDefault() {} })
        if (i === 1 && f === 7) onmouseup({ button: 1 })
        step(0.72 / frames)
        const c = read().slots[i + 3]
        if (c.hits > hits.length)
          hits.push(Math.round((c.impact.at - start) * 1000))
      }
      onmouseup()
      results.push(hits)
    }
    return {
      results,
      counts: read()
        .slots.slice(3, 8)
        .map((c) => c.hits),
    }
  })
  console.log(row)
  assert.deepEqual(row.counts, [4, 4, 4, 4, 4])
  for (const strikes of row.results) assert.equal(strikes[3], 720)
  await p.evaluate(() => {
    onmousemove({ movementX: -230, movementY: -30 })
    step(0.045)
  })
  await p.screenshot({ path: 'pound-row.jpg', quality: 92 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
