import { fresh } from '../../src/shop.js'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 60
  await p.addInitScript(() => {
    window.tones = []
    const set = AudioParam.prototype.setValueAtTime
    AudioParam.prototype.setValueAtTime = function (v, t) {
      if ([660, 880, 988, 1318].includes(v)) tones.push(v)
      return set.call(this, v, t)
    }
  })
  await reloadShop(p, s)
  await enter()
  const start = await p.evaluate(() => {
    point(-0.525, 1.678, -0.135)
    click()
    point(1.62, 0.423, 0.29)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.01)
    click()
    point(1.62, 0.792, 0.29)
    click()
    step(1.2)
    point(1.62, 1.07, 0.216)
    click()
    step(1.1)
    return read()
  })
  assert.equal(start.stirrer, true)
  assert.equal(start.kitchen.pot.left, 3, JSON.stringify(start.kitchen))
  assert.equal(start.kitchen.pot.stirs, 1)
  await p.screenshot({ path: 'stirrer.jpg' })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    // Resume facing the pot. Turn back to the cutting board before walking.
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    step(0.01)
    prep()
    step(13)
    point(1.62, 1.07, 0.216)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.01)
    click()
    step(1.7)
    return { s: read(), tones }
  })
  assert.equal(end.s.kitchen.pot.stage, 'ready')
  assert.equal(end.s.melon, 5)
  assert.equal(end.s.ledger.water, 1)
  assert.equal(end.s.money, 7.5)
  assert.deepEqual(end.tones, [660, 880, 660])
  const auto = fresh()
  auto.money = 100
  await reloadShop(p, auto)
  await enter()
  const raised = await p.evaluate(() => {
    point(-0.525, 1.678, -0.135)
    click()
    point(1.62, 0.423, 0.29)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.01)
    click()
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    point(1.62, 1.07, 0.216)
    step(3.5)
    click()
    step(18.55)
    return read()
  })
  assert.equal(raised.pearlLift, true)
  assert.equal(raised.kitchen.pot.stage, 'straining')
  await p.screenshot({ path: 'pearl-lift.jpg', quality: 94 })
  await p.reload()
  await enter()
  const done = await p.evaluate(() => {
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    step(2)
    return { s: read(), tones }
  })
  assert.equal(done.s.kitchen.pot.stage, 'ready')
  assert.equal(done.s.kitchen.pot.left, 6)
  assert.equal(done.s.money, 19)
  assert.deepEqual(done.tones, [988, 1318])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
