import { repairBag } from '../../tools/repair-bag.mjs'
import { openShop } from './browser-fixture.mjs'
import { meetingBags } from '../../tools/scale-bag.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, { ...meetingBags(), rushPrinter: true })
  await p.reload()
  await enter()
  const info = await p.evaluate(() => {
    window.tones = 0
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (...args) {
      if (this.frequency.value === 690) window.tones++
      return start.apply(this, args)
    }
    point(3.745, 0.871, 0.644)
    click()
    point(3.47, 1.002, 0.367)
    click(2)
    step(4)
    point(3.584, 1.2725, 0.187)
    step(0.1)
    return [
      read().bagScale,
      read().bays.甲位?.readings,
      document.querySelector('#tips').innerText,
      window.tones,
    ]
  })
  console.log(info)
  await p.screenshot({ path: 'bag-scale.jpg', quality: 93 })
  assert.ok(info[0])
  assert.equal(info[3], 2)
  assert.match(info[2], /轻60g/)
  assert.match(info[2], /单取第 4 杯/)
  const carried = await p.evaluate(() => {
    point(3.47, 1.002, 0.367)
    click()
    step(0.5)
    return read().hands[0]
  })
  assert.deepEqual(carried.slip, [4])
  assert.equal(carried.readings[0].n, 4)
  await p.reload()
  await enter()
  const moved = await p.evaluate(() => {
    point(4.04, 1.002, 0.367)
    click()
    step(3.5)
    point(4.04, 1.002, 0.367)
    step(0.1)
    return [read(), document.querySelector('#tips').innerText]
  })
  assert.deepEqual(moved[0].bays.乙位.slip, [4])
  assert.equal(moved[0].bays.乙位.readings[0].n, 4)
  assert.equal(moved[0].ledger.weighing.count, 1)
  assert.equal(moved[0].ledger.errors, 0)
  assert.match(moved[1], /单取第 4 杯/)
  await p.screenshot({ path: 'moved-bag.jpg', quality: 93 })
  await p.evaluate(() => {
    click()
    step(0.5)
    point(3.47, 1.002, 0.367)
    click()
    step(0.5)
    point(3.47, 1.002, 0.367)
  })
  await repairBag(p, enter)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
