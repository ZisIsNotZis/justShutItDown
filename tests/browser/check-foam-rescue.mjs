import { earnClass, lid, shake } from '../../tools/sim/simulate-foam.mjs'
import { act, tick } from '../../src/shop.js'
import { heatWater } from '../../src/simulate-prep.js'
import { schedule } from '../../src/pickup.js'
import { followGuide } from './follow-guide.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const s = earnClass(false, true, true)
const o = s.book.queue[0]
const use = (id) => act(s, id, 0)
heatWater(s, 3)
use('茶包')
use('泡茶')
use('四份冰')
use('加冰')
tick(s, 8)
use('泡茶')
for (let i = 8; i < 12; i++) {
  for (const id of ['取杯', '标签机', 1, '茶阀']) use(id)
  tick(s, 4.125)
  for (const id of ['茶阀', 1, '糖泵', i]) use(id)
}
use('打包袋')
use('甲位')
assert.ok(s.time < o.pickupAt - 28)
tick(s, o.pickupAt - 28 - s.time)
for (const i of [9, 8, 10, 11]) {
  use(i)
  lid(s)
  shake(s)
  use('甲位')
  if (i === 9) tick(s, 15)
}
const at = schedule(s)[0].at
assert.deepEqual(
  s.bays.甲位.cups.filter((c) => c.foamUntil <= at).map((c) => c.label.n),
  [2],
)
tick(s, o.pickupAt - 6 - s.time)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.addInitScript((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const direct = process.argv.includes('--direct')
  if (!direct) {
    await p.keyboard.press('h')
    await p.evaluate(() => {
      point(3.584, 1.2725, 0.187)
      step(0.05)
    })
    assert.match(await p.locator('#tips').innerText(), /单取第 4 杯/)
    assert.match(await p.locator('#coach').innerText(), /绿圈套住 2 号杯/)
    assert.equal(
      await p
        .locator('#coach')
        .evaluate((el) => el.classList.contains('aligned')),
      false,
    )
    await p.keyboard.press('h')
  }
  await p.evaluate((direct) => {
    if (direct) point(3.28, 1.2725, -0.037)
    else point(3.47, 1.002, 0.367)
    step(0.5)
  }, direct)
  assert.match(await p.locator('#tips').innerText(), /单取第 2 杯/)
  if (direct) {
    await p.screenshot({ path: 'foam-rescue.jpg', quality: 94 })
    await p.keyboard.press('q')
    const pulled = await p.evaluate(() => {
      step(0.1)
      return read()
    })
    assert.equal(pulled.hands[0].label.n, 2)
    assert.deepEqual(
      pulled.bays.甲位.cups.map((c) => c.label.n),
      [1, 3, 4],
    )
  }
  await p.keyboard.press('h')
  if (!direct) {
    await p.evaluate(() => step(0.05))
    await p.screenshot({ path: 'foam-sign.jpg', quality: 93 })
  }
  const trail = await followGuide(p, false, true, 140, o.id)
  console.log(trail.slice(0, 12))
  assert.ok(!trail.some((t) => /键提袋/.test(t) || t.includes('取出第 2 杯')))
  if (!direct) assert.ok(trail.some((t) => t.includes('取餐牌按 Q 抽 2 号杯')))
  assert.ok(trail.some((t) => t.includes('摇出厚泡')))
  const end = await p.evaluate(() => read())
  assert.equal(end.served, 4)
  assert.equal(end.ledger.errors, 0)
  assert.equal(end.ledger.flows.售茶, 2400)
  assert.deepEqual(errors, [])
  console.log(end.time)
} finally {
  await browser.close()
}
