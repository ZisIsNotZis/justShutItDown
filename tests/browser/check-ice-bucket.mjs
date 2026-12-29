import { openShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(b)
  for (const h of [0, 1]) {
    const s = fresh()
    s.ice.bin = 0
    act(s, '冰斗', h)
    act(s, '制冰机', 1 - h)
    for (let i = 3; i < 8; i++) s.slots[i] = cup()
    await p.evaluate((s) => {
      localStorage.tea1 = JSON.stringify(s)
      window.onpagehide = null
    }, s)
    await p.reload()
    await enter()
    const half = await p.evaluate((h) => {
      const key = { code: h ? 'KeyE' : 'KeyQ' }
      const pad = (x) => point(x, 1.06, 0.42)
      pad(-2.04)
      onkeydown(key)
      onkeyup(key)
      step(0.3)
      onmousedown({ button: 2 * h })
      for (const x of [-1.72, -1.4, -1.08, -0.76]) pad(x)
      window.fill = () => {
        onkeydown(key)
        onkeyup(key)
        step(0.12)
        onmouseup()
        return read()
      }
      return read()
    }, h)
    assert.equal(half.slots.filter((c) => c?.ice).length, 4)
    const end = await p.evaluate(() => fill())
    assert.equal(end.slots[7].iceAt[0], end.slots[6].iceAt[0])
    assert.deepEqual(end.hands[h].iceAt, [
      null,
      ...Array(3).fill(end.slots[7].iceAt[0]),
    ])
    assert.equal(end.slots.filter((c) => c?.ice).length, 5)
    assert.equal(end.hands[h].count, 3)
    assert.equal(end.hands[1 - h].count, 4)
    if (h === 1) {
      await p.evaluate(() => step(0.23))
      await p.screenshot({ path: 'ice-bucket.jpg' })
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
