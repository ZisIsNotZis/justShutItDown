import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { five } from '../../tools/sim/simulate-motion.mjs'
import { act } from '../../src/shop.js'
import { moveStation } from '../../src/layout.js'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const pushed of [false, true]) {
    const s = five()
    s.stance = { x: 1.1, z: 1.57, pitch: -0.25, yaw: 0 }
    if (pushed) {
      moveStation(s, '加冰')
      moveStation(s, '右一', -1, true)
      moveStation(s, '右一')
    }
    act(s, '动线屏', 0)
    act(s, '请店员', 0)
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, s)
    await p.reload()
    await enter()
    const m = await p.evaluate(() => {
      step(18)
      onkeydown({ code: 'KeyS' })
      step(0.31)
      onkeyup({ code: 'KeyS' })
      point(-1.57, 1.57)
      onkeydown({ code: 'KeyW' })
      step(0.29)
      onkeyup({ code: 'KeyW' })
      point(-1.57, 2.34, 1.54 - (2.9 - read().stance.z))
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(10)
      return read().monitor.current
    })
    console.log(pushed, m.cups, m.iceDetour, m.directIce, m.metres)
    assert.equal(m.cups, 5)
    assert.equal((m.iceDetour ?? 0) > 0, !pushed)
    assert.equal((m.directIce ?? 0) > 0, !pushed)
    await p.screenshot({
      path: pushed ? 'depth-short.jpg' : 'depth-long.jpg',
      quality: 94,
      timeout: 90000,
    })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
