import { fresh, act, tick } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.tea = 1000
  s.teaDate = 360
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  Object.assign(s.hands[0], { fruit: true, hits: 4, until: 240 })
  act(s, 1, 0)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(async () => {
    const url = performance
      .getEntriesByType('resource')
      .find((r) => r.name.includes('/three.js?')).name
    const { PerspectiveCamera } = await import(url)
    const update = PerspectiveCamera.prototype.updateProjectionMatrix
    PerspectiveCamera.prototype.updateProjectionMatrix = function () {
      if (this.fov === 70) window.viewZoom = this.zoom
      return update.call(this)
    }
  })
  await p.evaluate(() => point(0, 1.407, 0.314))
  await p.mouse.down({ button: 'middle' })
  await p.evaluate(() => step(0.2))
  assert.equal(await p.evaluate(() => window.viewZoom), 1.55)
  await p.mouse.click(600, 380)
  await p.evaluate(() => step(3.45))
  assert.equal(await p.evaluate(() => read().open), true)
  await p.screenshot({ path: 'inspect.jpg', quality: 94 })
  await p.keyboard.down('l')
  await p.mouse.up({ button: 'middle' })
  await p.evaluate(() => step(0.3))
  assert.equal(await p.evaluate(() => window.viewZoom), 1.55)
  await p.mouse.click(600, 380)
  const result = await p.evaluate(() => {
    step(0.2)
    return read()
  })
  assert.equal(result.open, false)
  assert.ok(Math.abs(result.slots[1].tea - 300) < 0.01)
  await p.evaluate(() => document.exitPointerLock())
  await p.waitForSelector('#resume')
  await p.keyboard.up('l')
  await enter()
  await p.evaluate(() => step(0.3))
  assert.equal(await p.evaluate(() => window.viewZoom), 1)
  assert.deepEqual(errors, [])
  console.log(result.slots[1].tea)
} finally {
  await browser.close()
}
