import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { act } from '../../src/shop.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate(() => point(-2.7, 1.56, 0.59))
  await p.keyboard.press('f')
  const s = await p.evaluate(() => {
    step(0.2)
    return read()
  })
  assert.ok(s.printerNear)
  // The moved printer used to intercept the guide's ray to the basin.
  s.book.visits = 3
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  assert.equal(s.printer.roll.length, 5)
  s.hands[0] = { tool: '瓜盆', count: 0, dates: [] }
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.addInitScript(() => {
    window.feeds = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      const ms = Math.round((this.buffer?.duration ?? 0) * 1000)
      if (ms === 115 || ms === 145) window.feeds.push(ms)
      return start.apply(this, args)
    }
  })
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(-1.54, 1.44, 0.045)
    click()
    point(-1.23, 1.56, 0.59)
    step(1)
  })
  assert.equal(await p.evaluate(() => read().hands[0]), null)
  await p.keyboard.press('f')
  await p.evaluate(() => step(0.1))
  await p.screenshot({ path: 'printer-rail.jpg', quality: 92 })
  const t = await p.evaluate(() => {
    point(-1.78, 1.16, 0.14)
    click()
    point(-1.23, 1.56, 0.59)
    click()
    return read()
  })
  assert.ok(t.printerNear)
  assert.equal(t.hands[0]?.label?.n, 1)
  assert.equal(t.printer.roll.length, 4)
  const feeds = await p.evaluate(() => window.feeds)
  console.log(feeds)
  assert.ok(feeds.includes(115))
  assert.equal(feeds.at(-1), 145)
  assert.equal(feeds.filter((ms) => ms === 145).length, 1)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
