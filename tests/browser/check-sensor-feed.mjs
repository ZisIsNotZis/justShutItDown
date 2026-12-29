import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { prepareFive, heatWater } from '../../src/simulate-prep.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const s = fresh()
s.money = 200
s.tea = 100
s.teaDate = 120
s.book.visits = 3
for (const id of ['定量阀', '备茶桶', '空桶自补']) act(s, id, 0)
heatWater(s)
act(s, '茶包', 0)
act(s, '备茶桶', 0)
prepareFive(s)
tick(s, s.reserve.brew)
act(s, '备茶桶', 0)
act(s, '接单开关', 0)
act(s, '接单开关', 0)
tick(s, 1)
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
  }, s)
  await p.reload()
  await enter()
  const mid = await p.evaluate(() => {
    point(0.235, 1.316, 0.142)
    click()
    point(-1.78, 1.105)
    click()
    point(-2.7, 1.56, 0.594)
    click()
    point(-2.4, 1.105)
    click()
    point(-1.1, 1.105)
    click()
    for (let n = 1; n < 4; n++) {
      step(0.24)
      click()
    }
    point(0, 0.94)
    click()
    point(0.235, 1.316, 0.142)
    step(1.8)
    return read()
  })
  console.log(mid.time, mid.slots[1], mid.tea, mid.reserve, mid.valveRemaining)
  assert.ok(mid.valveRelay && mid.open && mid.reserve.flow)
  assert.ok(mid.slots[1].tea > 100 && mid.slots[1].tea < 300)
  assert.equal(mid.valveStop, undefined)
  await p.screenshot({ path: 'sensor-feed.jpg', quality: 94 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(3)
    point(0, 1.06)
    click(2)
    for (const x of [1.1, 1.72, 2.34]) {
      point(x, 1.105)
      click(2)
    }
    return read()
  })
  console.log(end.served, end.valveStop, end.tea, end.hands)
  assert.equal(end.served, 1)
  assert.equal(end.valveRelay, undefined)
  assert.equal(end.valveStop.seq, 1)
  assert.ok(end.valveStop.ok)
  assert.ok(Math.abs(end.tea - 2800) < 1e-6)
  assert.equal(end.ledger.spilled, 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
