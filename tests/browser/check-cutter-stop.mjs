import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { miniLead } from '../../src/melon-lots.js'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 70
  act(s, '切配机', 0)
  act(s, '订小瓜', 0)
  tick(s, miniLead)
  act(s, '取小瓜', 0)
  act(s, '洗瓜', 0)
  tick(s, 2)
  act(s, '洗瓜', 0)
  s.prep.rinds = 4
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.addInitScript(() => {
    window.tones = []
    const set = AudioParam.prototype.setValueAtTime
    AudioParam.prototype.setValueAtTime = function (v, t) {
      if (v === 180 || v === 820) tones.push(v)
      return set.call(this, v, t)
    }
  })
  await p.reload()
  await enter()
  const stopped = await p.evaluate(() => {
    point(-3, 1.1)
    click()
    step(0.7)
    return [read().prep.board, tones]
  })
  assert.equal(stopped[0].cuts, 1)
  assert.equal(stopped[0].next, undefined)
  assert.deepEqual(stopped[1], [180])
  const tips = await p.locator('#tips').innerText()
  assert.match(tips, /点下方清果皮/)
  assert.doesNotMatch(tips, /可以离手/)
  assert.equal(tips.match(/皮桶满/g)?.length, 1)
  await p.screenshot({ path: 'cutter-stop.jpg', quality: 94 })
  await p.reload()
  await enter()
  const result = await p.evaluate(() => {
    step(0.8)
    point(-3.29, 0.46, 0.629)
    click()
    point(-3, 1.1)
    step(1.45)
    return [read(), tones]
  })
  console.log(result[0].prep, result[1])
  assert.deepEqual(result[1], [820])
  assert.equal(result[0].melon, 2)
  assert.equal(result[0].prep.rinds, 1)
  assert.equal(result[0].prep.cutter.finished, 1)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
