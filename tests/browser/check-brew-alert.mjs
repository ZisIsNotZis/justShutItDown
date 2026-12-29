import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 100
  act(s, '备茶桶', 0)
  act(s, '烧水机', 0)
  tick(s, 6)
  for (const id of ['小茶包', '泡茶', '小茶包', '备茶桶']) act(s, id, 0)
  const pot = process.argv.includes('--pot')
  tick(s, 33.6)
  if (pot) act(s, '珍珠锅', 0)
  tick(s, 6)
  await p.addInitScript((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
    window.rings = []
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (t) {
      if ([830, 1240].includes(this.frequency.value))
        rings.push([this.frequency.value, t])
      return start.call(this, t)
    }
  }, s)
  await p.reload()
  await enter()
  const alert = await p.evaluate(() => {
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.6)
    return document.querySelector('#info').innerText
  })
  assert.match(alert, /主桶 8 秒 · 备桶 8 秒/)
  await p.evaluate(() => {
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    point(0, 1.75, 0.08)
    step(0.2)
  })
  if (pot) assert.match(alert, /珍珠还差3下/)
  await p.screenshot({
    path: pot ? 'three-alerts.jpg' : 'brew-alert.jpg',
    quality: 93,
  })
  const report = await p.evaluate(() => {
    point(0, 1.585, 0.078)
    click()
    const first = document.querySelector('#info').innerText
    point(0.68, 2.075, 0.076)
    click(2)
    step(0.4)
    const s = read()
    return {
      first,
      after: document.querySelector('#info').innerText,
      rings,
      main: s.tea,
      reserve: s.reserve.tea,
    }
  })
  console.log(report)
  assert.equal(report.rings.length, 6)
  for (const hz of [830, 1240]) {
    const beats = report.rings.filter(([f]) => f === hz)
    assert.equal(beats.length, 3)
    assert.ok(Math.abs(beats[2][1] - beats[0][1] - 0.28) < 0.01)
  }
  assert.match(report.first, /快提篮 · 备桶/)
  assert.doesNotMatch(report.after, /快提篮/)
  if (pot) assert.match(report.after, /珍珠还差3下/)
  assert.equal(report.main, 1000)
  assert.equal(report.reserve, 1000)
  if (pot) {
    const result = await p.evaluate(() => {
      point(1.62, 1.26, 0.04)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      onkeydown({ code: 'KeyW' })
      step(0.31)
      onkeyup({ code: 'KeyW' })
      onmousemove({ movementX: 0, movementY: 0.17 / 0.002 })
      step(0.01)
      onmousedown({ button: 0 })
      step(0.96)
      onmouseup({ button: 0 })
      const s = read()
      step(10)
      return [
        s.kitchen.pot.stirs,
        s.kitchen.pot.end - s.time,
        read().kitchen.pot.stage,
      ]
    })
    console.log(result)
    assert.equal(result[0], 3)
    assert.ok(result[1] > 0)
    assert.equal(result[2], 'drain')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
