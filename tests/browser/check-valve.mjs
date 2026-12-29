import { fresh } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const tea of [300, 120]) {
    const { p, enter, errors } = await openShop(browser)
    const s = fresh()
    s.auto = true
    s.tea = tea
    s.teaDate = 300
    s.slots[1] = cup()
    await p.addInitScript(() => {
      window.notes = []
      const set = AudioParam.prototype.setValueAtTime
      AudioParam.prototype.setValueAtTime = function (v, t) {
        if (v === 1560 || v === 165) notes.push(v)
        return set.call(this, v, t)
      }
    })
    await reloadShop(p, s)
    await enter()
    const result = await p.evaluate(() => {
      point(0, 1.41, 0.314)
      click()
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(4)
      return [read().slots[1].tea, notes]
    })
    assert.ok(Math.abs(result[0] - tea) < 1e-6, JSON.stringify(result))
    assert.deepEqual(result[1], [tea === 300 ? 1560 : 165])
    await p.reload()
    await enter()
    assert.deepEqual(
      await p.evaluate(() => {
        step(0.1)
        return notes
      }),
      [],
    )
    assert.deepEqual(errors, [])
    await p.close()
  }
} finally {
  await browser.close()
}
