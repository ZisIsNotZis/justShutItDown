import { openShop } from './browser-fixture.mjs'
import { act, tick, fresh } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const s = fresh()
  s.money = 150
  s.book.visits = 3
  s.melon = 5
  s.fruitDates = Array(5).fill(240)
  s.tea = 300
  s.teaDate = 150
  for (const id of ['备茶桶', '烧水机', '接单开关', '接单开关']) act(s, id, 0)
  tick(s, 6)
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, s)
  await p.addInitScript(() => {
    window.tones = []
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (...args) {
      window.tones.push(this.frequency.value)
      return start.apply(this, args)
    }
  })
  await p.reload()
  await enter()
  const line = p.locator('#coach strong')
  const installed = await p.evaluate(() => {
    point(0.68, 1.683, 0.084)
    click()
    point(0.625, 1.078, 0.052)
    click(2)
    click(2)
    point(0.68, 2.075, 0.076)
    return read()
  })
  console.log(installed.autoFeed, installed.hands, await line.innerText())
  assert.equal(installed.autoFeed, true)
  assert.match(await line.innerText(), /右键投进高位备桶/)
  await p.screenshot({ path: 'feed-plan.jpg', quality: 93 })
  const filled = await p.evaluate(() => {
    click(2)
    point(-1.78, 1.1)
    click()
    point(0, 0.94)
    click()
    step(6)
    point(0.68, 2.075, 0.076)
    step(0.1)
    return read()
  })
  assert.equal(filled.reserve.batch, 2000)
  assert.ok(filled.reserve.steepedAt)
  assert.match(await line.innerText(), /备桶已泡好，空手提篮/)
  const moving = await p.evaluate(() => {
    click()
    point(0, 1.41)
    click()
    step(4.35)
    return read()
  })
  console.log(moving.tea, moving.reserve.flow, moving.slots[1].tea)
  assert.ok(moving.reserve.flow > 1 && moving.reserve.flow < 1.6)
  assert.equal(moving.tea + moving.reserve.tea, 2000)
  assert.equal(moving.slots[1].tea, 300)
  assert.equal(moving.slots[1].until, 150)
  assert.equal(moving.open, false)
  await p.screenshot({ path: 'feed-pipe.jpg', quality: 93 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(2)
    point(0.68, 1.683, 0.084)
    click()
    return read()
  })
  const tones = await p.evaluate(() => window.tones)
  console.log(tones)
  assert.equal(tones.filter((x) => x === 520).length, 1)
  assert.equal(end.autoFeed, false)
  assert.equal(end.tea, 2000)
  assert.equal(end.teaDate, moving.reserve.teaDate)
  assert.equal(end.ledger.autoTea, 2000)
  assert.equal(end.ledger.flows.设备, -9600)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
