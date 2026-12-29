import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { moveStation } from '../../src/layout.js'
import { pads } from '../../src/prep.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const [key, left] of [
    ['后台', 21],
    ['加冰', 17],
    ['取杯', 15],
    ['加瓜', 13],
    ['封杯', 19],
  ]) {
    const s = fresh()
    if (key !== '后台') {
      moveStation(s, key)
      moveStation(s, '后台')
    }
    for (let i = 0; i < 13; i++) {
      if (i === 10) tick(s, 19)
      act(s, '取杯', 0)
      s.hands[0].tea = 220
      act(s, i, 0)
    }
    for (const h of [0, 1]) {
      act(s, '取杯', h)
      s.hands[h].tea = 300 + h * 80
    }
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, s)
    await p.reload()
    await enter()
    const result = await p.evaluate(
      ([x, z, left]) => {
        const back = z > 2
        point(x, back ? 0.95 : 1.237, back ? 3.08 - z : -0.126)
        if (back) onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
        step(0.06)
        const pair = () => {
          onkeydown({ code: 'Space', preventDefault() {} })
          onkeyup({ code: 'Space' })
          step(0.49)
        }
        const hint = () => document.querySelector('#tips').innerText
        const before = hint()
        pair()
        const a = read()
        return [
          before,
          hint(),
          a.slots.slice(left, left + 2).filter(Boolean).length,
        ]
      },
      [...pads[left], left],
    )
    console.log(key, result)
    await p.screenshot({ path: 'worktop-' + left + '.jpg', quality: 94 })
    assert.equal(result[2], 2, key)
    const picked = await p.evaluate(() => {
      onkeydown({ code: 'Space', preventDefault() {} })
      onkeyup({ code: 'Space' })
      step(0.31)
      return read().hands.map((c) => c?.tea)
    })
    assert.deepEqual(picked, [300, 380])
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
