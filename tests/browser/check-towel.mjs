import { fresh, act } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 88
  for (const id of ['定量阀', '杯签感应']) act(s, id, 0)
  Object.assign(s.clean, { board: 5, bench: 6, sensorSmear: 2 })
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  const shot = (name) =>
    p.screenshot({ path: 'towel-' + name + '.jpg', quality: 94 })
  await p.reload()
  await enter()
  const take = await p.evaluate(() => {
    point(2.94, 0.6, 0.67)
    click(2)
    point(-3, 1.1)
    step(0.1)
    return read()
  })
  assert.equal(take.hands[1]?.tool, '抹布')
  await shot('dry')
  await p.evaluate(() => {
    onmousedown({ button: 2 })
    step(0.29)
  })
  await shot('press')
  await p.evaluate(() => {
    step(0.8)
    onmouseup()
    step(0.35)
  })
  await shot('half')
  const used = await p.evaluate(() => {
    point(-1.1, 1.1)
    onmousedown({ button: 2 })
    step(1.25)
    onmouseup()
    step(0.35)
    step(0.12)
    return read().clean
  })
  console.log(used)
  assert.equal(used.cloth, 11)
  await p.reload()
  await enter()
  await p.evaluate(() => step(0.12))
  await shot('damp')
  const full = await p.evaluate(() => {
    point(0.235, 1.316, 0.142)
    onmousedown({ button: 2 })
    step(0.15)
    return read().clean
  })
  await shot('sensor')
  assert.equal(full.cloth, 12)
  assert.equal(full.sensorSmear, 1)
  await p.evaluate(() => {
    onmouseup()
    step(0.36)
  })
  await shot('full')
  const end = await p.evaluate(() => {
    point(2.94, 1.066, 0.256)
    click(2)
    point(0.235, 1.316, 0.142)
    click(2)
    point(2.94, 0.6, 0.67)
    click(2)
    const dirty = read().clean.hands[1]
    point(2.94, 1.066, 0.256)
    click(2)
    point(2.94, 0.6, 0.67)
    step(0.12)
    click()
    step(0.1)
    return { dirty, state: read() }
  })
  assert.equal(end.dirty, true)
  assert.equal(end.state.clean.sensorSmear, 0)
  assert.equal(end.state.clean.hands[1], false)
  assert.equal(end.state.hands[0]?.tool, '抹布')
  await shot('left')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
