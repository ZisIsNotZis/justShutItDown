import { openShop, reloadShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { prepareFive } from '../../src/simulate-prep.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, errors, enter } = await openShop(browser)
  const s = fresh()
  prepareFive(s)
  act(s, '取杯', 0)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const hit = await p.evaluate(() => {
    point(-2.4, 1.285, 0.272)
    click()
    step(0.57)
    click(2)
    step(0.1)
    return read()
  })
  assert.equal(hit.hands[1]?.tool, '瓜勺')
  assert.equal(hit.melon, 4)
  await p.screenshot({ path: 'scoop-dirty.jpg', quality: 94 })
  await p.reload()
  await enter()
  const wash = await p.evaluate(() => {
    point(2.94, 1.066, 0.27)
    click(2)
    step(0.24)
    return read()
  })
  assert.equal(wash.hands[1], null)
  assert.ok(wash.clean.scoopWash > 1)
  await p.screenshot({ path: 'scoop-wash.jpg', quality: 94 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(1.65)
    return read()
  })
  assert.equal(end.clean.scoop, undefined)
  assert.equal(end.melon, 4)
  assert.ok(end.hands[0].fruit)
  assert.equal(end.clean.scoopUntil, undefined)
  s.clean.scoop = 'dirty'
  s.clean.scoopUntil = s.time + 5
  await reloadShop(p, s)
  await enter()
  const blocked = await p.evaluate(() => {
    point(-2.4, 1.285, 0.272)
    step(6)
    click()
    step(0.2)
    return read()
  })
  assert.equal(blocked.melon, 5)
  assert.equal(blocked.clean.scoop, 'dirty')
  assert.ok(!blocked.hands[0].fruit)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
