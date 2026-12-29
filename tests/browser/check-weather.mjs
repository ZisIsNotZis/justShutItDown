import { openShop } from './browser-fixture.mjs'
import { openingShop, tick } from '../../src/shop.js'
import { forecast, tomorrow } from '../../src/traffic.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.addInitScript(() => {
    window.rainLoops = 0
    const proto = AudioBufferSourceNode.prototype
    const start = proto.start,
      stop = proto.stop
    proto.start = function (...args) {
      if (this.loop && this.buffer?.duration === 3) window.rainLoops++
      return start.apply(this, args)
    }
    proto.stop = function (...args) {
      if (this.loop && this.buffer?.duration === 3) window.rainLoops--
      return stop.apply(this, args)
    }
  })
  for (const [day, time, name] of [
    [3, 620, 'heat'],
    [16, 1460, 'rain'],
    [17, 1460, 'cold'],
  ]) {
    const s = openingShop(32)
    s.day = day
    tick(s, time)
    await p.evaluate((s) => {
      onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, s)
    await p.reload()
    await enter()
    await p.evaluate(() => {
      point(3.74, 1.64, -0.5)
      step(0.22)
    })
    await p.screenshot({ path: 'street-' + name + '.jpg', quality: 94 })
    await p.keyboard.down('Tab')
    const [receipt, loops] = await p.evaluate(() => {
      step(0.2)
      return [document.querySelector('#receipt').textContent, window.rainLoops]
    })
    await p.keyboard.up('Tab')
    console.log(receipt.split('\n')[0], loops)
    assert.ok(receipt.includes(forecast(s)))
    assert.ok(receipt.includes(tomorrow(day)))
    assert.equal(loops, name === 'rain' ? 1 : 0)
    await p.evaluate(() => document.exitPointerLock())
    await p.waitForFunction(
      () => window.rainLoops === 0 && !document.pointerLockElement,
      null,
      { polling: 50, timeout: 3000 },
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
