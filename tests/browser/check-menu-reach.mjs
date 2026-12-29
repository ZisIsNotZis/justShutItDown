import { openShop } from './browser-fixture.mjs'
import { menuFaces } from '../../src/counter-controls.js'
import { act, fresh } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 100
  act(s, '搅拌机', 0)
  assert.ok(s.blender)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const misses = await p.evaluate((faces) => {
    const misses = []
    for (const [key, [x, y, z]] of Object.entries(faces)) {
      point(x, y, 3.08 - z)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.05)
      const before = !!read().book.off[key]
      click()
      if (!!read().book.off[key] === before)
        misses.push([key, document.querySelector('#tips').innerText])
      else click()
      if (!!read().book.off[key] !== before) misses.push([key, '复位失败'])
      onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
      step(0.05)
    }
    return misses
  }, menuFaces)
  assert.deepEqual(misses, [])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
