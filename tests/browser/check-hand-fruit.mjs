import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { prepareFive } from '../../src/simulate-prep.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const h of [0, 1]) {
    const s = fresh()
    prepareFive(s)
    s.slots = s.slots.map((_, i) =>
      i >= 13
        ? null
        : {
            ...cup(),
            tea: 280 + i,
            lid: true,
            until: 180,
          },
    )
    act(s, '瓜盆', h)
    const { p, enter, errors } = await openShop(browser)
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, s)
    await p.reload()
    await enter()
    const prompt = await p.evaluate((h) => {
      point(-1.78, 1.285)
      click(2 - 2 * h)
      step(0.36)
      return document.querySelector('#tips').innerText
    }, h)
    assert.match(prompt, h ? /E 倒进手中杯/ : /Q 倒进手中杯/)
    await p.evaluate((h) => {
      const connections = new WeakMap()
      const values = new WeakMap()
      const set = AudioParam.prototype.setValueAtTime
      AudioParam.prototype.setValueAtTime = function (value, t) {
        values.set(this, value)
        return set.call(this, value, t)
      }
      const connect = AudioNode.prototype.connect
      AudioNode.prototype.connect = function (to, ...args) {
        connections.set(this, to)
        return connect.call(this, to, ...args)
      }
      window.contacts = []
      const start = OscillatorNode.prototype.start
      OscillatorNode.prototype.start = function (...args) {
        if ([285, 466, 340].includes(values.get(this.frequency))) {
          let node = this
          for (let i = 0; i < 6 && node; i++) {
            if (node instanceof StereoPannerNode)
              window.contacts.push(values.get(node.pan))
            node = connections.get(node)
          }
        }
        return start.apply(this, args)
      }
      const code = h ? 'KeyE' : 'KeyQ'
      onkeydown({ code })
      onkeydown({ code, repeat: true })
      onkeyup({ code })
      step(0.14)
    }, h)
    if (!h) await p.screenshot({ path: 'hand-fruit.jpg', quality: 93 })
    const after = await p.evaluate((h) => {
      step(0.45)
      point(-1.1, 1.28)
      onmousedown({ button: 2 - 2 * h })
      step(0.8)
      onmouseup()
      return read()
    }, h)
    const pans = await p.evaluate(() => window.contacts)
    console.log('落瓜', pans)
    assert.equal(pans.length, 3)
    assert.ok(pans.every((v) => (h ? v < 0 : v > 0)))
    assert.deepEqual(after.slots, s.slots)
    assert.equal(after.hands[h].count, 4)
    assert.equal(after.hands[1 - h].hits, 4)
    assert.equal(after.hands[1 - h].until, s.hands[h].dates[0])
    assert.deepEqual(errors, [])
    console.log(h, after.hands[1 - h].hits)
    await p.close()
  }
} finally {
  await browser.close()
}
