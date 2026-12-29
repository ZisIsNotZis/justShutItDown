import { fresh, act, tick } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const s = fresh()
  s.money = 88
  for (const id of ['定量阀', '杯签感应', '杯签感应', '接单开关', '接单开关'])
    act(s, id, 0)
  tick(s, 1)
  s.tea = 1500
  s.teaDate = 300
  s.hands[0] = { ...cup(), fruit: true, hits: 4, until: 100 }
  act(s, '标签机', 0)
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s)
  await enter()
  const dirty = await p.evaluate(() => {
    point(0, 1.407, 0.314)
    click(2)
    step(0.99)
    click(2)
    point(0.235, 1.316, 0.142)
    click(2)
    point(0, 0.94)
    click()
    step(0.4)
    return read()
  })
  assert.ok(Math.abs(dirty.spill - 80) < 1e-6, JSON.stringify(dirty.spill))
  assert.equal(dirty.sensor, true)
  assert.equal(dirty.clean.sensorSmear, 2)
  assert.equal(dirty.slots[1].tea, 0)
  assert.equal(dirty.open, false)
  await p.screenshot({ path: 'smear.jpg' })
  await p.reload()
  await enter()
  const clean = await p.evaluate(() => {
    point(2.94, 0.6, 0.67)
    click(2)
    point(0, 1.407, 0.314)
    click(2)
    if (read().clean.sensorSmear !== 2) throw Error('误擦镜头')
    point(0.235, 1.316, 0.142)
    onmousedown({ button: 2 })
    step(0.45)
    onmouseup()
    if (read().open) throw Error('擦净后擅自启动')
    point(0, 1.407, 0.314)
    click()
    step(4)
    return read()
  })
  assert.equal(clean.clean.sensorSmear, 0)
  assert.equal(clean.spill, 0)
  assert.equal(clean.sensor, true)
  assert.equal(clean.slots[1].tea, 300)
  assert.ok(Math.abs(clean.tea - 1120) < 1e-6)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
